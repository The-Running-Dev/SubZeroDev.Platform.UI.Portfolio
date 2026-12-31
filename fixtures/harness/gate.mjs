// Builds both sites from one archive outside this repository, runs every S23 gate item and writes the gate record.
// Usage: node fixtures/harness/gate.mjs [--archive <release file>] [--work <folder>] [--keep] [--check]
import { mkdtemp, readFile, readdir, realpath, lstat, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { recordPath, snapshotPath } from './baseline.mjs';
import { checkInputs, compareCanonical, compareCase, compareOutline, compareReferenceOutline, gateFailures } from './compare.mjs';
import { compareRun, runClientCases, runM1 } from './composition.mjs';
import { graphProblems } from './import-graph.mjs';
import { legacyCases } from './legacy-cases.mjs';
import { chromium, digest, fromPool, openPage, readJson, root, serve } from './lib.mjs';
import { runCase } from './run-case.mjs';
import { buildClient, buildPortfolio, clientHost, clientInput, openArchive, pack, portfolioHost } from './sites.mjs';

const { values: options } = parseArgs({ options: { archive: { type: 'string' }, work: { type: 'string' }, keep: { type: 'boolean', default: false }, check: { type: 'boolean', default: false } } });
const snapshot = await readJson(snapshotPath);
const manifest = await readJson(recordPath('evidence/reference-manifest.json'));
const canonical = (await Promise.all(['U', 'D', 'C', 'H', 'G'].map((name) => readJson(`expected/canonical/${name}.json`)))).flat();
const scripts = await readJson('expected/canonical/scripts.json');
const legacyLinks = await readJson(recordPath('expected/legacy/L2.json'));
const links = await readJson('expected/canonical/C13-C14-links.json');

const items = [];
const uses = [];
const item = (id, expected, actual, problems, observed = true) => items.push({ id, expected, actual: problems.length ? `${actual}; ${problems.join('; ')}` : actual, result: !observed ? 'inconclusive' : problems.length ? 'fail' : 'pass' });
/** A gate item that throws is a failed item, never a missing one. */
const guard = async (id, expected, work) => { try { await work(); } catch (error) { items.push({ id, expected, actual: `stopped: ${error.message}`, result: 'inconclusive' }); } };

const work = options.work ?? await mkdtemp(join(tmpdir(), 'portfolio-gate-'));
const archive = options.archive ? await openArchive(options.archive) : await pack(join(work, 'archive'));
const [portfolio, client] = await Promise.all([buildPortfolio(join(work, 'portfolio'), archive), buildClient(join(work, 'client'), archive)]);
console.log(`Built both sites from ${archive.digest} in ${work}`);

const listing = async (folder) => (await readdir(folder, { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name)).sort();
const checksum = async (folder) => digest((await Promise.all((await listing(folder)).map(async (file) => `${relative(folder, file)} ${digest(await readFile(file))}`))).join('\n'));

// --- What was installed --------------------------------------------------------

const packageIn = (folder) => join(folder, 'node_modules/subzerodev-platform-ui-portfolio');
const graph = await graphProblems(packageIn(client.demo.folder), { '.': 'src/index.js', './blocks': 'src/blocks.js', './browser': 'src/browser.js', './styles.css': 'src/styles.css' });
item('P36/import-graph', 'the four entries reach only this package, react and react-dom/client, and no fixture is packed', `${graph.evidence.length} entries traced`, [...graph.problems, ...archive.files.filter((file) => !/^(src\/|package\.json|README\.md|LICENSE)/.test(file)).map((file) => `packed ${file}`), ...archive.files.filter((file) => /fixture|adapter/.test(file)).map((file) => `packed ${file}`)]);

await guard('S23.2/client-install', 'installed outside the repository from the archive', async () => {
  const folder = await realpath(client.demo.folder);
  const problems = [];
  if (folder.startsWith(await realpath(join(root, '..')))) problems.push('the install is inside the repository');
  const installed = Object.keys((await JSON.parse(await readFile(join(folder, 'node_modules/.package-lock.json'), 'utf8'))).packages);
  for (const name of installed) if (/docusaurus|data-json/.test(name)) problems.push(`installed ${name}`);
  // From S24 the client's own header uses Masthead. The client asks for it; the package never does.
  const { dependencies, peerDependencies, optionalDependencies } = JSON.parse(await readFile(join(packageIn(folder), 'package.json'), 'utf8'));
  if (/masthead/.test(JSON.stringify({ dependencies, peerDependencies, optionalDependencies }))) problems.push('the package asks for Masthead');
  if ((await lstat(packageIn(folder))).isSymbolicLink()) problems.push('the package is a link');
  const same = await checksum(join(packageIn(folder), 'src')) === await checksum(join(packageIn(portfolio.folder), 'src'));
  if (!same) problems.push('the two sites hold different package files');
  const imports = new Set();
  for (const file of await listing(join(folder, 'src'))) for (const [, name] of (await readFile(file, 'utf8')).matchAll(/(?:from|import)\s+'([^'.][^']*)'/g)) imports.add(name);
  const allowed = ['react', 'react-dom/client', 'subzerodev-platform-ui-portfolio', 'subzerodev-platform-ui-portfolio/blocks', 'subzerodev-platform-ui-portfolio/browser', 'subzerodev-platform-ui-portfolio/styles.css', 'subzerodev-platform-ui-masthead/react', 'subzerodev-platform-ui-masthead/masthead.css'];
  for (const name of imports) if (!allowed.includes(name)) problems.push(`the client imports ${name}`);
  item('S23.2/client-install', 'one archive in both sites, installed outside the repository; the client uses public entries only', `${archive.digest}; ${installed.length} installed packages; client imports ${[...imports].sort().join(', ')}`, problems);
});

const clientBefore = await checksum(join(client.demo.folder, 'src'));
const builtBefore = await checksum(client.demo.site);

// --- Browser runs ---------------------------------------------------------------

const browser = await chromium().launch();
const servers = {
  portfolio: await serve(portfolio.site),
  '/client-demo/': await serve(client.demo.site, { base: '/client-demo/', spa: true }),
  '/studio-demo/': await serve(client.studio.site, { base: '/studio-demo/', spa: true }),
};
const shields = (url) => !url.startsWith('https://img.shields.io/');
const say = (checkpoints) => checkpoints.map((at) => `[${at.projectIds.length > 6 ? `${at.projectIds.slice(0, 3).join(', ')} and ${at.projectIds.length - 3} more` : at.projectIds.join(', ')}] ${at.visibleCount} of ${at.totalCount} at ${at.url}, writes ${JSON.stringify(at.writes)}`).join(' | ');
const inputProblems = [];
const portProblems = [];
const controls = { portfolio: new Set(), client: new Set() };
const written = [];

async function runPackageCase(id, script) {
  const isClient = script.host === 'client';
  const base = script.steps[0].from?.startsWith('/studio-demo/') || script.steps[0].url?.startsWith('/studio-demo/') ? '/studio-demo/' : '/client-demo/';
  const input = isClient ? await clientInput(script.input, base) : undefined;
  const result = await runCase(browser, { host: isClient ? clientHost : portfolioHost, origin: servers[isClient ? base : 'portfolio'].origin, script: { id, catalog: isClient ? undefined : script.input, steps: script.steps }, snapshotId: snapshot.id, client: input, contract: 'canonical' });
  const problems = [...result.evidence.problems, ...(isClient ? result.evidence.refused : [])];
  if (!isClient) {
    uses.push(...result.evidence.observed.map((use) => ({ caseId: id, runId: 'package', snapshotId: use.snapshotId, host: 'portfolio', inputName: use.inputName, observedDigest: use.observedDigest })));
    inputProblems.push(...checkInputs({ caseId: id, host: 'portfolio', required: ['projects.json'], observed: result.evidence.observed, refused: result.evidence.refused.filter(shields), snapshot: result.evidence.digests }));
  }
  for (const at of result.record.checkpoints) for (const name of Object.keys(at.displayed)) controls[isClient ? 'client' : 'portfolio'].add(name);
  return { result, problems, base, isClient };
}

await fromPool(Object.entries(scripts), 8, ([id, script]) => guard(id, 'a recorded run', async () => {
  const expected = canonical.find((record) => record.id === id);
  const { result, problems, base, isClient } = await runPackageCase(id, script);
  // A followed link is the site's own navigation, so only the later checkpoints compare the port with the browser.
  if (script.steps[0].do !== 'follow') result.portWrites.forEach(({ port, browser: seen }, index) => { if (port !== seen) portProblems.push(`${id}: checkpoint ${index + 1}: the port wrote ${port} times and the browser ${seen}`); });
  if (result.link) {
    if (result.link.href !== links.C13.href) problems.push(`the link is ${result.link.href}, expected ${links.C13.href}`);
    if (result.link.href.split(base).length - 1 !== links.C13.basePathOccurrences) problems.push('the base path does not appear once');
    if (!result.link.assets) problems.push('the script or stylesheet did not load');
  }
  for (const at of result.record.checkpoints) if (at.writes.length) written.push({ id, at, script, isClient });
  item(id, say(expected.checkpoints), say(result.record.checkpoints), [...compareCanonical(expected, result.record), ...problems]);
}));

// Real links on Home and CV, against what the reference reached.
await fromPool(legacyCases.filter((one) => one.id.startsWith('L2/')), 4, (one) => guard(one.id, 'the reference link', async () => {
  const within = { '.projectShowcase': '.szd-portfolio-category-grid', '.techStack': '.szd-portfolio-tech-stack', '#experience': '#experience' };
  const steps = one.steps.map((step) => (step.within ? { ...step, within: within[step.within] } : step));
  const expected = legacyLinks.find((record) => record.id === one.id);
  const { result, problems } = await runPackageCase(one.id, { host: 'portfolio', steps });
  if (!result.link.router) problems.push('the link did not go through the site\'s own link component');
  const fields = ['projectIds', 'visibleCount', 'totalCount', 'choiceCounts', 'disabledControls', 'emptyState', 'gridVisible', 'resultsText'];
  const shown = (record) => ({ ...record, contract: 'canonical', referenceId: undefined, checkpoints: record.checkpoints.map((at) => ({ ...at, selection: ['Updated', 'Categories', 'Technologies', 'Tags', 'Search'].map((name) => at.displayed[name]), range: at.effective.Updated, address: at.url, written: at.writes.filter((write) => write.method === 'replace').length })) });
  problems.push(...compareCase(shown(expected), shown(result.record), { fields: [...fields, 'selection', 'range', 'address', 'written'] }));
  let parent = '';
  if (one.id === 'L2/home-technology-subcategory') {
    const wide = await runPackageCase(one.id, { host: 'portfolio', steps: [{ do: 'load', url: '/projects?filter=category-frontend' }] });
    const [all, some] = [wide.result.record.checkpoints[0].projectIds, result.record.checkpoints[0].projectIds];
    parent = `; the parent category shows ${all.length}`;
    if (some.length >= all.length || !some.every((id) => all.includes(id))) problems.push('the subcategory is not a part of its parent');
  }
  item(one.id, say(expected.checkpoints), say(result.record.checkpoints) + parent, problems);
}));

item('S23.16/port-writes', 'every browser history write came from the location port', 'compared at each checkpoint', portProblems);
item('S23.17/controls', 'Portfolio shows Updated and no sort; the client shows neither', `Portfolio: ${[...controls.portfolio].join(', ')}; client: ${[...controls.client].join(', ')}`, [...(controls.portfolio.has('Updated') ? [] : ['Portfolio has no Updated']), ...(controls.client.has('Updated') ? ['the client has Updated'] : []), ...[...controls.portfolio, ...controls.client].filter((name) => /sort/i.test(name)).map((name) => `${name} is shown`)]);

// P44: opening every address the gate wrote gives back what was on screen when it was written.
const roundTrips = [];
await fromPool([...new Map(written.map((one) => [`${one.script.host} ${one.script.input} ${one.at.url}`, one])).values()], 8, async ({ id, at, script }) => {
  const { result } = await runPackageCase(id, { ...script, steps: [{ do: 'load', url: at.url }] });
  const [again] = result.record.checkpoints;
  roundTrips.push(at.url);
  for (const field of ['projectIds', 'effective', 'choiceCounts']) if (JSON.stringify(again[field]) !== JSON.stringify(at[field])) roundTrips.problems = [...(roundTrips.problems ?? []), `${id}: ${at.url}: ${field} is ${JSON.stringify(again[field])}, was ${JSON.stringify(at[field])}`];
  for (const name of ['Updated', 'Categories', 'Technologies', 'Tags', 'Search', 'Active filters']) if (again.displayed[name] !== at.displayed[name]) roundTrips.problems = [...(roundTrips.problems ?? []), `${id}: ${at.url}: ${name} shows ${again.displayed[name]}, was ${at.displayed[name]}`];
});
item('S23.18/written-urls', 'each written address restores the same selection, dates and results', `${roundTrips.length} addresses opened again`, roundTrips.problems ?? [], roundTrips.length > 0);

// --- The client's links and timeline ----------------------------------------------

const site = servers['/client-demo/'];
const clientPage = async (path, served = {}) => {
  const { served: own } = await clientInput('client-site', '/client-demo/');
  const session = await openPage(browser, { origin: site.origin, served: { ...own, ...served } });
  await session.page.goto(`${site.origin}/client-demo${path}`);
  await session.page.locator('.szd-portfolio-role-timeline').first().waitFor();
  return session;
};
await guard('C14/external', links.C14[0].href, async () => {
  const [external] = links.C14;
  const { page, context } = await clientPage('/', { [external.href]: { contentType: 'text/html', body: '<title>stub</title>' } });
  const link = page.locator(`a[href="${external.href}"]`).first();
  const href = await link.getAttribute('href');
  const [arrived] = await Promise.all([Promise.race([page.waitForURL(external.href).then(() => page), context.waitForEvent('page')]), link.click()]);
  await arrived.waitForLoadState();
  item('C14/external', `${external.href} reached`, `${href} reached ${arrived.url()} (${await arrived.title()})`, arrived.url() === external.reaches && href === external.href ? [] : ['another address was reached']);
  await context.close();
});
await guard('C14/fragment', links.C14[1].href, async () => {
  const [, fragment] = links.C14;
  const { page, context } = await clientPage('/');
  const state = () => page.evaluate(() => ({ hash: location.hash, address: location.pathname + location.search, document: window.__recorder.token, target: document.querySelector(':target')?.id }));
  const before = await state();
  const link = page.locator(`a[href="${fragment.href}"]`).first();
  await link.click();
  const after = await state();
  item('C14/fragment', `${fragment.href} selects ${fragment.target} in the same document`, `${before.hash || 'no hash'} to ${after.hash}, target ${after.target}`, before.hash === fragment.startHash && after.hash === fragment.endHash && after.target === fragment.target && before.address === after.address && before.document === after.document ? [] : ['the fragment check failed']);
  await context.close();
});
await guard('C13/unlinked', 'research is text', async () => {
  const { page, context } = await clientPage('/');
  const found = await page.locator('.szd-portfolio-role-timeline').first().getByText(links.C13.unlinkedTag.text, { exact: true }).evaluateAll((all) => all.map((element) => element.closest('a, button') !== null));
  item('C13/unlinked', 'research is text without a link', `${found.length} found, linked: ${found.join(', ')}`, found.length === 1 && !found[0] ? [] : ['research is missing or linked']);
  await context.close();
});
await guard('S23.4/shared-timeline', 'the same timeline in both sites', async () => {
  const { page, context } = await clientPage('/plain.html');
  const seen = await page.evaluate(() => ({ heading: document.querySelector('.szd-portfolio-role-timeline h2')?.textContent, ...(() => {
    // The site's own styles are for its header. A selector of theirs that matches the timeline is a second stylesheet for it.
    const selectors = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).flatMap((rule) => rule.selectorText ?? [...(rule.cssRules ?? [])].map((inner) => inner.selectorText));
    const parts = [...document.querySelectorAll('.szd-portfolio-role-timeline, .szd-portfolio-role-timeline *')];
    const reaching = selectors.filter((selector) => parts.some((part) => part.matches(selector)));
    return { own: reaching.filter((selector) => selector.includes('szd-portfolio')).length, foreign: reaching.filter((selector) => !selector.includes('szd-portfolio')) };
  })() }));
  const timeline = await readFile(join(packageIn(client.demo.folder), 'src/blocks.js'), 'utf8');
  const pages = await readFile(join(packageIn(portfolio.folder), 'src/pages.js'), 'utf8');
  const shared = /export function RoleTimeline\b/.test(timeline) && /import \{[^}]*\bRoleTimeline\b[^}]*\} from ["']\.\/blocks\.js["']/.test(pages);
  item('S23.4/shared-timeline', 'RoleTimeline comes from blocks.js in both sites; the client shows it under its own heading and only the package styles reach it', `client heading "${seen.heading}", ${seen.own} package rules`, [...(shared ? [] : ['the CV page uses another timeline']), ...(seen.heading === 'Where I have worked' ? [] : ['the client heading is missing']), ...(seen.own > 0 ? [] : ['the package stylesheet is missing']), ...seen.foreign.map((selector) => `styles ${selector}`)]);
  await context.close();
});

// --- Composition ------------------------------------------------------------------

const describe = (runs) => runs.map((run) => `${run.id}: ${run.state ?? 'page'}${run.errorCode ? ` ${run.errorCode}` : ''}, ${run.outline.length} parts, outline ${digest(JSON.stringify(run.outline)).slice(0, 19)}`).join(' | ');
await guard('M1/home', 'the reference Home and CV', async () => {
  const reference = await readJson(recordPath('expected/composition/M1.json'));
  for (const page of await runM1(browser, servers.portfolio.origin, snapshot.id)) {
    const expected = reference.runs.find((run) => run.id === page.id);
    const required = page.id === 'home' ? ['projects.json', 'portfolioData.json'] : ['projects.json', 'portfolioData.json', 'cvData.json'];
    uses.push(...page.observed.map((use) => ({ ...use, caseId: 'M1' })));
    inputProblems.push(...checkInputs({ caseId: `M1/${page.id}`, host: 'portfolio', required, observed: page.observed, refused: page.refused, snapshot: Object.fromEntries(snapshot.inputs.map((input) => [input.name, input.digest])) }));
    item(`M1/${page.id}`, describe([expected]), describe([page]), [...compareReferenceOutline(`M1/${page.id}`, expected.outline, page.outline, reference.approvedOrders), ...page.problems]);
  }
});
await guard('M2', 'the client pages', async () => {
  for (const { expected, observed, problems } of await runClientCases(browser, { origin: site.origin, base: '/client-demo/', folder: client.demo.folder })) {
    const failures = expected.runs.flatMap((run) => compareRun(expected.id, run, observed.find((one) => one.id === run.id), compareOutline));
    const extra = observed.flatMap((run) => [
      ...(run.extra.h1 === 1 || run.state === 'error' ? [] : [`${run.id}: ${run.extra.h1} main headings`]),
      ...(run.state === 'error' && (run.extra.sections || !run.extra.alert) ? [`${run.id}: the error state shows ${run.extra.sections} page sections`] : []),
      ...(run.id === 'prefix' && run.extra.fragmentTarget !== 'client-training' ? ['prefix: the link does not reach its section'] : []),
    ]);
    item(expected.id, describe(expected.runs), describe(observed), [...failures, ...problems, ...extra]);
  }
});
await browser.close();
await Promise.all(Object.values(servers).map((server) => server.close()));

// G4 is these six runs together, in both hosts.
const history = ['H1', 'H2', 'H3', 'H5', 'H6', 'H7'];
item('G4', `${history.join(', ')} pass`, 'delayed write, whole-query write, and Back before the deadline in both hosts', history.filter((id) => items.find((one) => one.id === id)?.result !== 'pass').map((id) => `${id} did not pass`));
item('S23.27/unchanged-client', 'the client source and build are the same before and after M2-M11', `source ${clientBefore}, build ${builtBefore}`, [...(await checksum(join(client.demo.folder, 'src')) === clientBefore ? [] : ['the source changed']), ...(await checksum(client.demo.site) === builtBefore ? [] : ['the build changed'])]);
item('S23.25/inputs', 'every Portfolio run read the recorded bytes', `${uses.length} responses checked`, inputProblems, uses.length > 0);

const order = (list) => list.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
const record = {
  version: 1, referenceId: manifest.id, snapshotIds: [...new Set(uses.map((use) => use.snapshotId))].sort(),
  snapshotUses: order([...new Map(uses.map((use) => [JSON.stringify(use), use])).values()]),
  tarballDigest: archive.digest, importGraphEvidence: graph.evidence, items: items.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })),
};
const failures = gateFailures(record);
if (!options.check) await writeFile(join(root, recordPath('evidence/gate-record.json')), `${JSON.stringify(record, null, 1)}\n`);
if (!options.keep && !options.work) await rm(work, { recursive: true, force: true });
console.log(failures.length ? failures.map((line) => line.slice(0, 1200)).join('\n') : `Gate passes: ${record.items.length} items.`);
process.exitCode = failures.length ? 1 : 0;
