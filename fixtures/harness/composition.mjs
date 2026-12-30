// Runs M1-M11 against the two built package fixtures and returns CompositionCaseV1 runs.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { digest, fromPool, inputs, openPage, readJson, root } from './lib.mjs';
import { readOutline } from './outline.mjs';

const blockParts = [
  ['.szd-portfolio-section-heading', 'heading'], ['.szd-portfolio-statistic-value', 'value'], ['.szd-portfolio-statistic-label', 'label'],
  ['.szd-portfolio-category-icon', 'icon'], ['.szd-portfolio-category-description', 'description'], ['.szd-portfolio-hero > p', 'summary'],
  ['.szd-portfolio-technology-label', 'label'], ['.szd-portfolio-technology-indicator', 'indicator'], ['.szd-portfolio-technology-category', 'category'],
  ['.szd-portfolio-project-title', 'title'], ['.szd-portfolio-project-summary', 'summary'], ['.szd-portfolio-project-tags', 'tags'], ['.szd-portfolio-project-links', 'link'],
  ['.szd-portfolio-cv-header h1', 'headline'], ['.szd-portfolio-cv-focus', 'focus'], ['.szd-portfolio-cv-contact', 'contact'], ['.szd-portfolio-section-nav', 'navigation'],
  ['.szd-portfolio-body', 'body'], ['.szd-portfolio-badges', 'badges'], ['.szd-portfolio-chips', 'chips'],
  ['.szd-portfolio-cv-organization', 'organization'], ['.szd-portfolio-cv-website', 'website'], ['.szd-portfolio-cv-period', 'period'], ['.szd-portfolio-cv-location', 'location'],
  ['.szd-portfolio-cv-summary', 'summary'], ['.szd-portfolio-cv-description', 'description'], ['.szd-portfolio-cv-impact', 'impact'], ['.szd-portfolio-entry .szd-portfolio-cv-achievements, .szd-portfolio-achievement-list li', 'achievements'],
  ['.szd-portfolio-cv-technologies', 'technologies'], ['.szd-portfolio-cv-year', 'year'], ['.szd-portfolio-cv-qualification', 'qualification'], ['.szd-portfolio-cv-institution', 'institution'],
  ['.szd-portfolio-cv-details', 'details'], ['.szd-portfolio-cv-career-label', 'label'], ['.szd-portfolio-cv-career-focus', 'focus'], ['.szd-portfolio-cv-career-projects', 'projects'],
  ['.szd-portfolio-entry-title', 'title'],
].map(([selector, part]) => ({ selector, part }));

const entries = [
  ['.szd-portfolio-statistic', 'statistic'], ['.szd-portfolio-category', 'category'], ['.szd-portfolio-technology', 'technology'],
  ['.szd-portfolio-project', 'project-card'], ['.szd-portfolio-cv-role', 'role'], ['.szd-portfolio-cv-education', 'education'],
  ['.szd-portfolio-cv-project', 'cv-project'], ['.szd-portfolio-cv-contribution', 'contribution'], ['.szd-portfolio-cv-career-period', 'career-period'],
].map(([selector, kind]) => ({ selector, kind, idAttribute: 'data-szd-portfolio-item' }));

export const packageOutline = (rootSelector, sections = [{ selector: 'section[id]' }]) => ({ root: rootSelector, sections, entries, parts: blockParts });

const portfolioPages = {
  home: { path: '/', spec: packageOutline('.fixture-content', [
    { selector: 'header.szd-portfolio-hero', id: 'hero', kind: 'other' },
    { selector: '.szd-portfolio-stat-grid', id: 'statistics' }, { selector: '.szd-portfolio-category-grid', id: 'categories' },
    { selector: '.szd-portfolio-recent-projects', id: 'recent-projects' }, { selector: '.szd-portfolio-tech-stack', id: 'technologies' },
  ]) },
  cv: { path: '/cv', spec: packageOutline('.szd-portfolio-cv', [
    { selector: 'header.szd-portfolio-cv-header', id: 'top', kind: 'other' }, { selector: 'section[id]' }, { selector: '.szd-portfolio-back-to-top', id: 'back-to-top', kind: 'other' },
  ]) },
};

export async function runM1(browser, origin, snapshotId) {
  return fromPool(Object.entries(portfolioPages), 2, async ([id, page]) => {
    const files = await inputs(snapshotId);
    const session = await openPage(browser, { origin, files });
    await session.page.goto(origin + page.path);
    await session.page.locator(`${page.spec.root} .szd-portfolio-entry`).first().waitFor();
    await session.settle();
    const outline = await session.page.evaluate(readOutline, page.spec);
    const links = await session.page.locator(`${page.spec.root} a`).evaluateAll((all) => all.map((link) => link.getAttribute('href')));
    await session.context.close();
    const observed = session.observed.map((item) => ({ caseId: 'M1', runId: id, snapshotId: item.snapshotId, host: 'portfolio', inputName: item.inputName, observedDigest: item.observedDigest }));
    return { id, outline, links, observed, problems: session.problems, refused: session.refused.filter((url) => !url.startsWith('https://img.shields.io/')) };
  });
}

// How each expected run is set up. The run's input file is served or read from the bundle; the rest is the site's own setting.
const special = {
  'M8/not-found': { status: 404 }, 'M8/no-response': { silent: true }, 'M8/not-found-without-fallback': { status: 404, fallback: null }, 'M8/not-found-with-invalid-fallback': { status: 404, fallback: 'm6-gallery' },
  'M9/prefix': { prefix: 'client-' }, 'M10/not-found': { status: 404 },
};
const routes = { M7: 'profile-in-code', M10: 'profile-source' };

/** The block components one function of an installed client file renders, by where it imports them from. */
function blocksUsed(source, component) {
  const [, names] = /import \{([^}]*)\} from 'subzerodev-platform-ui-portfolio\/blocks'/.exec(source);
  const body = source.slice(source.indexOf(`function ${component}(`)).split('\n}\n')[0];
  return names.split(',').map((name) => name.trim()).filter((name) => body.includes(`<${name} `)).sort();
}

export async function runClientCases(browser, { origin, base, folder }) {
  const inCode = blocksUsed(await readFile(join(folder, 'src/profile.jsx'), 'utf8'), 'ProfileInCode');
  const cases = await Promise.all(['M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11'].map((id) => readJson(`expected/composition/${id}.json`)));
  const jobs = cases.flatMap((item) => item.runs.filter((run) => !run.id.endsWith('-reload')).map((run) => ({ item, run, reload: item.runs.some((other) => other.id === `${run.id}-reload`) })));
  const results = await fromPool(jobs, 8, async ({ item, run, reload }) => {
    const setup = special[`${item.id}/${run.id}`] ?? {};
    const file = run.inputs[0]?.name;
    const settings = { source: run.source === 'http' ? 'http' : 'bundled', bundled: run.source === 'http' ? 'client-site' : file.replace('.json', ''), fallback: setup.fallback === null ? undefined : setup.fallback ?? 'client-site', prefix: setup.prefix };
    const payload = `${base}data/profile.json`;
    const served = { [`${base}settings.json`]: { body: JSON.stringify(settings) } };
    if (run.source === 'http') served[payload] = setup.silent ? {} : setup.status ? { status: setup.status, body: 'Not found' } : { body: await readFile(join(root, 'client/payloads', file)) };
    const session = await openPage(browser, { origin, served });
    const { page } = session;
    let requests = 0;
    const bodies = [];
    page.on('request', (request) => { if (new URL(request.url()).pathname === payload) requests += 1; });
    page.on('response', (response) => { if (new URL(response.url()).pathname === payload && response.ok()) bodies.push(response.body().then(digest)); });
    const observe = async (id) => {
      await page.waitForFunction(() => window.__profile);
      const shown = await page.evaluate(() => window.__profile);
      const received = await Promise.all(bodies.splice(0));
      const inputDigests = shown.bundledText === undefined ? received : [digest(shown.bundledText)];
      const count = requests; requests = 0;
      const outlineRoot = item.id === 'M7' ? '.client-page' : '.szd-portfolio-composed-page';
      const outline = await page.locator(outlineRoot).count() ? await page.evaluate(readOutline, packageOutline(outlineRoot)) : [];
      return {
        id, source: run.source, inputs: inputDigests.map((value) => ({ name: file, digest: value })), payloadRequests: count, state: shown.state,
        noticeVisible: await page.locator('[role=status].client-notice').isVisible(), issues: shown.issues.map(({ code, path }) => ({ code, path })), outline,
        ...(shown.code ? { errorCode: shown.code } : {}), ...(run.causeRetained ? { causeRetained: shown.causeRetained } : {}), ...(item.id === 'M7' ? { packageImports: inCode } : {}),
        extra: { h1: await page.locator('h1').count(), sections: await page.locator('main section').count(), alert: await page.locator('[role=alert]').count() },
      };
    };
    await page.goto(`${origin}${base}${routes[item.id] ?? 'profile'}`);
    const runs = [await observe(run.id)];
    if (setup.prefix) {
      await page.locator(`a[href="#${setup.prefix}training"]`).click();
      runs[0].extra.fragmentTarget = await page.evaluate(() => document.querySelector(':target')?.id);
    }
    if (reload) { await page.evaluate(() => { delete window.__profile; }); await page.reload(); runs.push(await observe(`${run.id}-reload`)); }
    await session.context.close();
    return { id: item.id, runs, problems: session.problems, refused: session.refused };
  });
  return cases.map((expected) => ({ expected, observed: results.filter((item) => item.id === expected.id).flatMap((item) => item.runs), problems: results.filter((item) => item.id === expected.id).flatMap((item) => [...item.problems, ...item.refused]) }));
}

/** Compares everything a run records. `extra` is evidence of its own and has no expected counterpart. */
export function compareRun(caseId, expected, observed, compareOutline) {
  const id = `${caseId}/${expected.id}`;
  if (!observed) return [`${id}: was not observed`];
  const { outline, ...wanted } = expected;
  const { outline: seen, extra, ...found } = observed;
  const keys = new Set([...Object.keys(wanted), ...Object.keys(found)]);
  return [...[...keys].filter((key) => JSON.stringify(wanted[key]) !== JSON.stringify(found[key])).map((key) => `${id}: ${key} is ${JSON.stringify(found[key])}, expected ${JSON.stringify(wanted[key])}`), ...compareOutline(id, outline, seen)];
}
