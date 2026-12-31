// Takes the reference screenshots: node fixtures/harness/screenshots.mjs --site <built reference>
// With --menu-fix it takes only the open phone menus, with the live site's pending fix for the cut-off menu applied (Portfolio PR 26).
// The clock is the snapshot's capture time, so card ages read as they did on the live site.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { recordPath, snapshotPath } from './baseline.mjs';
import { chromium, digest, fromPool, inputs, openPage, readJson, root, serve } from './lib.mjs';
import { checkInputs } from './compare.mjs';

const site = process.argv[process.argv.indexOf('--site') + 1];
const manifest = await readJson(recordPath('evidence/reference-manifest.json'));
const snapshot = await readJson(snapshotPath);
const badges = await readJson(`baseline/snapshots/${snapshot.id}/badges/index.json`);
const now = snapshot.inputs[0].capturedAt;
const menuFix = process.argv.includes('--menu-fix');
const folder = recordPath(`evidence/screenshots/${manifest.id}${menuFix ? '-menu-fix' : ''}`);
const top = (selector, gap = 0) => async (page) => { await page.evaluate(([target, space]) => { const element = document.querySelector(target); scrollTo({ top: element.getBoundingClientRect().top + scrollY - space, behavior: 'instant' }); }, [selector, gap]); };

const views = [
  { name: 'home-default', path: '/', ready: '.techItem' },
  { name: 'home-category-cards', path: '/', ready: '.techItem', act: top('.projectShowcase', 80) },
  { name: 'home-technology-cards', path: '/', ready: '.techItem', act: top('.techStack', 80) },
  { name: 'home-header-open', path: '/', ready: '.techItem', narrow: true, act: (page) => page.getByRole('button', { name: 'Toggle navigation bar' }).click() },
  { name: 'cv-section-navigation', path: '/cv', ready: '.cv-tech-tag' },
  { name: 'cv-side-dates', path: '/cv', ready: '.cv-tech-tag', act: top('#experience', 80) },
  { name: 'cv-header-open', path: '/cv', ready: '.cv-tech-tag', narrow: true, act: (page) => page.getByRole('button', { name: 'Toggle navigation bar' }).click() },
  { name: 'projects-default', path: '/projects', ready: '.projectResults' },
  { name: 'projects-selected', path: '/projects?filter=category-frontend', ready: '.projectResults', act: top('.filterSection', 160) },
  { name: 'projects-empty', path: '/projects?filter=unlisted', ready: '.projectResults', act: top('.filterSection', 160) },
  { name: 'projects-expanded', path: '/projects?filter=category-frontend', ready: '.projectResults', act: async (page) => { await page.locator('.viewMore').first().click(); await top('.projectResults', 80)(page); } },
  { name: 'projects-header-open', path: '/projects', ready: '.projectResults', narrow: true, act: (page) => page.getByRole('button', { name: 'Toggle navigation bar' }).click() },
];
const sizes = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
const jobs = sizes.flatMap((viewport) => ['light', 'dark'].flatMap((theme) => views.filter((view) => (view.narrow ? viewport.width < 997 : !menuFix)).map((view) => ({ view, viewport, theme }))));

await mkdir(join(root, folder), { recursive: true });
const browser = await chromium().launch();
const server = await serve(site);
const failures = [];
const index = await fromPool(jobs, 4, async ({ view, viewport, theme }) => {
  const files = await inputs(snapshot.id);
  const session = await openPage(browser, { origin: server.origin, files, now, viewport, colorScheme: theme });
  const { page, context } = session;
  await context.addInitScript((value) => localStorage.setItem('theme', value), theme);
  await context.route('https://img.shields.io/**', async (route) => {
    const badge = badges.find((item) => item.sourceUrl === route.request().url());
    return badge ? route.fulfill({ body: await readFile(join(root, `baseline/snapshots/${snapshot.id}/badges/${badge.file}`)), contentType: 'image/svg+xml' }) : route.abort();
  });
  await page.goto(server.origin + view.path);
  await page.locator(view.ready).first().waitFor();
  if (menuFix) await page.addStyleTag({ content: '.mh-masthead .navbar.navbar--fixed-top { backdrop-filter: none; }' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => { document.activeElement?.blur(); });
  await view.act?.(page);
  await page.waitForTimeout(500);
  await session.settle();
  const name = `${view.name}-${viewport.width}x${viewport.height}-${theme}.png`;
  const bytes = await page.screenshot({ path: join(root, folder, name), caret: 'hide', animations: 'disabled' });
  const shown = await page.evaluate(() => document.documentElement.dataset.theme);
  if (shown !== theme) failures.push(`${name}: theme is ${shown}`);
  failures.push(...checkInputs({ caseId: name, host: 'reference', required: view.path === '/cv' ? Object.keys(files) : ['projects.json'], observed: session.observed, refused: session.refused, snapshot: Object.fromEntries(Object.entries(files).map(([key, file]) => [key, file.digest])) }));
  await context.close();
  return { file: name, referenceId: manifest.id, snapshotId: snapshot.id, page: view.path, viewport: `${viewport.width}x${viewport.height}`, theme, now, digest: digest(bytes) };
});
await browser.close();
await server.close();
await writeFile(join(root, folder, 'index.json'), `[\n${index.map((item) => JSON.stringify(item)).join(',\n')}\n]\n`);
failures.forEach((failure) => console.error(failure));
console.log(`${index.length} screenshots, ${failures.length} failures.`);
process.exitCode = failures.length ? 1 : 0;
