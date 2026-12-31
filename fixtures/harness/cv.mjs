// S25: the CV. Compares Portfolio's CV page with the live site's, runs its links and checks the client's short CV.
// Usage: node fixtures/harness/cv.mjs [--work <folder of a gate build>] [--site <built reference>] [--check]
// The stored record needs --site, which adds the comparison of the whole page, text by text.
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { recordPath, snapshotPath } from './baseline.mjs';
import { chromium, digest, fromPool, inputs, openPage, readJson, root, serve } from './lib.mjs';
import { comparePixels } from './pixels.mjs';
import { buildClient, buildPortfolio, clientInput, pack } from './sites.mjs';
import { hosts, isTagLink, projectsOf, wrongByKeyboard, wrongDirectViews } from './tag-links.mjs';

const { values: options } = parseArgs({ options: { work: { type: 'string' }, site: { type: 'string' }, check: { type: 'boolean', default: false } } });
if (!options.check && !options.site) throw new Error('Writing the record needs --site <built reference>. Use --check to compare without it.');
const manifest = await readJson(recordPath('evidence/reference-manifest.json'));
const snapshot = await readJson(snapshotPath);
const badges = await readJson(`baseline/snapshots/${snapshot.id}/badges/index.json`);
const now = snapshot.inputs[0].capturedAt;
const work = options.work ?? await mkdtemp(join(tmpdir(), 'portfolio-cv-'));
const sites = options.work
  ? { portfolio: join(work, 'portfolio/build'), client: join(work, 'client/demo') }
  : await pack(join(work, 'archive')).then((archive) => Promise.all([buildPortfolio(join(work, 'portfolio'), archive), buildClient(join(work, 'client'), archive)])).then(([portfolio, client]) => ({ portfolio: portfolio.site, client: client.demo.site }));
const servers = { portfolio: await serve(sites.portfolio), client: await serve(sites.client, { base: '/client-demo/', spa: true }), ...(options.site ? { reference: await serve(options.site) } : {}) };
const browser = await chromium().launch();
const wide = { width: 1440, height: 900 };
const narrow = { width: 390, height: 844 };
const pages = { portfolio: ['/cv', '.szd-portfolio-cv .szd-portfolio-cv-technologies'], reference: ['/cv', '.cv-wrap .cv-tech-tag'], client: ['/client-demo/about', 'main .szd-portfolio-entry'] };

/** The known differences from the live page. Each names what differs and is confined to it. */
const exceptions = {
  'phone-location': 'On a phone a place that does not fit beside its dates moves to the next line whole. The live page breaks it after the slash.',
  'impact-label': 'The word "Impact:" has the weight of the rest of its line. On the live page it is bold.',
};
const items = [];
const problems = [];
const check = (id, ok, detail = '') => { items.push({ id, result: ok ? 'pass' : 'fail', ...(detail ? { detail } : {}) }); if (!ok) problems.push(`${id}: ${detail}`); };

async function open(name, { viewport = wide, theme = 'light' } = {}) {
  const [path, ready] = pages[name];
  const served = name === 'client' ? (await clientInput('client-site', '/client-demo/')).served : {};
  const session = await openPage(browser, { origin: servers[name].origin, files: await inputs(snapshot.id), served, now, viewport });
  const { page, context } = session;
  await context.addInitScript(([key, value]) => localStorage.setItem(key, value), [name === 'client' ? 'mira-theme' : 'theme', theme]);
  await context.route('https://img.shields.io/**', async (route) => {
    const badge = badges.find((item) => item.sourceUrl === route.request().url());
    return badge ? route.fulfill({ body: await readFile(join(root, `baseline/snapshots/${snapshot.id}/badges/${badge.file}`)), contentType: 'image/svg+xml' }) : route.abort();
  });
  await page.goto(servers[name].origin + path);
  await page.locator(ready).first().waitFor();
  await page.evaluate(async () => { document.activeElement?.blur(); await document.fonts.ready; });
  await page.waitForTimeout(500);
  return session;
}

// --- The live page, screenshot by screenshot and text by text (S25.6) ----------------------

const folder = recordPath('evidence/screenshots/s25-cv');
if (!options.check) { await rm(join(root, folder), { recursive: true, force: true }); await mkdir(join(root, folder), { recursive: true }); }
const views = [wide, narrow].flatMap((viewport) => ['light', 'dark'].flatMap((theme) => ['section-navigation', 'side-dates', 'about'].map((view) => ({ view, viewport, theme }))));
const shots = await fromPool(views, 4, async ({ view, viewport, theme }) => {
  const name = view === 'about' ? 'client' : 'portfolio';
  const { page, context } = await open(name, { viewport, theme });
  if (view === 'side-dates') await page.evaluate(() => scrollTo({ top: document.querySelector('#experience').getBoundingClientRect().top + scrollY - 80, behavior: 'instant' }));
  await page.waitForTimeout(300);
  const file = `${name === 'client' ? 'client-about' : `portfolio-cv-${view}`}-${viewport.width}x${viewport.height}-${theme}.png`;
  const bytes = await page.screenshot({ caret: 'hide', animations: 'disabled' });
  if (!options.check) await writeFile(join(root, folder, file), bytes);
  if (name === 'portfolio') {
    const reference = await readFile(join(root, recordPath('evidence/screenshots'), manifest.id, `cv-${view}-${viewport.width}x${viewport.height}-${theme}.png`));
    const match = await comparePixels(page, reference, bytes, viewport.width, viewport.height);
    // The first role's place is the only one that does not fit. Its dates, place and title are the whole of that exception.
    const area = viewport === narrow && view === 'side-dates' ? await page.evaluate(() => { const role = document.querySelector('.szd-portfolio-cv-role'); return [role.getBoundingClientRect().top, role.querySelector('.szd-portfolio-cv-organization').getBoundingClientRect().top]; }) : [0, 0];
    const known = match.pixels > 0 && match.box[1] >= area[0] - 1 && match.box[3] <= area[1] + 1;
    check(`portfolio/screenshot/${file}`, match.pixels === 0 || known, match.pixels === 0 ? 'no pixel differs' : `${match.pixels} pixels differ in ${match.box}${known ? ' (phone-location)' : ''}`);
  }
  await context.close();
  return { file, digest: digest(bytes) };
});

/** Every text and picture of the CV in reading order on screen: where it is, how large, and how it is drawn. */
const drawn = (page, selector) => page.evaluate((within) => {
  const top = document.querySelector('.mh-rule').getBoundingClientRect().bottom;
  const walker = document.createTreeWalker(document.querySelector(within), NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  const found = [];
  const add = (text, box, element) => { const style = getComputedStyle(element); found.push({ text: text.trim().replace(/\s+/g, ' '), place: [box.x, box.y - top, box.width, box.height].map((value) => Math.round(value * 10) / 10), look: [style.color, style.fontSize, style.fontWeight, style.fontFamily, style.opacity, style.textDecorationLine].join(' ') }); };
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === 1) { if (node.tagName === 'IMG') add(`picture ${node.alt}`, node.getBoundingClientRect(), node); continue; }
    if (!/[\p{L}\p{N}]/u.test(node.textContent)) continue;
    const label = node.textContent === 'Impact:';
    if (!label && node.previousElementSibling?.textContent === 'Impact:') continue;
    const range = document.createRange();
    const line = label ? node.parentElement.parentElement : node;
    range.selectNodeContents(line);
    add(line.textContent, range.getBoundingClientRect(), label ? line : node.parentElement);
  }
  return found;
}, selector);

async function wholePage(viewport, theme) {
  const id = `portfolio/whole-page/${viewport.width}-${theme}`;
  const pictures = {};
  let bottom;
  const [live, built] = await Promise.all([['reference', '.cv-wrap'], ['portfolio', '.szd-portfolio-cv']].map(async ([name, selector]) => { const session = await open(name, { viewport, theme }); const seen = await drawn(session.page, selector);
    // The two known differences are left out of the picture.
    await session.page.evaluate((within) => { for (const element of document.querySelectorAll(`${within} *`)) if (element.textContent.trim() === 'Remote / International' || (element.tagName === 'P' && element.textContent.startsWith('Impact:'))) element.style.visibility = 'hidden'; }, selector);
    if (name === 'portfolio') bottom = await session.page.locator(selector).evaluate((element) => Math.floor(element.getBoundingClientRect().bottom));
    pictures[name] = await session.page.screenshot({ caret: 'hide', animations: 'disabled', fullPage: true });
    await session.context.close();
    return seen;
  }));
  const blank = await browser.newPage();
  const match = await comparePixels(blank, pictures.reference, pictures.portfolio, viewport.width, bottom, { shift: true });
  await blank.close();
  const rest = [...built];
  const wrong = [];
  let known = 0;
  for (const item of live) {
    const at = rest.findIndex((other) => other.text === item.text);
    if (at < 0) { wrong.push(`missing "${item.text}"`); continue; }
    const [other] = rest.splice(at, 1);
    const impact = item.text.startsWith('Impact:');
    const far = item.place.map((value, index) => Math.abs(value - other.place[index])).some((distance, index) => distance > (impact && index === 2 ? 12 : 1));
    if (!far && item.look === other.look) continue;
    if (viewport === narrow && item.look === other.look && item.text === 'Remote / International' && item.place[3] > other.place[3] * 2) { known += 1; continue; }
    wrong.push(`"${item.text.slice(0, 40)}" is at ${other.place} ${other.look}, live ${item.place} ${item.look}`);
  }
  wrong.push(...rest.map((item) => `extra "${item.text}"`));
  // The arrow after a link starts at another fraction of a pixel, which gives each of the 20 links a few different pixels.
  if (match.pixels > 200) wrong.push(`${match.pixels} pixels differ in ${match.box}`);
  check(id, wrong.length === 0 && known === (viewport === narrow ? 1 : 0), wrong.length ? wrong.slice(0, 10).join('; ') : `${live.length - known} texts and pictures match in place, size and style${known ? `, and ${known} differs (phone-location)` : ''}; ${match.pixels} pixels differ, at the arrows after links`);
}

// --- Parts, dates, links and rich text on Portfolio's CV (S25.1 to S25.4) --------------------

async function portfolioPage() {
  const cv = JSON.parse(await readFile(join(root, `baseline/snapshots/${snapshot.id}/cvData.json`), 'utf8'));
  const { page, context, problems: thrown } = await open('portfolio');
  const seen = await page.evaluate(() => {
    const count = (name) => [...document.querySelectorAll(`.szd-portfolio-cv ${name}`)].filter((element) => element.getClientRects().length).length;
    const parts = { focus: '.szd-portfolio-cv-focus', contact: '.szd-portfolio-cv-contact li', summary: '.szd-portfolio-cv-about', badge: '.szd-portfolio-badge', chip: '.szd-portfolio-chips li', role: '.szd-portfolio-cv-role', period: '.szd-portfolio-cv-role .szd-portfolio-cv-period', location: '.szd-portfolio-cv-location', website: '.szd-portfolio-cv-website a', project: '.szd-portfolio-cv-project', year: '.szd-portfolio-cv-year', contribution: '.szd-portfolio-cv-contribution', impact: '.szd-portfolio-cv-impact', career: '.szd-portfolio-cv-career-period', education: '.szd-portfolio-cv-education', quote: '.szd-portfolio-quote' };
    const inline = [...document.querySelectorAll('.szd-portfolio-cv-role')].filter((role) => role.querySelector('.szd-portfolio-cv-period').getBoundingClientRect().right > role.querySelector('h3').getBoundingClientRect().left);
    return {
      counts: Object.fromEntries(Object.entries(parts).map(([key, name]) => [key, count(name)])), inline: inline.length,
      phone: [...document.querySelectorAll('.szd-portfolio-cv-contact li')].filter((item) => !item.querySelector('a')).map((item) => item.textContent),
      periods: [...document.querySelectorAll('.szd-portfolio-cv-role .szd-portfolio-cv-period')].map((item) => item.textContent),
      pictures: [...document.querySelectorAll('.szd-portfolio-badge')].filter((image) => !image.complete || image.naturalWidth === 0).map((image) => image.alt),
      bold: [...document.querySelectorAll('.szd-portfolio-cv-achievements strong')].map((item) => item.textContent),
      links: [...document.querySelectorAll('.szd-portfolio-section-nav a')].map((link) => [link.textContent, link.getAttribute('href').slice(1)]),
    };
  });
  const headed = cv.roles.flatMap((role) => role.achievements ?? []).filter((item) => typeof item !== 'string').flatMap(Object.keys);
  const wanted = { focus: 1, contact: seen.counts.contact, summary: 1, badge: badges.length, chip: cv.chips.length, role: cv.roles.length, period: cv.roles.length, location: cv.roles.filter((role) => role.location).length, website: seen.counts.website, project: cv.projects.length, year: cv.projects.filter((item) => item.year).length, contribution: cv.openSource.length, impact: cv.openSource.filter((item) => item.impact).length, career: cv.timelineProjects.length, education: cv.education.length, quote: 1 };
  check('portfolio/parts/count', JSON.stringify(seen.counts) === JSON.stringify(wanted) && seen.counts.website > 0, JSON.stringify(seen.counts));
  check('portfolio/parts/phone-is-text', seen.phone.includes(cv.header.phone), seen.phone.join());
  check('portfolio/parts/dates-at-the-side', seen.inline === 0, `${seen.inline} beside the title`);
  check('portfolio/parts/dates-as-given', [...cv.roles].every((role) => seen.periods.includes(role.period)), seen.periods.join(', '));
  check('portfolio/parts/pictures-load', seen.pictures.length === 0, seen.pictures.join());
  check('portfolio/rich-text/named-slot', headed.length > 0 && seen.bold.join() === headed.join(), seen.bold.join());

  check('portfolio/links/listed', seen.links.length > 0, seen.links.map(([label]) => label).join(', '));
  for (const [label, id] of [...seen.links, ['back to top', 'top']]) {
    const link = id === 'top' ? page.locator('.szd-portfolio-back-to-top a') : page.locator('.szd-portfolio-section-nav').getByRole('link', { name: label, exact: true });
    await link.focus();
    const ring = await link.evaluate((element) => getComputedStyle(element).outlineStyle);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(700);
    const at = await page.evaluate((target) => { const element = document.getElementById(target); const box = (element?.querySelector('h1, h2') ?? element)?.getBoundingClientRect(); return { count: document.querySelectorAll(`[id="${target}"]`).length, hash: location.hash.slice(1), top: Math.round(box?.top), covered: box && !element.contains(document.elementFromPoint(box.left + 5, box.top + box.height / 2)), end: innerHeight + scrollY >= document.documentElement.scrollHeight - 2 }; }, id);
    check(`portfolio/links/${id}`, at.count === 1 && at.hash === id && !at.covered && ring !== 'none' && (at.end || id === 'top' || at.top < 200), JSON.stringify({ ...at, ring }));
  }
  check('portfolio/errors', thrown.length === 0, thrown.join('; '));
  await context.close();
}

// --- Every technology tag: where it goes, and which are plain text -----------------------------

const technologyTags = { portfolio: '.szd-portfolio-cv-technologies li', reference: '.cv-wrap .cv-tech-tag' };
async function tagsOf(name, size) {
  const { page, context } = await open(name, size);
  const found = await page.locator(technologyTags[name]).evaluateAll((all) => all.map((item) => [item.textContent.trim(), (item.matches('a') ? item : item.querySelector('a'))?.getAttribute('href') ?? null]));
  await context.close();
  return found;
}
const sorted = (list) => list.map((item) => JSON.stringify(item)).sort().join();
async function technologyLinks() {
  const catalog = projectsOf((await inputs(snapshot.id))['projects.json'].bytes);
  const keys = new Set(catalog.flatMap((project) => project.tags ?? []).map((tag) => tag.toLowerCase().replace(/\s+/g, '-')));
  const own = await tagsOf('portfolio');
  const hrefs = [...new Set(own.map(([, href]) => href).filter(Boolean))];
  const linked = own.filter(([, href]) => href);
  const misjudged = own.filter(([label, href]) => keys.has(label.toLowerCase().replace(/\s+/g, '-')) !== Boolean(href));
  check('portfolio/tags/linked-only-with-the-exact-tag', own.length > 0 && misjudged.length === 0 && hrefs.every(isTagLink), misjudged.length ? JSON.stringify(misjudged.slice(0, 8)) : `${hrefs.length} destinations, ${linked.length} links, ${own.length - linked.length} technologies as text`);
  check('portfolio/tags/ops-is-text', own.some(([label, href]) => label === 'Ops' && !href), JSON.stringify(own.filter(([label]) => label === 'Ops')));
  for (const viewport of [wide, narrow]) for (const theme of ['light', 'dark']) {
    const seen = await tagsOf('portfolio', { viewport, theme });
    check(`portfolio/tags/same-${viewport.width}-${theme}`, sorted(seen) === sorted(own), `${seen.length} technologies`);
  }
  if (options.site) {
    const live = await tagsOf('reference');
    check('portfolio/tags/as-reference', sorted(live) === sorted(own), `${live.length} in the reference, ${own.length} here`);
  }
  const { page, context } = await open('portfolio');
  const first = page.locator(`${technologyTags.portfolio} a`).first();
  const keyboard = await wrongByKeyboard(page, hosts.portfolio, first, catalog);
  check('portfolio/tags/keyboard', keyboard.length === 0, keyboard.join('; '));
  const direct = await wrongDirectViews(page, hosts.portfolio, servers.portfolio.origin, hrefs, catalog);
  check('portfolio/tags/destinations', direct.length === 0, direct.length ? direct.slice(0, 5).join('; ') : `${hrefs.length} destinations list exactly the projects with the tag`);
  await context.close();
}

// --- The client's short CV (S25.5) and its pages at every width -----------------------------

async function clientPage() {
  const { page, context, problems: thrown } = await open('client');
  const seen = await page.evaluate(() => ({
    order: [...document.querySelector('main').children].map((element) => [...element.classList].filter((name) => name !== 'szd-portfolio-section').join(' ') || element.tagName),
    headings: [...document.querySelectorAll('main :is(h1, h2)')].map((heading) => `${heading.tagName} ${heading.textContent}`),
    links: [...document.querySelectorAll('.szd-portfolio-section-nav a')].map((link) => link.getAttribute('href')),
    empty: [...document.querySelectorAll('main *')].filter((element) => element.tagName !== 'IMG' && element.textContent.trim() === '').length,
    gaps: [...document.querySelector('main').children].slice(1).map((element, index) => Math.round(element.getBoundingClientRect().top - document.querySelector('main').children[index].getBoundingClientRect().bottom)),
  }));
  check('client/about/order', seen.order.join() === 'szd-portfolio-cv-header,szd-portfolio-section-nav,szd-portfolio-contribution-list,szd-portfolio-role-timeline', seen.order.join());
  check('client/about/headings', seen.headings.join() === 'H1 Mira Vale,H2 Given away,H2 Selected roles', seen.headings.join());
  check('client/about/links', seen.links.join() === '#given,#selected-roles', seen.links.join());
  check('client/about/nothing-left-behind', seen.empty === 0 && seen.gaps.every((gap) => gap >= 0 && gap < 48), `${seen.empty} empty elements, gaps ${seen.gaps}`);
  for (const target of seen.links) {
    await page.locator(`.szd-portfolio-section-nav a[href="${target}"]`).click();
    check(`client/about/links/${target.slice(1)}`, await page.locator(target).count() === 1 && await page.evaluate((id) => { const { top, bottom } = document.querySelector(id).getBoundingClientRect(); return location.hash === id && top < innerHeight && bottom > 0; }, target));
  }
  await page.goto(`${servers.client.origin}/client-demo/notebook`);
  await page.locator('main .szd-portfolio-education-list').waitFor();
  const alone = await page.evaluate(() => ['.szd-portfolio-cv-about', '.szd-portfolio-achievement-list', '.szd-portfolio-education-list'].map((name) => document.querySelectorAll(`main > ${name}`).length));
  check('client/blocks-without-a-cv-model', alone.join() === '1,1,1', alone.join());
  check('client/errors', thrown.length === 0, thrown.join('; '));
  await context.close();
}

async function fits(name, width) {
  const { page, context } = await open(name, { viewport: { width, height: 844 } });
  const wrong = await page.evaluate(() => {
    const cut = [...document.querySelectorAll('main :is(h1, h2, h3, p, li, a, img)')].filter((element) => { const box = element.getBoundingClientRect(); return box.width > 0 && (box.right > innerWidth + 0.5 || box.left < 0); }).map((element) => `cut: ${element.textContent.slice(0, 30)}`);
    const over = [...document.querySelectorAll('.szd-portfolio-entry')].flatMap((entry) => { const parts = [...entry.children].map((part) => part.getBoundingClientRect()); return parts.flatMap((a, index) => parts.slice(index + 1).filter((b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4).map(() => `overlap in: ${entry.firstElementChild.textContent}`)); });
    return [...(document.documentElement.scrollWidth > innerWidth ? [`the page is ${document.documentElement.scrollWidth} wide`] : []), ...cut, ...over];
  });
  check(`${name}/fits/${width}`, wrong.length === 0, wrong.slice(0, 5).join('; '));
  await context.close();
}

const run = (id, action) => action().catch((error) => check(`${id}/stopped`, false, error.message));
await Promise.all([run('portfolio', portfolioPage), run('portfolio/tags', technologyLinks), run('client', clientPage)]);
await fromPool(['portfolio', 'client'].flatMap((name) => [320, 390, 768, 769, 1440].map((width) => [name, width])), 4, ([name, width]) => run(`${name}/fits/${width}`, () => fits(name, width)));
if (options.site) await fromPool([wide, narrow].flatMap((viewport) => ['light', 'dark'].map((theme) => [viewport, theme])), 2, ([viewport, theme]) => run('portfolio/whole-page', () => wholePage(viewport, theme)));
await browser.close();
await Promise.all(Object.values(servers).map((server) => server.close()));
if (!options.work) await rm(work, { recursive: true, force: true });
items.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
if (!options.check) await writeFile(join(root, recordPath('evidence/cv-record.json')), `${JSON.stringify({ version: 1, referenceId: manifest.id, snapshotId: snapshot.id, exceptions, items, screenshots: shots }, null, 1)}\n`);
console.log(problems.length ? problems.join('\n') : `CV checks pass: ${items.length} items.`);
process.exitCode = problems.length ? 1 : 0;
