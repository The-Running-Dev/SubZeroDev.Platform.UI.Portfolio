// Runs one scripted Projects case in a real browser and returns ExpectedCaseV1 checkpoints.
import { START, flatten, inRange, inputs, openPage, projectId } from './lib.mjs';

const SETTLE = 1000;
const tick = (page) => page.waitForTimeout(25);

// Runs in the page. Reads only what a visitor can see, plus the recorder.
function read(host) {
  const one = (selector, from = document) => from.querySelector(selector);
  const all = (selector, from = document) => [...from.querySelectorAll(selector)];
  const text = (element) => element?.textContent.replace(/\s+/g, ' ').trim();
  const visible = (element) => Boolean(element) && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden';
  const inViewport = (element) => { const r = element.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  const controls = {};
  for (const label of all(host.controlLabel)) {
    const select = one('select', label);
    controls[text(one('span', label))] = { selected: select.selectedOptions[0]?.textContent, options: [...select.options].map((option) => option.textContent), disabled: select.disabled };
  }
  const mount = one(host.mount);
  if (mount) mount.__mount ??= Math.random().toString(36).slice(2);
  const recorder = window.__recorder;
  const active = document.activeElement;
  return {
    controls,
    search: one(host.search)?.value ?? '',
    searchDisabled: one(host.search)?.disabled ?? false,
    portWrites: (window.__portWrites ?? []).length,
    ...(host.activeFilters ? { activeFilters: all(host.activeFilters).map(text) } : {}),
    cards: all(host.card).map((card) => ({
      ...(host.itemId ? { id: card.getAttribute(host.itemId) } : {}),
      title: text(one(host.cardTitle, card)), age: text(one(host.cardAge, card)), badge: text(one(host.cardBadge, card)),
      open: one(host.viewMore, card)?.getAttribute('aria-expanded') === 'true',
      tags: all(host.cardTag, card).map((tag) => ({ label: text(tag), disabled: tag.disabled, active: tag.classList.contains(host.activeClass) || tag.getAttribute('aria-pressed') === 'true' })),
    })),
    statistics: all(host.statistic).map((item) => [text(one(host.statisticLabel, item)), text(one(host.statisticValue, item))]),
    resultsText: text(one(host.resultsText)) ?? '',
    gridVisible: Boolean(one(host.grid)),
    heading: text(one(host.heading)), summary: text(one(host.summary)),
    back: visible(one(host.backToFilters)),
    url: location.pathname + location.search + location.hash,
    historyLength: history.length,
    document: recorder.token, mount: mount?.__mount,
    writes: recorder.writes, pending: recorder.timers.filter((timer) => timer.open).map((timer) => timer.due),
    scrollY: Math.round(scrollY),
    inView: { filters: one(host.filters) ? inViewport(one(host.filters)) : false, results: one(host.results) ? inViewport(one(host.results)) : false },
    focus: active === document.body || !active ? 'body' : active.getAttribute('aria-label') ?? (active.closest('label') ? text(one('span', active.closest('label'))) : active.getAttribute('placeholder') ?? (active.tagName === 'BUTTON' ? text(active) : active.tagName.toLowerCase())),
  };
}

const parse = (label) => {
  const match = /^(.*) \((?:(\d+) of )?(\d+)\)$/.exec(label ?? '');
  return match ? { name: match[1], found: match[2] === undefined ? undefined : Number(match[2]), count: Number(match[3]) } : { name: label ?? '' };
};

function checkpoint(action, state, { catalog, now, startedAt, writes, tokens, script }) {
  const choiceCounts = {};
  const choiceFoundCounts = {};
  const displayed = {};
  const disabledControls = [];
  for (const [control, value] of Object.entries(state.controls)) {
    for (const option of value.options) {
      const { name, found, count } = parse(option);
      if (count !== undefined) choiceCounts[`${control}:${name}`] = count;
      if (found !== undefined) choiceFoundCounts[`${control}:${name}`] = found;
    }
    displayed[control] = parse(value.selected).name;
    if (value.disabled) disabledControls.push(control);
  }
  displayed.Search = state.search;
  const idOf = (card) => card.id ?? projectId(card.title);
  const tags = state.cards.flatMap((card) => card.tags.map((tag) => ({ ...tag, card: idOf(card) })));
  if (tags.some((tag) => tag.disabled)) disabledControls.push('Card tags');
  displayed['Active card tags'] = tags.filter((tag) => tag.active && !tag.disabled).map((tag) => `${tag.card}:${tag.label}`).join(', ');
  if (state.activeFilters) displayed['Active filters'] = state.activeFilters.join(', ');
  if (script.details) {
    for (const card of state.cards) {
      displayed[`${idOf(card)}:age`] = card.age ?? '';
      displayed[`${idOf(card)}:badge`] = card.badge ?? '';
    }
    for (const [label, value] of state.statistics) displayed[`Statistic:${label}`] = value;
  }
  // Effective state is inferred from the visible result set, never from the page's own state.
  const ids = state.cards.map(idOf);
  const shown = catalog.filter((project) => ids.includes(project.id));
  const range = displayed.Updated;
  const facets = ['Categories', 'Technologies', 'Tags'].filter((control) => displayed[control] !== undefined && displayed[control] !== 'All').map((control) => `${control}=${displayed[control]}`);
  // A site without the Updated control has no date range to be outside of.
  const outside = range !== undefined && shown.some((project) => !inRange(range, project.modified, now));
  const pool = catalog.filter((project) => range === undefined || outside || inRange(range, project.modified, now));
  const tagged = pool.filter((project) => project.tags.length > 0);
  const selection = state.search ? 'search' : facets.length ? facets.join(' & ') : ids.length === 0 ? 'unmatched' : ids.length === pool.length ? 'all' : ids.length === tagged.length && shown.every((project) => project.tags.length > 0) ? 'any tagged' : 'other';
  const name = (kind, token) => { if (token === undefined) return undefined; const list = tokens[kind]; if (!list.includes(token)) list.push(token); return `${kind}-${list.indexOf(token) + 1}`; };
  return {
    action,
    projectIds: ids,
    visibleCount: ids.length,
    totalCount: catalog.length,
    choiceCounts,
    ...(Object.keys(choiceFoundCounts).length ? { choiceFoundCounts } : {}),
    displayed,
    effective: { ...(range === undefined ? {} : { Updated: outside ? 'All Time' : range }), Selection: selection },
    disabledControls,
    emptyState: ids.length === 0,
    resultsText: state.resultsText,
    gridVisible: state.gridVisible,
    pageHeading: state.heading,
    categorySummary: state.summary,
    backToFiltersVisible: state.back,
    historyLength: state.historyLength,
    documentToken: name('document', state.document),
    integrationMountToken: name('mount', state.mount),
    ...(state.pending.length ? { pendingWriteAtMs: Math.max(...state.pending) - startedAt } : {}),
    ...(script.scroll ? { scroll: { target: script.scroll, offsetPx: state.scrollY, targetInViewport: state.inView[script.scroll] } } : {}),
    ...(script.scroll || script.focus ? { focusedElement: state.focus } : {}),
    url: state.url,
    writes: writes.map(({ method, atMs }) => ({ method, atMs: atMs - startedAt })),
  };
}

/**
 * `portWrites` counts, per checkpoint, the writes this document asked its location port for and the ones the browser history saw.
 * `client` holds what a site without the public data reads instead: its catalog, its identity and its served files.
 */
export async function runCase(browser, { host, origin, script, snapshotId, client, contract = 'legacy' }) {
  const now = script.now ?? START.now;
  const files = client ? {} : await inputs(snapshotId, script.catalog);
  const session = await openPage(browser, { origin, files, now, frozen: script.frozen ?? false, served: client?.served, timeZone: script.timeZone });
  const { page } = session;
  const catalog = client?.catalog ?? flatten(files['projects.json'].bytes);
  const portWrites = [];
  const tokens = { document: [], mount: [] };
  const checkpoints = [];
  const setup = [];
  const clock = () => page.evaluate(() => Date.now());
  const ready = () => page.locator(host.ready).first().waitFor({ state: 'attached', timeout: 10000 });
  const settle = async (ms) => { await tick(page); if (script.frozen) await page.waitForTimeout(300); else if (ms > 0) await page.clock.runFor(ms); await tick(page); };
  let consumed = 0;
  let documentToken;
  let startedAt;
  let destination;
  let linkEvidence;
  const newWrites = async () => {
    const recorder = await page.evaluate(() => ({ token: window.__recorder.token, writes: window.__recorder.writes }));
    if (recorder.token !== documentToken) { documentToken = recorder.token; consumed = 0; }
    const fresh = recorder.writes.slice(consumed);
    consumed = recorder.writes.length;
    setup.push(...fresh.filter((write) => write.setup));
    return fresh.filter((write) => !write.setup);
  };
  const select = (control) => page.locator(host.controls[control]);
  const card = (id) => page.locator(host.card).filter({ has: page.locator(host.cardTitle, { hasText: new RegExp(`^\\s*${catalog.find((project) => project.id === id).title}\\s*$`) }) });
  const act = {
    load: ({ url }) => page.goto(origin + url).then(ready),
    reload: () => page.reload().then(ready),
    // A real visit through a link on another page. The page's own address is loaded first and is not scored.
    follow: async ({ from, name, within }) => {
      await page.goto(origin + from);
      const link = page.locator(within).getByRole('link', { name }).first();
      await link.waitFor();
      destination = await link.getAttribute('href');
      linkEvidence = await link.evaluate((element) => ({ router: element.dataset.fixtureLink === 'router', assets: document.styleSheets.length > 0 && document.scripts.length > 0 }));
      await link.click();
      await ready();
    },
    // Opens the address the last followed link really had.
    'load-destination': () => page.goto(origin + destination).then(ready),
    back: () => page.evaluate(() => history.back()),
    forward: () => page.evaluate(() => history.forward()),
    // Setup only: puts a second address in the same document, as an earlier visit would have.
    visit: ({ url }) => page.evaluate((to) => { window.__recorder.setup = true; history.pushState(null, '', to); window.__recorder.setup = false; dispatchEvent(new PopStateEvent('popstate', { state: null })); }, url),
    select: async ({ control, option }) => {
      const value = await select(control).evaluate((element, wanted) => [...element.options].find((item) => item.textContent.replace(/ \([^)]*\)$/, '') === wanted)?.value, option);
      if (value === undefined) throw new Error(`${script.id}: ${control} has no option ${option}`);
      await select(control).focus({ preventScroll: true });
      await select(control).evaluate((element, next) => { element.value = next; element.dispatchEvent(new Event('input', { bubbles: true })); element.dispatchEvent(new Event('change', { bubbles: true })); }, value);
    },
    // Real keys that land on the option already selected, so the browser itself decides whether anything changed.
    reselect: async ({ control }) => {
      const current = await select(control).evaluate((element) => { element.focus({ preventScroll: true }); return { index: element.selectedIndex, label: element.selectedOptions[0].textContent }; });
      await page.keyboard.press(current.index === 0 ? 'Home' : current.label[0]);
    },
    search: ({ text }) => page.locator(host.search).fill(text),
    'clear-all': () => page.locator(host.clearAll).click(),
    'clear-search': () => page.locator(host.clearSearch).click(),
    'card-tag': async ({ project, tag, force }) => {
      const button = card(project).locator(host.cardTag, { hasText: new RegExp(`^\\s*${tag}\\s*$`) });
      if (force) await button.evaluate((element) => element.click()); else await button.click();
    },
    'back-to-filters': async ({ by }) => { const button = page.locator(host.backToFilters); if (by === 'keyboard') { await button.evaluate((element) => element.focus({ preventScroll: true })); await page.keyboard.press('Enter'); } else await button.click(); },
    wait: () => undefined,
    // Setup only: gives the page room to scroll, then puts the target just outside the viewport on the
    // side away from the source. Distances between page elements stay as the site lays them out.
    arrange: async ({ source, target }) => {
      const box = (selector) => page.locator(selector).evaluate((element) => { const { top, bottom } = element.getBoundingClientRect(); return { top: top + scrollY, bottom: bottom + scrollY }; });
      await page.evaluate(() => { document.body.style.paddingBlock = '1500px'; });
      const [from, to] = [await box(host[source] ?? host.controls[source]), await box(host[target])];
      await page.evaluate(([y, below]) => scrollTo({ top: below ? y - innerHeight - 1 : y + 1, behavior: 'instant' }), to.top > from.top ? [Math.floor(to.top), true] : [Math.ceil(to.bottom), false]);
      const visible = async ({ top, bottom }) => page.evaluate(([t, b]) => b > scrollY && t < scrollY + innerHeight, [top, bottom]);
      if (!await visible(from)) throw new Error(`${source} is not on screen`);
      if (await visible(to)) throw new Error(`${target} is already on screen`);
    },
  };
  let failure;
  try {
    for (const step of script.steps) {
      // A wait belongs to the action before it, so its writes keep that action's start.
      if (step.do !== 'wait') startedAt = await clock();
      await act[step.do](step);
      if (['load', 'load-destination', 'reload', 'back', 'forward'].includes(step.do)) await tick(page);
      await settle(step.settle ?? SETTLE);
      if (script.scroll && step.do !== 'load') await waitForScroll(page);
      const writes = await newWrites();
      if (step.setup) continue;
      const state = await page.evaluate(read, host);
      portWrites.push({ port: state.portWrites, browser: state.writes.filter((write) => !write.setup).length });
      checkpoints.push(checkpoint(step.as ?? describe(step), state, { catalog, now, startedAt, writes, tokens, script: { ...script, scroll: step.scroll ?? script.scroll } }));
    }
    await session.settle();
  } catch (error) { failure = error; }
  const evidence = { digests: Object.fromEntries(Object.entries(files).map(([name, file]) => [name, file.digest])), observed: session.observed, refused: session.refused, problems: session.problems };
  await session.context.close();
  if (failure) throw new Error(`${script.id}: ${failure.message}`, { cause: failure });
  return {
    record: {
      id: script.id, contract, snapshotId: client?.id ?? (script.catalog ? `catalog:${script.catalog}` : snapshotId),
      start: { url: script.steps[0].url ?? script.steps[0].from, now, timeZone: script.timeZone ?? START.timeZone, locale: START.locale, viewport: START.viewport, session: START.session },
      checkpoints,
    },
    setup: setup.map(({ method, to }) => ({ method, to })),
    evidence,
    portWrites,
    ...(destination === undefined ? {} : { link: { href: destination, ...linkEvidence } }),
  };
}

async function waitForScroll(page) {
  let previous = -1;
  for (let still = 0, tries = 0; still < 4 && tries < 80; tries++) {
    const current = await page.evaluate(() => scrollY);
    still = current === previous ? still + 1 : 0;
    previous = current;
    await page.waitForTimeout(40);
  }
}

const describe = ({ do: name, url, control, option, text, project, tag, by, settle }) => {
  const after = settle === undefined ? '' : `, ${settle} ms later`;
  if (name === 'load') return `Load ${url}`;
  if (name === 'load-destination') return 'Load the destination of that link directly';
  if (name === 'select') return `Choose ${option} in ${control}${after}`;
  if (name === 'reselect') return `Choose the current option in ${control} again`;
  if (name === 'search') return `Search ${text}${after}`;
  if (name === 'card-tag') return `Press the ${tag} tag on ${project}${after}`;
  if (name === 'back-to-filters') return `Use Back to Filters by ${by}`;
  if (name === 'wait') return `Wait ${settle} ms`;
  return `${name[0].toUpperCase()}${name.slice(1).replace('-', ' ')}${after}`;
};
