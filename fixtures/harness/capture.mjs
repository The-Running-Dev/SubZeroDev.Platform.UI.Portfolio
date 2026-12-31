// Runs the reference and records what it does.
//   node fixtures/harness/capture.mjs --site <built reference> [--check] [--only <pattern>]
// --check compares a fresh run with the frozen records and writes nothing.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { recordPath, snapshotId } from './baseline.mjs';
import { chromium, fromPool, inputs, openPage, readJson, root, serve, SOURCES } from './lib.mjs';
import { checkInputs, compareCases, compareOutline } from './compare.mjs';
import { legacyCases } from './legacy-cases.mjs';
import { referenceHost } from './reference-host.mjs';
import { runCase } from './run-case.mjs';
import { readOutline, referenceCv, referenceHome } from './outline.mjs';

const SNAPSHOT = snapshotId;
const option = (name) => { const index = process.argv.indexOf(name); return index < 0 ? undefined : process.argv[index + 1]; };
const site = option('--site');
const check = process.argv.includes('--check');
const only = new RegExp(option('--only') ?? '.');
if (!site) { console.error('Use --site <built reference>.'); process.exit(2); }

const manifest = await readJson(recordPath('evidence/reference-manifest.json'));
const lines = (list) => `[\n${list.map((item) => JSON.stringify(item)).join(',\n')}\n]\n`;
const caseText = ({ checkpoints, ...rest }) => `${JSON.stringify(rest).slice(0, -1)},"checkpoints":[\n${checkpoints.map((item) => JSON.stringify(item)).join(',\n')}\n]}`;
const pages = { home: { path: '/', ready: '.techItem', spec: referenceHome, required: ['projects.json', 'portfolioData.json'] }, cv: { path: '/cv', ready: '.cv-tech-tag', spec: referenceCv, required: Object.keys(SOURCES) } };

const browser = await chromium().launch();
const server = await serve(site);
const failures = [];
const uses = [];
const setups = [];
const digests = Object.fromEntries(Object.entries(await inputs(SNAPSHOT)).map(([name, file]) => [name, file.digest]));

async function runScripts() {
  const chosen = legacyCases.filter((script) => only.test(script.id));
  const results = await fromPool(chosen, 6, async (script) => {
    try { return await runCase(browser, { host: referenceHost, origin: server.origin, script, snapshotId: SNAPSHOT }); } catch (error) { failures.push(error.message); return undefined; }
  });
  return results.filter(Boolean).map((result, index) => {
    const script = chosen.filter((_, position) => results[position])[index];
    const observed = result.evidence.observed.map((item) => ({ caseId: script.id, runId: 'reference-1', host: 'reference', inputName: item.inputName, snapshotId: item.snapshotId, observedDigest: item.observedDigest }));
    // Badge images on the CV page are not data inputs; they are refused, never fetched live.
    const refused = result.evidence.refused.filter((url) => !url.startsWith('https://img.shields.io/'));
    failures.push(...checkInputs({ caseId: script.id, host: 'reference', required: script.steps[0].from === '/cv' ? Object.keys(SOURCES) : ['projects.json'], observed, refused, snapshot: result.evidence.digests }), ...result.evidence.problems.map((problem) => `${script.id}: page error: ${problem}`));
    uses.push(...observed);
    setups.push(...result.setup.map((write) => ({ caseId: script.id, ...write })));
    return { ...result.record, referenceId: manifest.id };
  });
}

async function readPages() {
  const runs = [];
  const links = [];
  for (const [name, page] of Object.entries(pages)) {
    const files = await inputs(SNAPSHOT);
    const session = await openPage(browser, { origin: server.origin, files });
    await session.page.goto(server.origin + page.path);
    await session.page.locator(page.ready).first().waitFor();
    await session.page.waitForTimeout(300);
    await session.settle();
    const outline = await session.page.evaluate(readOutline, page.spec);
    const rendered = await session.page.locator(page.spec.root).evaluate((element) => { const text = (node) => node.nodeType === 3 ? node.data : node.nodeType === 1 && node.getAttribute('aria-hidden') !== 'true' && getComputedStyle(node).display !== 'none' ? [...node.childNodes].map(text).join('') : ''; return text(element).replace(/\s+/g, ''); });
    const listed = outlineText(outline).replace(/\s+/g, '');
    if (listed !== rendered) failures.push(`M1/${name}: the outline does not hold all rendered text`);
    const observed = session.observed.map((item) => ({ caseId: 'M1', runId: name, host: 'reference', inputName: item.inputName, snapshotId: item.snapshotId, observedDigest: item.observedDigest }));
    failures.push(...checkInputs({ caseId: `M1/${name}`, host: 'reference', required: page.required, observed, refused: session.refused.filter((url) => !url.startsWith('https://img.shields.io/')), snapshot: digests }));
    uses.push(...observed);
    links.push(...await session.page.locator(`${page.spec.root} a`).evaluateAll((all, from) => all.map((link) => ({ from, text: link.textContent.replace(/\s+/g, ' ').trim() || link.title, href: link.getAttribute('href') })), page.path));
    runs.push({ id: name, source: 'snapshot', inputs: page.required.map((input) => ({ name: input, digest: digests[input] })), payloadRequests: observed.length, state: 'page', noticeVisible: false, issues: [], outline });
    await session.context.close();
  }
  return { runs, links };
}

// Link and image names that come only from an attribute are not rendered text, so they are left out here.
function outlineText(nodes) {
  return nodes.map((node) => node.kind === 'image' || (node.kind === 'link' && node.text === 'View Project') ? '' : `${node.text ?? ''}${outlineText(node.children ?? [])}`).join('');
}

const records = await runScripts();
const whole = only.source === '.' ? await readPages() : undefined;
await browser.close();
await server.close();

const m1 = whole && { version: 1, id: 'M1', host: 'reference', referenceId: manifest.id, approvedOrders: (await readJson('expected/approved-orders.json')), runs: whole.runs };
const groups = Object.groupBy(records, (record) => /^[A-Z]\d?/.exec(record.id)[0].replace(/^([BNG])\d$/, '$1'));
if (check) {
  for (const [group, list] of Object.entries(groups)) {
    const expected = (await readJson(recordPath(`expected/legacy/${group}.json`))).filter((item) => only.test(item.id));
    failures.push(...compareCases(expected, list));
  }
  if (m1) { const frozen = await readJson(recordPath('expected/composition/M1.json')); m1.runs.forEach((run, index) => failures.push(...compareOutline(`M1/${run.id}`, frozen.runs[index].outline, run.outline))); }
} else if (failures.length === 0) {
  await mkdir(join(root, recordPath('expected/legacy')), { recursive: true });
  await mkdir(join(root, recordPath('expected/composition')), { recursive: true });
  for (const [group, list] of Object.entries(groups)) await writeFile(join(root, recordPath(`expected/legacy/${group}.json`)), `[\n${list.map(caseText).join(',\n')}\n]\n`);
  if (whole) {
    await writeFile(join(root, recordPath('expected/composition/M1.json')), `${JSON.stringify(m1, null, 1)}\n`);
    await writeFile(join(root, recordPath('evidence/reference-links.json')), lines(whole.links));
    await writeFile(join(root, recordPath('evidence/reference-harness-setup.json')), lines(setups));
    uses.sort((a, b) => `${a.caseId} ${a.runId} ${a.inputName}`.localeCompare(`${b.caseId} ${b.runId} ${b.inputName}`));
    await writeFile(join(root, recordPath('evidence/reference-snapshot-uses.json')), lines(uses));
  }
}
for (const failure of failures) console.error(failure);
console.log(`${records.length} cases, ${records.reduce((sum, record) => sum + record.checkpoints.length, 0)} checkpoints, ${failures.length} failures.`);
process.exitCode = failures.length ? 1 : 0;
