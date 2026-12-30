// S26: the Projects page. Compares Portfolio's page with the live site's recorded cases and screenshots, and checks the client's page.
// Usage: node fixtures/harness/projects.mjs [--work <folder of a gate build>] [--site <built reference>] [--check]
// The stored record needs --site, which adds the comparison of the whole page, text by text, and the time zone runs of the live site.
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { checkInputs, compareCase } from './compare.mjs';
import { legacyCases } from './legacy-cases.mjs';
import { expectedLegacy, foundCounts, observedLegacy } from './legacy-expected.mjs';
import { chromium, digest, fromPool, inputs, openPage, readJson, root, serve } from './lib.mjs';
import { comparePixels } from './pixels.mjs';
import { referenceHost } from './reference-host.mjs';
import { runCase } from './run-case.mjs';
import { buildClient, buildPortfolio, clientHost, clientInput, pack, portfolioHost } from './sites.mjs';

const { values: options } = parseArgs({ options: { work: { type: 'string' }, site: { type: 'string' }, check: { type: 'boolean', default: false } } });
if (!options.check && !options.site) throw new Error('Writing the record needs --site <built reference>. Use --check to compare without it.');
const manifest = await readJson('evidence/reference-manifest.json');
const snapshot = await readJson('evidence/snapshot-portfolio-2026-12-29.json');
const differences = await readJson('expected/legacy-differences.json');
const comparisons = await readJson('expected/comparisons.json');
const legacy = (await Promise.all(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'B', 'N', 'G'].map((name) => readJson(`expected/legacy/${name}.json`)))).flat();
const now = snapshot.inputs[0].capturedAt;
const work = options.work ?? await mkdtemp(join(tmpdir(), 'portfolio-projects-'));
const sites = options.work
  ? { portfolio: join(work, 'portfolio/build'), client: join(work, 'client/demo') }
  : await pack(join(work, 'archive')).then((archive) => Promise.all([buildPortfolio(join(work, 'portfolio'), archive), buildClient(join(work, 'client'), archive)])).then(([portfolio, client]) => ({ portfolio: portfolio.site, client: client.demo.site }));
const servers = { portfolio: await serve(sites.portfolio), client: await serve(sites.client, { base: '/client-demo/', spa: true }), ...(options.site ? { reference: await serve(options.site) } : {}) };
const browser = await chromium().launch();
const wide = { width: 1440, height: 900 };
const narrow = { width: 390, height: 844 };
const hosts = { portfolio: portfolioHost, reference: referenceHost, client: clientHost };

/** The known differences from the live page. Each names what differs and is confined to it. */
const exceptions = {
  'dark-back-button': 'In the dark theme Back to Filters has the outline and blue text it has in the light theme. On the live page its text is the same blue as its background, so it cannot be read.',
  'view-more-line': 'View more stays on one line beside a long date. The live page breaks it in two there, which makes that card 3 pixels taller.',
};
const items = [];
const problems = [];
const check = (id, ok, detail = '') => { items.push({ id, result: ok ? 'pass' : 'fail', ...(detail ? { detail } : {}) }); if (!ok) problems.push(`${id}: ${detail}`); };
const run = (id, action) => action().catch((error) => check(`${id}/stopped`, false, error.message));

// --- The recorded cases of the live page (S26.8, S26.10, S26.13) ----------------------------

const inside = { '.projectShowcase': '.szd-portfolio-category-grid', '.techStack': '.szd-portfolio-tech-stack', '#experience': '#experience' };
async function recordedCase(script) {
  const expected = legacy.find((record) => record.id === script.id);
  const steps = script.steps.map((step) => (step.within ? { ...step, within: inside[step.within] } : step));
  const result = await runCase(browser, { host: portfolioHost, origin: servers.portfolio.origin, script: { ...script, steps }, snapshotId: snapshot.id });
  const { observed, refused, digests, problems: thrown } = result.evidence;
  // What the page read is checked first. A run on other bytes is not scored.
  const read = checkInputs({ caseId: script.id, host: 'portfolio', required: script.steps[0].from === '/cv' ? ['projects.json', 'cvData.json'] : ['projects.json'], observed, refused: refused.filter((url) => !url.startsWith('https://img.shields.io/')), snapshot: digests });
  if (read.length) return check(`recorded/${script.id}`, false, read.join('; '));
  const catalog = JSON.parse((await inputs(snapshot.id, script.catalog))['projects.json'].bytes);
  const kinds = comparisons[`legacy:${script.id}`];
  const wrong = [...compareCase(expectedLegacy(expected, kinds, { catalog, differences }), observedLegacy(result.record, expected, kinds)), ...thrown];
  const named = differences.filter((one) => one.legacyCases.includes(script.id)).map((one) => one.id);
  check(`recorded/${script.id}`, wrong.length === 0, wrong.length ? wrong.slice(0, 6).join('; ') : `${expected.checkpoints.length} checkpoints${named.length ? `; known differences: ${named.join(', ')}` : ''}`);
}

// --- A time zone where the day starts at another moment than in UTC (S26.11) -----------------

async function timeZones() {
  const zones = ['UTC', 'Asia/Tokyo', 'America/New_York'];
  const read = async (name, timeZone, catalog) => {
    const { record } = await runCase(browser, { host: hosts[name], origin: servers[name].origin, script: { id: `zone/${catalog}`, catalog, timeZone, details: true, frozen: true, steps: [{ do: 'load', url: '/projects' }, { do: 'select', control: 'Updated', option: 'All Time' }] }, snapshotId: snapshot.id });
    const [first, all] = record.checkpoints;
    return { recent: `${first.projectIds.length} in ${first.displayed.Updated}`, badges: Object.entries(all.displayed).filter(([key, value]) => key.endsWith(':badge') && value).map(([key]) => key.replace(':badge', '')) };
  };
  for (const name of Object.keys(servers).filter((one) => one !== 'client')) {
    const [ranges, badges] = await Promise.all(['b1', 'b2'].map((catalog) => Promise.all(zones.map((zone) => read(name, zone, catalog)))));
    // The three records of b1 lie at UTC midnight and one millisecond to each side of it. Where none is recent, the page falls back to All Time.
    check(`${name}/time-zone/date-filter`, ranges.map((one) => one.recent).join() === '2 in Most Recent,3 in Most Recent,3 in All Time', zones.map((zone, index) => `${zone}: ${ranges[index].recent}`).join(', '));
    check(`${name}/time-zone/badge`, badges.every((one) => one.badges.length === 1 && one.badges[0] === badges[0].badges[0]), zones.map((zone, index) => `${zone}: ${badges[index].badges}`).join(', '));
  }
}

// --- The live page, screenshot by screenshot and text by text (S26.12) ----------------------

async function open(name, path, { viewport = wide, theme = 'light' } = {}) {
  const served = name === 'client' ? (await clientInput('client-site', '/client-demo/')).served : {};
  const session = await openPage(browser, { origin: servers[name].origin, files: await inputs(snapshot.id), served, now, viewport, colorScheme: theme });
  const { page, context } = session;
  await context.addInitScript(([key, value]) => localStorage.setItem(key, value), [name === 'client' ? 'mira-theme' : 'theme', theme]);
  await page.goto(servers[name].origin + path);
  await page.locator(hosts[name].ready).first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => { document.activeElement?.blur(); });
  return session;
}
const scrollTop = (page, selector, gap) => page.evaluate(([target, space]) => scrollTo({ top: document.querySelector(target).getBoundingClientRect().top + scrollY - space, behavior: 'instant' }), [selector, gap]);
const search = async (page, name, text) => { await page.locator(hosts[name].search).fill(text); await page.evaluate(() => { document.activeElement?.blur(); }); await page.clock.runFor(1000).catch(() => undefined); };
const expandFirst = (page, name) => page.locator(hosts[name].viewMore).first().click();

const folder = 'evidence/screenshots/s26-projects';
if (!options.check) { await rm(join(root, folder), { recursive: true, force: true }); await mkdir(join(root, folder), { recursive: true }); }
const views = {
  default: { path: '/projects' },
  selected: { path: '/projects?filter=category-frontend', act: (page) => scrollTop(page, '.szd-portfolio-filter-bar', 160) },
  // The live page ends 24 pixels down on a desktop. The footers differ, so the fixture gets room below and stops at the same place.
  empty: { path: '/projects?filter=unlisted', act: async (page, { width }) => { await page.evaluate(() => { document.querySelector('footer').style.marginTop = '100vh'; }); await (width === wide.width ? page.evaluate(() => scrollTo({ top: 24, behavior: 'instant' })) : scrollTop(page, '.szd-portfolio-filter-bar', 160)); } },
  expanded: { path: '/projects?filter=category-frontend', act: async (page) => { await expandFirst(page, 'portfolio'); await scrollTop(page, '.szd-portfolio-results-header', 80); } },
};
const sizes = [wide, narrow].flatMap((viewport) => ['light', 'dark'].map((theme) => ({ viewport, theme })));
/** Compares two screenshots down to the end of the page's content: the footer is each site's own. Only the back button may differ, and only in the dark theme. */
async function alike(page, reference, actual, { viewport, theme }) {
  const end = await page.locator(portfolioHost.mount).evaluate((element) => Math.floor(element.getBoundingClientRect().bottom));
  const match = await comparePixels(page, reference, actual, viewport.width, Math.min(end, viewport.height));
  if (match.pixels === 0) return { ok: true, detail: 'no pixel differs' };
  // The button's shadow reaches a little outside its box.
  const area = await page.locator(portfolioHost.backToFilters).evaluate((element) => { const box = element.getBoundingClientRect(); return [box.left - 16, box.top - 16, box.right + 16, box.bottom + 20]; });
  const known = theme === 'dark' && match.box[0] >= area[0] && match.box[1] >= area[1] && match.box[2] <= area[2] && match.box[3] <= area[3];
  return { ok: known, detail: `${match.pixels} pixels differ in ${match.box}${known ? ' (dark-back-button)' : ''}` };
}
async function screenshot(view, { viewport, theme }) {
  const file = `projects-${view}-${viewport.width}x${viewport.height}-${theme}.png`;
  const { page, context } = await open('portfolio', views[view].path, { viewport, theme });
  await views[view].act?.(page, viewport);
  await page.waitForTimeout(500);
  const bytes = await page.screenshot({ caret: 'hide', animations: 'disabled' });
  if (!options.check) await writeFile(join(root, folder, file), bytes);
  const { ok, detail } = await alike(page, await readFile(join(root, 'evidence/screenshots', manifest.id, file)), bytes, { viewport, theme });
  check(`portfolio/screenshot/${file}`, ok, detail);
  await context.close();
  return { file, digest: digest(bytes) };
}

/** Every visible text of the page, in document order: where it is, how large, and how it is drawn. The choices of each drop-down follow. */
const drawn = (page) => page.evaluate(() => {
  const top = document.querySelector('.mh-rule').getBoundingClientRect().bottom;
  const main = document.querySelector('.fixture-content') ?? document.querySelector('main');
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  const texts = [];
  const hidden = (element) => { for (let at = element; at && at !== main; at = at.parentElement) { const style = getComputedStyle(at); if (style.clipPath === 'inset(50%)' || style.display === 'none' || style.fontSize === '0px') return true; } return false; };
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement;
    // The live page splits some labels into several text nodes, so an element that holds only text counts as one.
    const whole = element.children.length === 0;
    if (whole && node !== element.firstChild) continue;
    const words = whole ? element.textContent : node.textContent;
    if (!/[\p{L}\p{N}]/u.test(words) || element.closest('option') || hidden(element)) continue;
    const range = document.createRange();
    range.selectNodeContents(whole ? element : node);
    // The live search box draws its label as a placeholder, which is not a text of the page. Screenshots compare it.
    if (element.closest('.szd-portfolio-search')) continue;
    const box = range.getBoundingClientRect();
    const style = getComputedStyle(element);
    const pulsing = style.animationName !== 'none';
    texts.push({ text: words.trim().replace(/\s+/g, ' '), place: [box.x, box.y - top, box.width, box.height].map((value) => Math.round(value * 10) / 10), look: [style.color, style.fontSize, style.fontWeight, style.fontFamily, pulsing ? `pulses for ${style.animationDuration}` : style.opacity, style.textDecorationLine, style.textTransform, style.letterSpacing].join(' ') });
  }
  return { texts, choices: [...main.querySelectorAll('select')].map((select) => `${select.disabled} ${select.selectedIndex} ${[...select.options].map((option) => `${option.parentElement.label ?? ''}/${option.textContent}`).join('|')}`) };
});
const states = {
  default: { path: '/projects' },
  category: { path: '/projects?filter=category-frontend', act: expandFirst },
  tag: { path: '/projects?filter=tag-docker' },
  search: { path: '/projects', act: (page, name) => search(page, name, 'docker') },
  'unmatched-technology': { path: '/projects?filter=Frontend-Unlisted' },
  empty: { path: '/projects?filter=unlisted' },
};
/** Keeps the live View more on one line, so that only this difference is set aside. Returns how many were broken. */
const oneLine = (page) => page.evaluate(() => { const all = [...document.querySelectorAll('.viewMore')]; const broken = all.filter((button) => { const range = document.createRange(); range.selectNodeContents(button); return range.getClientRects().length > 1; }).length; for (const button of all) button.style.whiteSpace = 'nowrap'; return broken; });
async function wholePage(state, { viewport, theme }) {
  const [live, built] = await Promise.all(['reference', 'portfolio'].map(async (name) => { const { page, context } = await open(name, states[state].path, { viewport, theme }); await states[state].act?.(page, name); const broken = name === 'reference' ? await oneLine(page) : 0; await page.waitForTimeout(400); const seen = await drawn(page); await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); const shot = await page.screenshot({ caret: 'hide', animations: 'disabled' }); if (name === 'reference') await context.close(); return { ...seen, broken, shot, page, context }; }));
  const picture = await alike(built.page, live.shot, built.shot, { viewport, theme });
  await built.context.close();
  const wrong = [];
  for (let index = 0; index < Math.max(live.texts.length, built.texts.length); index += 1) {
    const [one, two] = [live.texts[index], built.texts[index]];
    if (one?.text !== two?.text) { wrong.push(`text ${index + 1} is "${two?.text}", live "${one?.text}"`); break; }
    const far = one.place.some((value, at) => Math.abs(value - two.place[at]) > 1);
    if (!far && one.look === two.look) continue;
    wrong.push(`"${one.text.slice(0, 40)}" is at ${two.place} ${two.look}, live ${one.place} ${one.look}`);
  }
  // During a search the live page says 0 of every category and technology, which the owner chose not to copy.
  const comparable = (choices) => choices.map((text, index) => (state === 'search' && [1, 2].includes(index) ? text.replace(/\(\d+ of /g, '(n of ') : text));
  comparable(live.choices).forEach((text, index) => { if (text !== comparable(built.choices)[index]) wrong.push(`drop-down ${index + 1} is ${comparable(built.choices)[index]?.slice(0, 300)}, live ${text.slice(0, 300)}`); });
  if (!picture.ok) wrong.push(picture.detail);
  if (live.texts.length < 5) wrong.push('the live page shows nothing');
  check(`portfolio/whole-page/${state}-${viewport.width}-${theme}`, wrong.length === 0, wrong.length ? wrong.slice(0, 8).join('; ') : `${live.texts.length} texts and ${live.choices.length} drop-downs match, ${picture.detail}${live.broken ? `; ${live.broken} times (view-more-line)` : ''}`);
}

// --- What each part does, in both sites (S26.1 to S26.7) -------------------------------------

const facts = (page, host) => page.evaluate((names) => {
  const all = (selector, from = document) => [...from.querySelectorAll(selector)];
  const text = (element) => element?.textContent.replace(/\s+/g, ' ').trim();
  const hidden = (element) => getComputedStyle(element).clipPath === 'inset(50%)';
  const summary = document.querySelector('.szd-portfolio-active-filters');
  return {
    parts: Object.fromEntries(['.szd-portfolio-project-header', '.szd-portfolio-project-stats', '.szd-portfolio-search', '.szd-portfolio-filter-bar', '.szd-portfolio-results-header', names.card].map((name) => [name.split(' ').at(-1), all(name).length])),
    statistics: all(names.statistic).map((item) => [text(item.querySelector(names.statisticLabel)), text(item.querySelector(names.statisticValue))].join(' ')),
    controls: Object.fromEntries(all(names.controlLabel).map((label) => [text(label.querySelector('span')), { disabled: label.querySelector('select').disabled, selected: label.querySelector('select').selectedOptions[0].textContent, groups: Object.fromEntries(all('optgroup', label).map((group) => [group.label, all('option', group).map(text)])), options: all('option', label).map(text) }])),
    cards: all(names.card).map((card) => ({ title: text(card.querySelector(names.cardTitle)), tags: all(names.cardTag, card).map(text), disabled: all(names.cardTag, card).filter((tag) => tag.disabled).length, more: text(card.querySelector('.szd-portfolio-more-tags')), open: card.querySelector(names.viewMore)?.getAttribute('aria-expanded'), label: card.querySelector(names.viewMore)?.getAttribute('aria-label') })),
    clearAll: all(names.clearAll).length,
    summary: summary && { shown: !hidden(summary), values: all('li', summary).map(text) },
    results: text(document.querySelector(names.resultsText)),
    focus: document.activeElement === document.querySelector(names.search),
  };
}, host);
const disabledIn = (seen) => Object.entries(seen.controls).filter(([, control]) => control.disabled).map(([name]) => name).join();

async function portfolioParts() {
  const catalog = JSON.parse((await inputs(snapshot.id))['projects.json'].bytes);
  const projects = catalog.flatMap((category) => category.subCategories.flatMap((sub) => sub.projects));
  const { page, context, problems: thrown } = await open('portfolio', '/projects');
  const first = await facts(page, portfolioHost);
  check('portfolio/parts', Object.values(first.parts).every((count) => count > 0) && first.parts['.szd-portfolio-project'] === 48, JSON.stringify(first.parts));
  check('portfolio/statistics/shown', first.statistics.length === 4, first.statistics.join(', '));
  check('portfolio/clear-all/absent', first.clearAll === 0);
  const sizesOf = new Map();
  for (const tag of projects.flatMap((project) => [...new Set(project.tags ?? [])])) sizesOf.set(tag, (sizesOf.get(tag) ?? 0) + 1);
  const wanted = { Popular: [], Common: [], 'Less common': [] };
  for (const [tag, count] of sizesOf) wanted[count >= 3 ? 'Popular' : count === 2 ? 'Common' : 'Less common'].push(`${tag} (${count})`);
  const groups = first.controls.Tags.groups;
  check('portfolio/tags/groups', Object.keys(groups).join() === Object.keys(wanted).join() && Object.keys(wanted).every((name) => [...wanted[name]].sort().join('|') === [...groups[name]].sort().join('|')), Object.entries(groups).map(([name, tags]) => `${name}: ${tags.length}`).join(', '));
  check('portfolio/cards/closed', first.cards.every((card) => { const { tags } = projects.find((project) => project.title.trim() === card.title); return card.tags.length === Math.min(3, tags.length) && card.more === (tags.length > 3 ? `+${tags.length - 3}` : undefined) && card.open === 'false'; }), `${first.cards.length} cards`);

  // One card is opened, then filters move it down, take it away and bring it back.
  const { title } = first.cards.find((card, index) => card.tags.includes('TypeScript') && first.cards.slice(0, index).filter((one) => !projects.find((item) => item.title.trim() === one.title).tags.includes('TypeScript')).length > 1);
  const project = projects.find((one) => one.title.trim() === title);
  const card = async () => (await facts(page, portfolioHost)).cards.map((one, index) => ({ ...one, index })).find((one) => one.title === title);
  const button = page.locator(portfolioHost.card).filter({ hasText: title }).first().locator(portfolioHost.viewMore);
  await button.click();
  const opened = await card();
  check('portfolio/cards/open', opened.open === 'true' && opened.tags.length === project.tags.length && opened.more === undefined && opened.label.includes(title), `${title}: ${opened.tags.length} tags, "${opened.label}"`);
  const choose = async (control, value) => { await page.locator(portfolioHost.controls[control]).selectOption({ label: (await facts(page, portfolioHost)).controls[control].options.find((option) => option.startsWith(`${value} (`)) }); await page.waitForTimeout(300); };
  await choose('Tags', 'TypeScript');
  const moved = await card();
  await choose('Tags', 'Docker');
  const gone = await card();
  await choose('Tags', 'All');
  const back = await card();
  check('portfolio/cards/stay-open', moved?.open === 'true' && moved.index !== opened.index && back?.open === 'true', `place ${opened.index + 1}, then ${moved?.index + 1}, then ${gone ? gone.index + 1 : 'filtered out'}, then ${back?.index + 1}`);

  const unsearched = await facts(page, portfolioHost);
  for (const text of ['docker', 'react', 'Subzero', 'nothing here']) {
    await page.locator(portfolioHost.search).fill(text);
    const seen = await facts(page, portfolioHost);
    const wantedCounts = foundCounts(catalog, text);
    const shown = Object.fromEntries(['Categories', 'Technologies'].flatMap((name) => seen.controls[name].options.map((option) => { const [, label, found] = /^(.*) \((?:(\d+) of )?\d+\)$/.exec(option); return [`${name}:${label}`, Number(found)]; })));
    const wrong = [...new Set([...Object.keys(wantedCounts), ...Object.keys(shown)])].filter((key) => shown[key] !== wantedCounts[key]);
    check(`portfolio/search/${text}/found-counts`, wrong.length === 0, wrong.length ? wrong.map((key) => `${key} ${shown[key]}, expected ${wantedCounts[key]}`).join('; ') : `${Object.keys(shown).length} counts`);
    check(`portfolio/search/${text}/disabled`, disabledIn(seen) === 'Updated,Categories,Technologies' && seen.cards.every((one) => one.disabled === one.tags.length), `${disabledIn(seen)}; every card tag`);
    check(`portfolio/search/${text}/statistics`, seen.statistics.join() === first.statistics.join(), seen.statistics.join(', '));
  }
  await page.locator(portfolioHost.clearSearch).click();
  const cleared = await facts(page, portfolioHost);
  check('portfolio/search/cleared', cleared.focus && disabledIn(cleared) === '' && cleared.results === unsearched.results, `${cleared.results}; the search box ${cleared.focus ? 'has' : 'lost'} the focus`);

  await page.goto(`${servers.portfolio.origin}/projects?tags=Docker&tags=React`);
  await page.locator(portfolioHost.ready).waitFor();
  const several = await facts(page, portfolioHost);
  check('portfolio/several-values', several.controls.Tags.selected === 'Multiple' && several.summary?.shown && several.summary.values.join() === 'Docker,React', `${several.controls.Tags.selected}: ${several.summary?.values}`);
  check('portfolio/search/focused-on-arrival', several.focus);
  check('portfolio/errors', thrown.length === 0, thrown.join('; '));
  await context.close();
}

async function clientParts() {
  const { page, context, problems: thrown } = await open('client', '/client-demo/work');
  const first = await facts(page, clientHost);
  check('client/parts', Object.values(first.parts).every((count) => count > 0), JSON.stringify(first.parts));
  check('client/statistics/without-a-clock', first.statistics.length === 1 && first.statistics[0].endsWith(' 3'), first.statistics.join(', '));
  check('client/cards/every-tag', first.cards.every((card) => card.open === undefined && card.more === undefined), `${first.cards.length} cards`);
  await page.locator(clientHost.search).fill('journal');
  const seen = await facts(page, clientHost);
  check('client/search/nothing-disabled', disabledIn(seen) === '' && seen.cards.length === 1 && seen.cards.every((card) => card.disabled === 0), seen.results);
  check('client/search/statistics', seen.statistics.join() === first.statistics.join(), seen.statistics.join(', '));
  await page.goto(`${servers.client.origin}/client-demo/work?categoryIds=studio&tags=branding&tags=editorial`);
  await page.locator(clientHost.ready).waitFor();
  const several = await facts(page, clientHost);
  check('client/several-values', several.controls.Tags.selected === 'Multiple' && several.summary?.values.length === 3, `${several.controls.Tags.selected}: ${several.summary?.values}`);
  await page.locator(clientHost.clearAll).click();
  const cleared = await facts(page, clientHost);
  check('client/clear-all', first.clearAll === 1 && cleared.cards.length === 3 && cleared.summary === null, cleared.results);
  check('client/errors', thrown.length === 0, thrown.join('; '));
  await context.close();
}

async function fits(name, width) {
  const { page, context } = await open(name, name === 'client' ? '/client-demo/work' : '/projects', { viewport: { width, height: 844 } });
  if (name === 'portfolio') await expandFirst(page, name);
  const wrong = await page.evaluate(() => {
    const parts = [...document.querySelectorAll('.szd-portfolio-projects-view :is(h3, p, li, a, button, input, select)')].filter((element) => element.getClientRects().length && !element.closest('.szd-portfolio-active-filters'));
    const cut = parts.filter((element) => { const box = element.getBoundingClientRect(); return box.right > innerWidth + 0.5 || box.left < 0; }).map((element) => `cut: ${element.textContent.slice(0, 30)}`);
    const over = [...document.querySelectorAll('.szd-portfolio-project')].flatMap((card) => { const boxes = [...card.querySelectorAll('h3, button, a, p')].map((element) => { const range = document.createRange(); range.selectNodeContents(element); return [element, element.tagName === 'H3' ? range.getBoundingClientRect() : element.getBoundingClientRect()]; }); return boxes.flatMap(([one, a], index) => boxes.slice(index + 1).filter(([two, b]) => !one.contains(two) && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1).map(([two]) => `overlap: ${one.textContent.slice(0, 20)} and ${two.textContent.slice(0, 20)}`)); });
    return [...(document.documentElement.scrollWidth > innerWidth ? [`the page is ${document.documentElement.scrollWidth} wide`] : []), ...cut, ...over];
  });
  check(`${name}/fits/${width}`, wrong.length === 0, wrong.slice(0, 5).join('; '));
  await context.close();
}

let shots;
await Promise.all([
  fromPool(legacyCases, 6, (script) => run(`recorded/${script.id}`, () => recordedCase(script))),
  run('time-zone', timeZones), run('portfolio', portfolioParts), run('client', clientParts),
]);
const looks = sizes.flatMap((size) => Object.keys(views).map((view) => () => screenshot(view, size)));
const pages = options.site ? sizes.flatMap((size) => Object.keys(states).map((state) => () => run(`portfolio/whole-page/${state}`, () => wholePage(state, size)))) : [];
const widths = ['portfolio', 'client'].flatMap((name) => [320, 390, 768, 769, 1440].map((width) => () => run(`${name}/fits/${width}`, () => fits(name, width))));
shots = (await fromPool([...looks, ...pages, ...widths], 5, (job) => job())).filter(Boolean);
await browser.close();
await Promise.all(Object.values(servers).map((server) => server.close()));
if (!options.work) await rm(work, { recursive: true, force: true });
items.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
if (!options.check) await writeFile(join(root, 'evidence/projects-record.json'), `${JSON.stringify({ version: 1, referenceId: manifest.id, snapshotId: snapshot.id, exceptions, items, screenshots: shots }, null, 1)}\n`);
console.log(problems.length ? `${problems.join('\n')}\n${problems.length} of ${items.length} failed.` : `Projects checks pass: ${items.length} items.`);
process.exitCode = problems.length ? 1 : 0;
