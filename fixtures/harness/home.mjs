// S27: Home. Compares Portfolio's Home with the live site's, opens every link of it, and checks the client's Home with and without its theme.
// Usage: node fixtures/harness/home.mjs [--work <folder of a gate build>] [--site <built reference>] [--check]
// The stored record needs --site, which adds the comparison of the whole page and records what each live link opens.
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { recordPath, snapshotPath } from './baseline.mjs';
import { chromium, digest, fromPool, inputs, openPage, readJson, root, serve } from './lib.mjs';
import { comparePixels } from './pixels.mjs';
import { buildClient, buildPortfolio, clientInput, pack } from './sites.mjs';
import { hosts, isTagLink, projectsOf, viewOf, wrongByKeyboard, wrongDirectViews, wrongView } from './tag-links.mjs';

const { values: options } = parseArgs({ options: { work: { type: 'string' }, site: { type: 'string' }, check: { type: 'boolean', default: false } } });
if (!options.check && !options.site) throw new Error('Writing the record needs --site <built reference>. Use --check to compare without it.');
const manifest = await readJson(recordPath('evidence/reference-manifest.json'));
const snapshot = await readJson(snapshotPath);
const liveLinks = (await readJson(recordPath('evidence/reference-links.json'))).filter((link) => link.from === '/');
const files = await inputs(snapshot.id);
const now = snapshot.inputs[0].capturedAt;
const work = options.work ?? await mkdtemp(join(tmpdir(), 'portfolio-home-'));
const sites = options.work
  ? { portfolio: join(work, 'portfolio/build'), client: join(work, 'client/demo') }
  : await pack(join(work, 'archive')).then((archive) => Promise.all([buildPortfolio(join(work, 'portfolio'), archive), buildClient(join(work, 'client'), archive)])).then(([portfolio, client]) => ({ portfolio: portfolio.site, client: client.demo.site }));
const servers = { portfolio: await serve(sites.portfolio), client: await serve(sites.client, { base: '/client-demo/', spa: true }), ...(options.site ? { reference: await serve(options.site) } : {}) };
const browser = await chromium().launch();
const wide = { width: 1440, height: 900 };
const narrow = { width: 390, height: 844 };
const sizes = [wide, narrow].flatMap((viewport) => ['light', 'dark'].map((theme) => ({ viewport, theme })));
const ready = { portfolio: '.szd-portfolio-technology', reference: '.techItem', client: 'main .szd-portfolio-role-timeline' };
const technology = { portfolio: ['.szd-portfolio-technology', '.szd-portfolio-technology-more'], reference: ['.techGrid > *', '.tooltip'] };

/** The known differences from the live page. Each names what differs and is confined to it. */
const exceptions = {
  'long-title': 'A long project title breaks over two lines, so the round link beside it can be used. On the live page the title pushes the link out of the card, where it is cut off.',
  'touch-names': 'On a touch screen the names under a technology are always listed. The live page has them only in the box that opens on hover.',
};
const items = [];
const problems = [];
const check = (id, ok, detail = '') => { items.push({ id, result: ok ? 'pass' : 'fail', ...(detail ? { detail } : {}) }); if (!ok) problems.push(`${id}: ${detail}`); };
const run = (id, action) => action().catch((error) => check(`${id}/stopped`, false, error.message));

async function open(name, { viewport = wide, theme = 'light', touch = false, path = name === 'client' ? '/client-demo/' : '/' } = {}) {
  const served = name === 'client' ? (await clientInput('client-site', '/client-demo/')).served : {};
  const session = await openPage(browser, { origin: servers[name].origin, files, served, now, viewport, touch });
  const { page, context } = session;
  await context.addInitScript(([key, value]) => localStorage.setItem(key, value), [name === 'client' ? 'mira-theme' : 'theme', theme]);
  await page.goto(servers[name].origin + path);
  await page.locator(ready[name]).first().waitFor();
  await page.evaluate(async () => { document.activeElement?.blur(); await document.fonts.ready; });
  await page.waitForTimeout(300);
  return session;
}

// --- The live page, screenshot by screenshot and as a whole (S27.5) --------------------------

const folder = recordPath('evidence/screenshots/s27-home');
if (!options.check) { await rm(join(root, folder), { recursive: true, force: true }); await mkdir(join(root, folder), { recursive: true }); }
const take = (page, rest) => page.screenshot({ caret: 'hide', animations: 'disabled', ...rest });
/** Gives the fixture's titles the live page's one line, which pushes the round link aside, so that only this difference is set aside. */
const oneLine = (page) => page.evaluate(() => {
  for (const card of document.querySelectorAll('.szd-portfolio-recent-projects .szd-portfolio-project')) {
    const title = card.querySelector('.szd-portfolio-project-title');
    card.style.overflow = 'hidden';
    title.style.overflowWrap = 'normal';
    card.querySelector('.szd-portfolio-project-links')?.style.setProperty('transform', `translateX(${title.scrollWidth - title.clientWidth}px)`);
  }
});
const views = { default: undefined, 'category-cards': '.szd-portfolio-category-grid', 'technology-cards': '.szd-portfolio-tech-stack' };
async function screenshot(view, { viewport, theme }) {
  const { page, context } = await open('portfolio', { viewport, theme });
  const settle = async () => { if (views[view]) await page.evaluate((selector) => scrollTo({ top: document.querySelector(selector).getBoundingClientRect().top + scrollY - 80, behavior: 'instant' }), views[view]); await page.waitForTimeout(200); };
  await settle();
  const file = `home-${view}-${viewport.width}x${viewport.height}-${theme}.png`;
  const bytes = await take(page);
  if (!options.check) await writeFile(join(root, folder, file), bytes);
  const reference = await readFile(join(root, recordPath('evidence/screenshots'), manifest.id, file));
  let match = await comparePixels(page, reference, bytes, viewport.width, viewport.height);
  const known = match.pixels > 0;
  if (known) { await oneLine(page); await settle(); match = await comparePixels(page, reference, await take(page), viewport.width, viewport.height); }
  check(`portfolio/screenshot/${file}`, match.pixels === 0, match.pixels === 0 ? `no pixel differs${known ? ' once titles have one line (long-title)' : ''}` : `${match.pixels} pixels differ in ${match.box}`);
  await context.close();
  return { file, digest: digest(bytes) };
}

/** Every visible text of the page outside the boxes, in document order: where it is, how large, and how it is drawn. */
const drawn = (page) => page.evaluate(() => {
  const top = document.querySelector('.mh-rule').getBoundingClientRect().bottom;
  const main = document.querySelector('.fixture-content') ?? document.querySelector('main');
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  const found = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement;
    if (!node.textContent.trim() || element.closest('.tooltip, .szd-portfolio-technology-more, .szd-portfolio-hero')) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    const style = getComputedStyle(element);
    let opacity = 1;
    for (let at = element; at !== main; at = at.parentElement) opacity *= getComputedStyle(at).opacity;
    if (box.width) found.push({ text: node.textContent.trim().replace(/\s+/g, ' '), place: [box.x, box.y - top, box.width, box.height].map((value) => Math.round(value * 10) / 10), look: [style.color, style.fontSize, style.fontWeight, style.fontFamily, opacity.toFixed(2), style.textTransform, style.letterSpacing].join(' ') });
  }
  return found;
});
async function wholePage({ viewport, theme }) {
  const [live, built] = await Promise.all(['reference', 'portfolio'].map(async (name) => {
    const { page, context } = await open(name, { viewport, theme });
    if (name === 'portfolio') await oneLine(page);
    const texts = await drawn(page);
    const end = await page.evaluate(() => Math.floor((document.querySelector('.fixture-content') ?? document.querySelector('main')).getBoundingClientRect().bottom));
    const shot = await take(page, { fullPage: true });
    if (name === 'reference') await context.close();
    return { texts, shot, end, page, context };
  }));
  const wrong = [];
  for (let index = 0; index < Math.max(live.texts.length, built.texts.length); index += 1) {
    const [one, two] = [live.texts[index], built.texts[index]];
    if (one?.text !== two?.text) { wrong.push(`text ${index + 1} is "${two?.text}", live "${one?.text}"`); break; }
    if (one.place.some((value, at) => Math.abs(value - two.place[at]) > 1) || one.look !== two.look) wrong.push(`"${one.text.slice(0, 40)}" is at ${two.place} ${two.look}, live ${one.place} ${one.look}`);
  }
  const match = await comparePixels(built.page, live.shot, built.shot, viewport.width, built.end);
  await built.context.close();
  // On a page this tall the browser may round one pixel of a curve differently.
  if (match.pixels > 2) wrong.push(`${match.pixels} pixels differ in ${match.box}`);
  if (live.texts.length < 100) wrong.push('the live page shows too little');
  check(`portfolio/whole-page/${viewport.width}-${theme}`, wrong.length === 0, wrong.length ? wrong.slice(0, 8).join('; ') : `${live.texts.length} texts match, and ${match.pixels || 'no'} pixels are different once titles have one line (long-title)`);
}

/** The box under one technology, drawn by both sites. */
async function box(theme) {
  const [live, built] = await Promise.all(['reference', 'portfolio'].map(async (name) => {
    const { page, context } = await open(name, { theme });
    await page.evaluate((selector) => { const section = document.querySelector(selector); section.scrollIntoView({ block: 'start', behavior: 'instant' }); }, name === 'portfolio' ? '.szd-portfolio-tech-stack' : '.techStack');
    await page.locator(technology[name][0]).filter({ hasText: 'ORM' }).first().hover();
    await page.waitForTimeout(600);
    const shot = await take(page, { clip: { x: 700, y: 0, width: 600, height: 500 } });
    if (name === 'reference') await context.close();
    return { shot, page, context };
  }));
  const match = await comparePixels(built.page, live.shot, built.shot, 600, 500);
  await built.context.close();
  check(`portfolio/names/box-as-live-${theme}`, match.pixels === 0, match.pixels ? `${match.pixels} pixels differ in ${match.box}` : 'no pixel differs');
}

// --- What Home shows (S27.1) ----------------------------------------------------------------

async function parts() {
  const data = JSON.parse(files['portfolioData.json'].bytes);
  const { page, context, problems: thrown } = await open('portfolio');
  const seen = await page.evaluate(() => {
    const all = (selector, from = document) => [...from.querySelectorAll(selector)].map((element) => element.textContent.trim());
    return {
      hero: all('.szd-portfolio-hero > *'), statistics: [...document.querySelectorAll('.szd-portfolio-statistic')].map((item) => all('p', item)),
      categories: [...document.querySelectorAll('.szd-portfolio-category')].map((item) => [...all('.szd-portfolio-category-icon', item), ...all('h3', item), ...all('p', item)]),
      technologies: [...document.querySelectorAll('.szd-portfolio-technology')].map((item) => [...all('.szd-portfolio-technology-label', item), ...all('.szd-portfolio-technology-category', item), ...all('.szd-portfolio-technology-names li', item)]),
      recent: [...document.querySelectorAll('.szd-portfolio-recent-projects .szd-portfolio-project')].map((item) => [...all('h4', item), all('p', item).length, all('li', item).length]),
    };
  });
  const same = (id, one, two) => check(`portfolio/parts/${id}`, JSON.stringify(one) === JSON.stringify(two) && one.length > 0, JSON.stringify(one) === JSON.stringify(two) ? `${one.length} as in the data` : `${JSON.stringify(one).slice(0, 300)}, expected ${JSON.stringify(two).slice(0, 300)}`);
  same('introduction', seen.hero, [data.header.title, data.header.subtitle]);
  same('statistics', seen.statistics, data.stats.map((item) => [String(item.number), item.label]));
  same('categories', seen.categories, data.projects.map((item) => [item.icon, item.category, item.description]));
  same('technologies', seen.technologies, data.technologies.flatMap((group) => (group.subCategories?.length ? group.subCategories : [group]).map((item) => [item.name, group.name, ...(item.name === group.name ? [] : item.subCategories ?? [])])));
  check('portfolio/parts/recent-projects', seen.recent.length === 3 && seen.recent.every((item) => item[1] === 1 && item[2] > 0), JSON.stringify(seen.recent));
  const cut = await page.evaluate(() => [...document.querySelectorAll('.szd-portfolio-recent-projects .szd-portfolio-project')].filter((card) => { const [link, own] = [card.querySelector('.szd-portfolio-project-links a')?.getBoundingClientRect(), card.getBoundingClientRect()]; return link && link.right > own.right; }).length);
  check('portfolio/parts/round-links-inside-their-cards', cut === 0, `${cut} outside`);
  check('portfolio/errors', thrown.length === 0, thrown.join('; '));
  await context.close();
}

// --- Every link of Home and what it opens (S27.2) --------------------------------------------

async function openLinks(name, hrefs) {
  const host = hosts[name];
  const seen = {};
  await fromPool([0, 1, 2, 3], 4, async (part) => {
    const { page, context } = await open(name);
    for (const href of hrefs.filter((_, index) => index % 4 === part)) {
      await page.locator(`main a[href="${href}"], .fixture-content a[href="${href}"]`).first().click();
      await page.locator(host.ready).first().waitFor();
      await page.waitForTimeout(400);
      seen[href] = await viewOf(page, host);
      await page.goto(`${servers[name].origin}/`);
      await page.locator(ready[name]).first().waitFor();
    }
    await context.close();
  });
  return Object.fromEntries(hrefs.map((href) => [href, seen[href]]));
}
async function links() {
  const { page, context } = await open('portfolio');
  const squeezed = (value) => value.replace(/\s+/g, '');
  const own = await page.locator('.fixture-content a').evaluateAll((all) => all.map((link) => ({ text: link.textContent, href: link.getAttribute('href'), target: link.target })));
  await context.close();
  // A project's round link has words for screen readers here, and none on the live page.
  const key = (link) => `${link.href.startsWith('/') ? squeezed(link.text) : 'project'} ${link.href}`;
  const [here, there] = [own.map(key).sort(), liveLinks.map(key).sort()];
  check('portfolio/links/destinations', here.join('|') === there.join('|'), here.join('|') === there.join('|') ? `${here.length} links go where the live ones go` : `only here: ${here.filter((one) => !there.includes(one))}; only live: ${there.filter((one) => !here.includes(one))}`);
  check('portfolio/links/external', own.filter((link) => !link.href.startsWith('/')).every((link) => link.target === '_blank'), 'each opens in a new tab');
  const hrefs = [...new Set(liveLinks.map((link) => link.href).filter((href) => href.startsWith('/')))];
  if (options.site) {
    const views = await openLinks('reference', hrefs);
    if (options.check) check('reference/links/views', JSON.stringify(views) === JSON.stringify(await readJson(recordPath('expected/home-links.json'))), `${hrefs.length} live views are the recorded ones`);
    else await writeFile(join(root, recordPath('expected/home-links.json')), `${JSON.stringify(views, null, 1)}\n`);
  }
  const recorded = await readJson(recordPath('expected/home-links.json'));
  const views = await openLinks('portfolio', hrefs);
  for (const href of hrefs) {
    const same = JSON.stringify(views[href]) === JSON.stringify(recorded[href]) && recorded[href].results !== undefined && Number(/\d+/.exec(recorded[href].results)?.[0] ?? 0) === recorded[href].projects.length;
    check(`portfolio/links${href.replace('/projects', '')}`, same, same ? recorded[href].results : `${JSON.stringify(views[href]).slice(0, 300)}, live ${JSON.stringify(recorded[href]).slice(0, 300)}`);
  }
  const empty = hrefs.filter((href) => !(views[href]?.projects.length > 0));
  check('portfolio/tags/none-empty', empty.length === 0, empty.length ? empty.join() : `${hrefs.length} destinations list projects`);
}

// --- Every tag link against the catalogue -----------------------------------------------------

const tagHrefs = (page) => page.locator('.fixture-content a').evaluateAll((all) => all.map((link) => link.getAttribute('href')).filter((href) => href?.startsWith('/projects?filter=tag-')));
async function tags() {
  const catalog = projectsOf(files['projects.json'].bytes);
  const { page, context } = await open('portfolio');
  const own = await tagHrefs(page);
  const hrefs = [...new Set(own)];
  const clicked = await openLinks('portfolio', hrefs);
  const wrong = hrefs.flatMap((href) => wrongView(clicked[href], href, catalog));
  check('portfolio/tags/destinations', hrefs.length > 0 && wrong.length === 0, wrong.length ? wrong.slice(0, 5).join('; ') : `${hrefs.length} tag destinations, ${own.length} links, each lists exactly the projects with the tag`);
  const links = { 'recent-tag': '.szd-portfolio-recent-projects a[href^="/projects?filter=tag-"]', technology: '.szd-portfolio-technology a[href^="/projects?filter=tag-"]' };
  for (const [name, selector] of Object.entries(links)) {
    await page.goto(`${servers.portfolio.origin}/`);
    await page.locator(ready.portfolio).first().waitFor();
    const reasons = await wrongByKeyboard(page, hosts.portfolio, page.locator(selector).first(), catalog);
    check(`portfolio/tags/keyboard-${name}`, reasons.length === 0, reasons.join('; '));
  }
  const direct = await wrongDirectViews(page, hosts.portfolio, servers.portfolio.origin, hrefs, catalog);
  check('portfolio/tags/direct', direct.length === 0, direct.length ? direct.slice(0, 5).join('; ') : `${hrefs.length} addresses open the same views and stay as they are`);
  await context.close();
  for (const size of sizes) {
    const other = await open('portfolio', size);
    const seen = await tagHrefs(other.page);
    check(`portfolio/tags/links-${size.viewport.width}-${size.theme}`, seen.join() === own.join() && own.every(isTagLink), `${seen.length} tag links`);
    await other.context.close();
  }
}

// --- The names under a technology, by pointer, keyboard and touch (S27.3) ---------------------

const readable = (page) => page.evaluate(() => [...document.querySelectorAll('.szd-portfolio-technology-more')].flatMap((more) => {
  const names = [...more.querySelectorAll('li')].filter((item) => item.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
  if (names.length === 0) return [];
  const boxes = names.map((item) => item.getBoundingClientRect());
  return [{ of: more.parentElement.querySelector('.szd-portfolio-technology-label').textContent, names: names.map((item) => item.textContent), inside: boxes.every((at) => at.left >= 0 && at.right <= innerWidth && at.top >= 0 && at.bottom <= innerHeight), wide: document.documentElement.scrollWidth <= innerWidth }];
}));
async function names() {
  const data = JSON.parse(files['portfolioData.json'].bytes);
  const wanted = data.technologies.flatMap((group) => (group.subCategories ?? []).filter((item) => item.subCategories?.length).map((item) => [item.name, item.subCategories]));
  const judge = (id, seen) => { const wrong = wanted.filter(([of, list], index) => !(seen[index]?.length === 1 && seen[index][0].of === of && seen[index][0].names.join() === list.join() && seen[index][0].inside && seen[index][0].wide)); check(`portfolio/names/${id}`, wrong.length === 0 && wanted.length > 20, wrong.length ? wrong.slice(0, 5).map(([of]) => `${of}: ${JSON.stringify(seen[wanted.findIndex(([name]) => name === of)])}`).join('; ') : `${wanted.length} technologies`); };
  const rows = '.szd-portfolio-technology:has(.szd-portfolio-technology-more)';
  for (const viewport of [wide, narrow]) {
    const { page, context } = await open('portfolio', { viewport });
    const count = await page.locator(rows).count();
    const pointed = [];
    for (let index = 0; index < count; index += 1) { await page.locator(rows).nth(index).hover(); pointed.push(await readable(page)); }
    judge(`pointer-${viewport.width}`, pointed);
    await page.mouse.move(0, 0);
    const closed = await readable(page);
    check(`portfolio/names/closed-${viewport.width}`, closed.length === 0, `${closed.length} open without a pointer or the focus`);
    // Tab walks the page. Each technology with names must be a stop, linked or not.
    const focused = [];
    await page.locator('.szd-portfolio-recent-projects a').last().focus();
    for (let step = 0; step < 60; step += 1) {
      await page.keyboard.press('Tab');
      const at = await page.evaluate(() => { const item = document.activeElement.closest('.szd-portfolio-technology'); return item ? [item.querySelector('.szd-portfolio-technology-more') !== null, getComputedStyle(document.activeElement).outlineStyle] : null; });
      if (at === null) break;
      // The page scrolls to the focus smoothly.
      await page.waitForFunction(() => { const last = window.__lastScroll; window.__lastScroll = scrollY; return last === scrollY; }, undefined, { polling: 60 });
      if (at[0]) focused.push(at[1] === 'none' ? [] : await readable(page));
    }
    judge(`keyboard-${viewport.width}`, focused);
    await context.close();
  }
  const { page, context } = await open('portfolio', { viewport: narrow, touch: true });
  const seen = await readable(page);
  const overlap = await page.evaluate(() => [...document.querySelectorAll('.szd-portfolio-technology-more')].filter((more) => { const at = more.getBoundingClientRect(); const item = more.parentElement.getBoundingClientRect(); const category = more.parentElement.querySelector('.szd-portfolio-technology-category').getBoundingClientRect(); return at.top < category.bottom || at.bottom > item.bottom; }).length);
  const missing = wanted.filter(([of, list]) => seen.find((one) => one.of === of)?.names.join() !== list.join());
  check('portfolio/names/touch', missing.length === 0 && overlap === 0 && seen.every((one) => one.wide), missing.length ? missing.map(([of]) => of).join() : `${seen.length} technologies list their names without a tap (touch-names)`);
  await context.close();
}

// --- The client's own Home, with its theme and before it (S27.4, S27.6) ------------------------

const clientFacts = (page) => page.evaluate(() => {
  const all = (selector, from = document) => [...from.querySelectorAll(selector)];
  const shown = (element) => element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && element.getBoundingClientRect().width > 1;
  const cards = all('.szd-portfolio-project-grid .szd-portfolio-project').map((card) => ({ title: card.querySelector('h3').textContent, at: card.getBoundingClientRect() }));
  const texts = all('main :is(h1, h2, h3, p, a, li)').filter((element) => element.children.length === 0 && shown(element)).map((element) => { const range = document.createRange(); range.selectNodeContents(element); return [element, range.getBoundingClientRect()]; });
  const cut = texts.filter(([element, at]) => at.left < 0 || at.right > innerWidth + 0.5 || element.scrollWidth > element.clientWidth + 1 && getComputedStyle(element).overflow !== 'visible').map(([element]) => `cut: ${element.textContent}`);
  const over = texts.flatMap(([one, a], index) => texts.slice(index + 1).filter(([, b]) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1).map(([two]) => `overlap: ${one.textContent} and ${two.textContent}`));
  const owned = [...document.styleSheets].map((sheet) => { const selectors = [...sheet.cssRules].flatMap((rule) => (rule.selectorText ? [rule.selectorText] : [...(rule.cssRules ?? [])].map((inner) => inner.selectorText ?? ''))).flatMap((text) => text.split(',')).map((text) => text.trim()).filter(Boolean); return { file: new URL(sheet.href).pathname.split('/').pop().replace(/-.*/, ''), rules: selectors.length, foreign: selectors.filter((text) => !text.startsWith('.szd-portfolio-') && !text.startsWith('[data-szd-portfolio-')).length }; });
  return {
    cards: cards.map((card) => card.title), columns: new Set(cards.map((card) => Math.round(card.at.left))).size, cardsFit: cards.every((card) => card.at.left >= 0 && card.at.right <= innerWidth),
    order: all('.home > *').map((element) => element.id || [...element.classList].at(-1)), sheets: owned, styled: all('style').length, wide: document.documentElement.scrollWidth <= innerWidth, wrong: [...cut, ...over],
    look: ['.szd-portfolio-title', '.szd-portfolio-project'].map((selector) => { const style = getComputedStyle(document.querySelector(selector)); return [style.fontWeight, style.color, style.backgroundColor, style.borderTopWidth].join(' '); }).join(' | '),
  };
});
const tree = async (page) => (await page.locator('main').ariaSnapshot()).replace(/\n\s*- \/url: .*/g, (line) => line);
const wantedTree = [/heading "Mira Vale" \[level=1\]/, /heading "Case studies" \[level=2\]/, /heading "Civic Exhibit" \[level=3\]/, /heading "Atlas Identity" \[level=3\]/, /heading "Where I have worked" \[level=2\]/, /heading "Lead Designer" \[level=3\]/, /heading "Independent Designer" \[level=3\]/, /link "View exhibit":\s*- \/url: https:\/\/example\.test\/exhibit/, /link "View identity":\s*- \/url: https:\/\/example\.test\/atlas/, /link "branding":\s*- \/url: \/client-demo\/work\?tags=branding/, /2021 – Present/, /2018 – 2021/, /Studio North/, /Self-employed/];
async function client(state, viewport, theme = 'light') {
  const { page, context, problems: thrown } = await open('client', { viewport, theme, path: state === 'plain' ? '/client-demo/plain.html' : '/client-demo/' });
  const seen = await clientFacts(page);
  const snapshotTree = await tree(page);
  const missing = wantedTree.filter((pattern) => !pattern.test(snapshotTree)).map(String);
  const id = `client/${state}/${viewport.width}-${theme}`;
  const file = `client-home-${state}-${viewport.width}x${viewport.height}-${theme}.png`;
  const bytes = await take(page, { fullPage: true });
  if (!options.check) await writeFile(join(root, folder, file), bytes);
  check(`${id}/order`, seen.order.join() === 'szd-portfolio-hero,szd-portfolio-section-nav,case-studies,places,contact' && seen.cards.join() === 'Civic Exhibit,Atlas Identity', `${seen.order.join()}: ${seen.cards.join()}`);
  check(`${id}/grid`, seen.columns === (viewport === wide ? 2 : 1) && seen.cardsFit, `${seen.columns} columns`);
  check(`${id}/accessible`, missing.length === 0, missing.length ? `missing ${missing.join()}` : `${wantedTree.length} headings, links and entries`);
  check(`${id}/layout`, seen.wide && seen.wrong.length === 0, seen.wrong.slice(0, 5).join('; '));
  const own = seen.sheets.reduce((sum, sheet) => sum + sheet.foreign, 0);
  check(`${id}/stylesheets`, state === 'plain' ? seen.sheets.length === 1 && own === 0 && seen.styled === 0 && seen.sheets[0].rules > 50 : own > 0, seen.sheets.map((sheet) => `${sheet.file}: ${sheet.rules} selectors, ${sheet.foreign} of the site's own`).join('; '));
  check(`${id}/errors`, thrown.length === 0, thrown.join('; '));
  await context.close();
  return { file, digest: digest(bytes), look: seen.look };
}

/** Every recent project shows its whole title and its GitHub link (long-title). Then each card gets the longest title of the catalogue. */
async function titles(width) {
  const { page, context } = await open('portfolio', { viewport: { width, height: 844 }, touch: width < 700 });
  const longest = [...new Set(files['projects.json'].bytes.toString().match(/"title":\s*"(?:[^"\\]|\\.)*"/g).map((text) => JSON.parse(`{${text}}`).title))].sort((one, two) => two.length - one.length)[0];
  const look = () => page.evaluate(() => [...document.querySelectorAll('.szd-portfolio-recent-projects .szd-portfolio-project')].map((card) => {
    const [title, link] = [card.querySelector('.szd-portfolio-project-title'), card.querySelector('.szd-portfolio-project-links a')];
    card.scrollIntoView({ block: 'center', behavior: 'instant' });
    const range = document.createRange();
    range.selectNodeContents(title);
    const lines = [...range.getClientRects()];
    const own = card.getBoundingClientRect();
    const inside = (box) => box.left >= Math.max(own.left, 0) && box.right <= Math.min(own.right, innerWidth) && box.top >= own.top && box.bottom <= own.bottom;
    const box = link?.getBoundingClientRect();
    const seen = (at, x, y) => at.contains(document.elementFromPoint(x, y));
    return {
      text: title.textContent, lines: new Set(lines.map((line) => Math.round(line.top))).size, link: Boolean(link),
      title: lines.every((line) => inside(line) && [line.left + 2, line.right - 2].every((x) => seen(title, x, (line.top + line.bottom) / 2))),
      round: !link || (inside(box) && box.width >= 24 && box.height >= 24 && [[box.left + box.width / 2, box.top + 4], [box.left + box.width / 2, box.bottom - 4], [box.left + 4, box.top + box.height / 2], [box.right - 4, box.top + box.height / 2]].every(([x, y]) => seen(link, x, y)) && link.checkVisibility({ visibilityProperty: true, opacityProperty: true })),
      apart: !link || lines.every((line) => line.right <= box.left || line.left >= box.right || line.bottom <= box.top || line.top >= box.bottom),
    };
  }));
  const judge = (id, cards) => { const wrong = cards.filter((card) => !(card.title && card.round && card.apart)); check(`portfolio/titles/${id}-${width}`, cards.length === 3 && cards.some((card) => card.link) && wrong.length === 0, wrong.length ? JSON.stringify(wrong) : cards.map((card) => `${card.text}: ${card.lines} line${card.lines === 1 ? '' : 's'}, ${card.link ? 'link visible' : 'no link'}`).join('; ')); };
  judge('recent', await look());
  await page.evaluate((text) => { for (const title of document.querySelectorAll('.szd-portfolio-recent-projects .szd-portfolio-project-title')) title.textContent = text; }, longest);
  judge('longest', await look());
  await context.close();
}

async function fits(name, width) {
  const { page, context } = await open(name, { viewport: { width, height: 844 }, touch: name === 'portfolio' && width < 700 });
  const wrong = await page.evaluate(() => {
    const cut = [...document.querySelectorAll('main :is(h1, h2, h3, h4, p, li, a), .fixture-content :is(h2, h3, h4, p, li, a)')].filter((element) => { const box = element.getBoundingClientRect(); return box.width > 1 && (box.right > innerWidth + 0.5 || box.left < 0); }).map((element) => `cut: ${element.textContent.slice(0, 30)}`);
    return [...(document.documentElement.scrollWidth > innerWidth ? [`the page is ${document.documentElement.scrollWidth} wide`] : []), ...cut];
  });
  check(`${name}/fits/${width}`, wrong.length === 0, wrong.slice(0, 5).join('; '));
  await context.close();
}

const shots = [];
const keep = async (job) => { const shot = await job(); if (shot) shots.push(shot); return shot; };
await fromPool([
  () => run('portfolio/links', links), () => run('portfolio/tags', tags), () => run('portfolio/names', names), () => run('portfolio/parts', parts),
  ...sizes.flatMap((size) => Object.keys(views).map((view) => () => run(`portfolio/screenshot/${view}`, () => keep(() => screenshot(view, size))))),
  ...(options.site ? [...sizes.map((size) => () => run('portfolio/whole-page', () => wholePage(size))), ...['light', 'dark'].map((theme) => () => run('portfolio/names/box', () => box(theme)))] : []),
  () => run('client', async () => {
    const looks = [];
    for (const size of sizes) looks.push(await keep(() => client('themed', size.viewport, size.theme)));
    for (const viewport of [wide, narrow]) looks.push(await keep(() => client('plain', viewport)));
    check('client/theme', new Set([looks[0], looks[1], looks[4]].map((shot) => shot.look)).size === 3, 'light, dark and no theme each look different');
    for (const shot of looks) delete shot.look;
  }),
  ...[320, 390, 768, 997, 1440, 1920].map((width) => () => run(`portfolio/titles/${width}`, () => titles(width))),
  ...['portfolio', 'client'].flatMap((name) => [320, 390, 768, 997, 1440].map((width) => () => run(`${name}/fits/${width}`, () => fits(name, width)))),
], 5, (job) => job());
await browser.close();
await Promise.all(Object.values(servers).map((server) => server.close()));
if (!options.work) await rm(work, { recursive: true, force: true });
const byName = (key) => (a, b) => a[key].localeCompare(b[key], 'en', { numeric: true });
items.sort(byName('id'));
if (!options.check) await writeFile(join(root, recordPath('evidence/home-record.json')), `${JSON.stringify({ version: 1, referenceId: manifest.id, snapshotId: snapshot.id, exceptions, items, screenshots: shots.sort(byName('file')) }, null, 1)}\n`);
console.log(problems.length ? `${problems.join('\n')}\n${problems.length} of ${items.length} failed.` : `Home checks pass: ${items.length} items.`);
process.exitCode = problems.length ? 1 : 0;
