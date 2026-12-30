// Writes the independent expectations for U1-U16, D1-D5, C1-C14, H1-H8 and the canonical halves of G1-G4.
// Every result is stated by hand from design/20-contract.md. No package code and no captured page is read.
// canonical/scripts.json holds the steps, so the package fixture is driven by the script each result belongs to.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { flatten, inRange, START } from '../harness/lib.mjs';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url));
const NONE = 'No Projects Found';

// What each control offers comes from the catalog alone; it never depends on the current filter.
async function portfolioChoices(name) {
  const bytes = await read(`baseline/catalogs/${name}.json`);
  const projects = flatten(bytes);
  const counts = {};
  for (const range of ['Most Recent', 'Last Month', 'Last 3 Months', 'Last 6 Months', 'Last Year', 'Older than 1 Year', 'All Time']) {
    // An undated project is listed under "Older than 1 Year" but not counted there, as B5 records.
    const count = projects.filter((project) => inRange(range, project.modified, START.now) && (range === 'All Time' || project.modified)).length;
    if (count || range === 'All Time') counts[`Updated:${range}`] = count;
  }
  const catalog = JSON.parse(bytes);
  counts['Categories:All'] = counts['Technologies:All'] = projects.length;
  for (const category of catalog) counts[`Categories:${category.category}`] = category.subCategories.flatMap((sub) => sub.projects).length;
  for (const category of catalog) for (const sub of category.subCategories) counts[`Technologies:${sub.name}`] = sub.projects.length;
  counts['Tags:All'] = projects.filter((project) => project.tags.length).length;
  for (const tag of new Set(projects.flatMap((project) => project.tags))) counts[`Tags:${tag}`] = projects.filter((project) => project.tags.includes(tag)).length;
  return { counts, total: projects.length };
}
const clientChoices = { counts: { 'Categories:All': 3, 'Categories:Studio': 2, 'Categories:Publishing': 1, 'Tags:All': 3, 'Tags:branding': 2, 'Tags:editorial': 2 }, total: 3 };
const renamedChoices = { counts: { 'Categories:All': 3, 'Categories:Studio': 2, 'Categories:Publishing': 1, 'Tags:All': 3, 'Tags:identity': 2, 'Tags:editorial': 2 }, total: 3 };

const label = (count, search) => `${search ? `"${search}" ` : ''}Project${count === 1 ? '' : 's'}: ${count}`;
const replace = (atMs) => [{ method: 'replace', atMs }];
const push = [{ method: 'push', atMs: 0 }];

/** One step and what the visitor must see after it. Anything not stated keeps its default. */
const at = (step, ids, expect = {}) => ({ step, ids, ...expect });
const load = (url) => ({ do: 'load', url });
const reload = { do: 'reload' };
const pick = (control, option, settle) => ({ do: 'select', control, option, ...(settle === undefined ? {} : { settle }) });
const search = (text, settle) => ({ do: 'search', text, ...(settle === undefined ? {} : { settle }) });
const wait = (settle, as) => ({ do: 'wait', settle, ...(as ? { as } : {}) });
const visit = (url) => ({ do: 'visit', url, as: `Setup: visit ${url} in the same document` });

const P = (query = '') => `/projects${query ? `?${query}` : ''}`;
const recent = { Updated: 'Most Recent' };
const all = { Updated: 'All Time' };
const four = ['canvas', 'charts', 'plain', 'portal'];
const missingCategory = { resultsText: NONE, gridVisible: false, active: [] };
const missingChild = { resultsText: 'Projects: 0', gridVisible: true, active: [] };
const loaded = (query, ids, expect) => [at(load(P(query)), ids, { url: P(query), ...expect }), at(reload, ids, { url: P(query), ...expect })];

const portfolio = {
  'U1/child': ['four', loaded('filter=Frontend-React', ['canvas'], { on: { ...all, Technologies: 'React' }, active: ['React'] })],
  'U1/category': ['four', loaded('filter=category-frontend', ['canvas', 'charts'], { on: { ...all, Categories: 'Frontend' }, active: ['Frontend'] })],
  U2: ['four', [
    at(load(P()), four, { on: { ...recent, Tags: 'All' }, active: [] }),
    at(load(P('filter=all-tags')), ['canvas', 'charts', 'portal'], { url: P('filter=all-tags'), on: { ...all, Tags: 'All' } }),
    at(pick('Updated', 'Most Recent'), ['canvas', 'charts', 'portal'], { url: P('tagged=true&updated=most-recent'), on: { ...recent, Tags: 'All' }, writes: replace(0) }),
    at(reload, ['canvas', 'charts', 'portal'], { url: P('tagged=true&updated=most-recent'), on: { ...recent, Tags: 'All' } })]],
  ...Object.fromEntries([['category', 'filter=unlisted'], ['parent', 'filter=Unlisted-React']].map(([name, query]) => [`U3/${name}`, ['four', [
    at(load(P(query)), [], { url: P(query), on: all, ...missingCategory }),
    at(pick('Updated', 'Most Recent'), [], { url: P('categoryIds=__portfolio_missing_category__&updated=most-recent'), on: recent, writes: replace(0), ...missingCategory }),
    at(load(P('categoryIds=__portfolio_missing_category__&updated=most-recent')), [], { url: P('categoryIds=__portfolio_missing_category__&updated=most-recent'), on: recent, ...missingCategory }),
    at(reload, [], { url: P('categoryIds=__portfolio_missing_category__&updated=most-recent'), on: recent, ...missingCategory })]]])),
  U4: ['four', loaded('filter=tag-ui&tags=data', ['charts', 'portal'], { on: { ...all, Tags: 'data' }, active: ['data'] })],
  U5: ['four', loaded('filter=tag-ui&categoryIds=frontend', ['canvas'], { on: { ...all, Categories: 'Frontend', Tags: 'ui' }, active: ['Frontend', 'ui'] })],
  U6: ['four', loaded('filter=Frontend-React&categoryIds=backend', ['plain', 'portal'], { on: { ...all, Categories: 'Backend', Technologies: 'All' }, active: ['Backend'] })],
  U7: ['four', loaded('filter=category-frontend&subcategoryIds=frontend%2Fvue', ['charts'], { on: { ...all, Categories: 'All', Technologies: 'Vue' }, active: ['Vue'] })],
  'U8/empty-tags': ['four', loaded('filter=tag-ui&tags=', four, { on: { ...recent, Tags: 'All' }, active: [] })],
  'U8/tagged-false': ['four', loaded('filter=tag-ui&tagged=false', four, { on: { ...recent, Tags: 'All' }, active: [] })],
  U9: ['four', loaded('filter=all-tags&tagged=true&tags=ui', ['canvas', 'portal'], { on: { ...all, Tags: 'ui' }, active: ['ui'] })],
  U10: ['four', loaded('filter=category-frontend&categoryIds=missing', four, { on: { ...recent, Categories: 'All' }, active: [] })],
  U11: ['four', loaded('categoryIds=frontend&subcategoryIds=frontend%2Freact&tags=ui', ['canvas'], { on: { ...all, Categories: 'Frontend', Technologies: 'React', Tags: 'ui' }, active: ['Frontend', 'React', 'ui'] })],
  U12: ['four', [
    at(load(P('tags=ui&tags=data')), ['canvas', 'charts', 'portal'], { url: P('tags=ui&tags=data'), on: { ...all, Tags: 'Multiple' }, active: ['ui', 'data'] }),
    at(pick('Tags', 'data'), ['charts', 'portal'], { url: P('tags=data'), on: { ...all, Tags: 'data' }, active: ['data'], writes: replace(200) }),
    at(reload, ['charts', 'portal'], { url: P('tags=data'), on: { ...all, Tags: 'data' }, active: ['data'] })]],
  U13: ['four', [
    at(load(P('categoryIds=frontend&tags=ui')), ['canvas'], { url: P('categoryIds=frontend&tags=ui'), on: { ...all, Categories: 'Frontend', Tags: 'ui' }, active: ['Frontend', 'ui'] }),
    at(pick('Tags', 'data'), ['charts', 'portal'], { url: P('tags=data'), on: { ...all, Categories: 'All', Tags: 'data' }, active: ['data'], writes: replace(200) }),
    at(reload, ['charts', 'portal'], { url: P('tags=data'), on: { ...all, Categories: 'All', Tags: 'data' }, active: ['data'] })]],
  'U14/new-tag': ['four-new-tag', loaded('filter=tag-long-form-essay', ['field-notes'], { on: { ...all, Tags: 'Long Form Essay' }, active: ['Long Form Essay'] })],
  'U14/tag-removed': ['four-new-tag-removed', loaded('filter=tag-long-form-essay', [], { on: all, resultsText: NONE, gridVisible: false })],
  U15: ['four', [
    at(load(P('filter=Frontend-Unlisted')), [], { url: P('filter=Frontend-Unlisted'), on: all, ...missingChild }),
    at(pick('Updated', 'Most Recent'), [], { url: P('subcategoryIds=__portfolio_missing_subcategory__&updated=most-recent'), on: recent, writes: replace(0), ...missingChild }),
    at(load(P('subcategoryIds=__portfolio_missing_subcategory__&updated=most-recent')), [], { url: P('subcategoryIds=__portfolio_missing_subcategory__&updated=most-recent'), on: recent, ...missingChild }),
    at(reload, [], { url: P('subcategoryIds=__portfolio_missing_subcategory__&updated=most-recent'), on: recent, ...missingChild })]],
  'U16/clean': ['four', loaded('', four, { on: recent, active: [] })],
  'U16/title': ['four', loaded('sort=title', ['portal', 'plain', 'charts', 'canvas'], { on: recent, active: [] })],
  'U16/invalid': ['four', loaded('sort=invalid', four, { on: recent, active: [] })],

  'D1/missing': ['dates', loaded('', ['current'], { on: recent })],
  'D1/invalid': ['dates', loaded('updated=sometime', ['current'], { on: recent })],
  D2: ['dates', loaded('categoryIds=frontend', ['current', 'older'], { on: { ...all, Categories: 'Frontend' }, active: ['Frontend'] })],
  D3: ['dates', [
    at(load(P()), ['current'], { on: recent }),
    at(pick('Updated', 'All Time'), ['current', 'older'], { url: P('updated=all-dates'), on: all, writes: replace(0) }),
    at(reload, ['current', 'older'], { url: P('updated=all-dates'), on: all })]],
  D4: ['dates', [
    at(load(P('categoryIds=frontend')), ['current', 'older'], { url: P('categoryIds=frontend'), on: { ...all, Categories: 'Frontend' } }),
    at(pick('Updated', 'Most Recent'), ['current'], { url: P('categoryIds=frontend&updated=most-recent'), on: { ...recent, Categories: 'Frontend' }, writes: replace(0) }),
    at(reload, ['current'], { url: P('categoryIds=frontend&updated=most-recent'), on: { ...recent, Categories: 'Frontend' } })]],
  D5: ['dates', [
    at(load(P('search=older&categoryIds=frontend&updated=most-recent')), ['older'], { url: P('search=older&categoryIds=frontend&updated=most-recent'), on: { ...all, Categories: 'Frontend' }, search: 'older', disabled: ['Updated', 'Categories', 'Technologies'] }),
    at({ do: 'clear-search' }, ['current', 'older'], { url: P('categoryIds=frontend'), on: { ...all, Categories: 'Frontend' }, writes: replace(200) })]],
};

const A = P('filter=Frontend-React&campaign=cv&campaign=demo#results');
const B = P('campaign=cv&campaign=demo&categoryIds=frontend#results');
const DATA = P('campaign=cv&campaign=demo&tags=data#results');
const toB = [
  at(load(A), ['canvas'], { url: A, on: { ...all, Technologies: 'React' }, historyLength: 2 }),
  at(visit(B), ['canvas', 'charts'], { url: B, on: { ...all, Categories: 'Frontend' }, historyLength: 3 }),
];
const data = { on: { ...all, Categories: 'All', Tags: 'data' }, active: ['data'], historyLength: 3 };
const busy = { disabled: ['Updated', 'Categories', 'Technologies'] };
const plainFound = { found: { 'Categories:Frontend': 0, 'Categories:Backend': 1, 'Technologies:React': 0, 'Technologies:Vue': 0, 'Technologies:Tools': 1, 'Technologies:API': 0 } };
Object.assign(portfolio, {
  H1: ['four', [...toB,
    at(pick('Tags', 'data', 199), ['charts', 'portal'], { url: B, ...data, pending: 200 }),
    at(wait(1), ['charts', 'portal'], { url: DATA, ...data, writes: replace(200) })]],
  H2: ['four', [...toB,
    at(pick('Tags', 'data'), ['charts', 'portal'], { url: DATA, ...data, writes: replace(200) }),
    at(search('plain'), ['plain'], { url: P('campaign=cv&campaign=demo&search=plain&tags=data#results'), ...data, search: 'plain', ...busy, writes: replace(200) }),
    at(reload, ['plain'], { url: P('campaign=cv&campaign=demo&search=plain&tags=data#results'), ...data, search: 'plain', ...busy })]],
  H3: ['four', [...toB,
    at(pick('Tags', 'data'), ['charts', 'portal'], { url: DATA, ...data, writes: replace(200) }),
    at(search('plain', 100), ['plain'], { url: DATA, ...data, search: 'plain', ...busy, pending: 200 }),
    at({ do: 'back', settle: 0 }, ['canvas'], { url: A, on: { ...all, Technologies: 'React', Tags: 'All' }, active: ['React'], historyLength: 3 }),
    at(wait(1000, 'Wait beyond the pending deadline'), ['canvas'], { url: A, on: { ...all, Technologies: 'React', Tags: 'All' }, active: ['React'], historyLength: 3 }),
    at({ do: 'forward' }, ['charts', 'portal'], { url: DATA, ...data })]],
  H4: ['four', [
    at(load(P()), four, { on: recent }),
    at(pick('Tags', 'data', 100), ['charts', 'portal'], { url: P(), on: { ...all, Tags: 'data' }, pending: 200 }),
    at(pick('Updated', 'Most Recent', 0), ['charts', 'portal'], { url: P('tags=data&updated=most-recent'), on: { ...recent, Tags: 'data' }, writes: replace(0) }),
    at(wait(1000, 'Wait beyond the old deadline'), ['charts', 'portal'], { url: P('tags=data&updated=most-recent'), on: { ...recent, Tags: 'data' } })]],

  'G1/frontend-child': ['g1', [
    at(load(P('filter=Frontend-React')), ['fe-react'], { url: P('filter=Frontend-React'), on: { ...all, Technologies: 'React' }, active: ['React'] }),
    at(pick('Updated', 'Most Recent'), ['fe-react'], { url: P('subcategoryIds=frontend%2Freact&updated=most-recent'), on: { ...recent, Technologies: 'React' }, active: ['React'], writes: replace(0) }),
    at(reload, ['fe-react'], { url: P('subcategoryIds=frontend%2Freact&updated=most-recent'), on: { ...recent, Technologies: 'React' }, active: ['React'] })]],
  'G1/tooling-child': ['g1', loaded('subcategoryIds=tooling%2Freact', ['tools-react'], { on: { ...all, Technologies: 'React' }, active: ['React'] })],
  G2: ['g2', [
    at(load(P('filter=tag-ci-cd')), ['recent', 'older'], { url: P('filter=tag-ci-cd'), on: { ...all, Tags: 'Multiple' }, active: ['CI CD', 'CI-CD'] }),
    at(pick('Updated', 'Most Recent'), ['recent', 'older'], { url: P('tags=CI%20CD&tags=CI-CD&updated=most-recent'), on: { ...recent, Tags: 'Multiple' }, effective: 'All Time', active: ['CI CD', 'CI-CD'], writes: replace(0) }),
    at(reload, ['recent', 'older'], { url: P('tags=CI%20CD&tags=CI-CD&updated=most-recent'), on: { ...recent, Tags: 'Multiple' }, effective: 'All Time', active: ['CI CD', 'CI-CD'] })]],
  'G2/any-tagged': ['g2', loaded('tagged=true&updated=most-recent', ['recent'], { on: { ...recent, Tags: 'All' } })],
  G3: ['four', [
    at(load(P('categoryIds=frontend')), ['canvas', 'charts'], { url: P('categoryIds=frontend'), on: { ...all, Categories: 'Frontend' }, historyLength: 2 }),
    at({ do: 'card-tag', project: 'charts', tag: 'data', settle: 199 }, ['charts', 'portal'], { url: P('categoryIds=frontend'), on: { ...all, Categories: 'All', Tags: 'data' }, active: ['data'], pressed: 'charts:data, portal:data', pending: 200, historyLength: 2 }),
    at(wait(1), ['charts', 'portal'], { url: P('tags=data'), on: { ...all, Categories: 'All', Tags: 'data' }, active: ['data'], pressed: 'charts:data, portal:data', writes: replace(200), historyLength: 2 }),
    at(reload, ['charts', 'portal'], { url: P('tags=data'), on: { ...all, Tags: 'data' }, active: ['data'], pressed: 'charts:data, portal:data' }),
    at({ do: 'card-tag', project: 'charts', tag: 'data' }, four, { url: P(), on: { ...recent, Tags: 'All' }, active: [], pressed: '', writes: replace(200) })]],
  'G3/direct-load': ['four', loaded('tags=data', ['charts', 'portal'], { on: { ...all, Tags: 'data' }, active: ['data'], pressed: 'charts:data, portal:data' })],
  'G3/search-disabled': ['four', [
    at(load(P('search=charts&categoryIds=frontend')), ['charts'], { url: P('search=charts&categoryIds=frontend'), on: { ...all, Categories: 'Frontend' }, search: 'charts', disabled: ['Updated', 'Categories', 'Technologies', 'Card tags'] }),
    at({ do: 'card-tag', project: 'charts', tag: 'data', force: true, as: 'Press the disabled data tag on charts' }, ['charts'], { url: P('search=charts&categoryIds=frontend'), on: { ...all, Categories: 'Frontend' }, search: 'charts', disabled: ['Updated', 'Categories', 'Technologies', 'Card tags'] })]],
  'G3/search': ['four', [
    at(load(P('categoryIds=frontend')), ['canvas', 'charts'], { url: P('categoryIds=frontend'), on: { ...all, Categories: 'Frontend' } }),
    at(search('plain'), ['plain'], { url: P('search=plain&categoryIds=frontend'), on: { ...all, Categories: 'Frontend' }, search: 'plain', ...busy, ...plainFound, writes: replace(200) }),
    at(pick('Tags', 'data', 199), ['plain'], { url: P('search=plain&categoryIds=frontend'), on: { ...all, Categories: 'All', Tags: 'data' }, search: 'plain', ...busy, ...plainFound, pending: 200 }),
    at(wait(1), ['plain'], { url: P('search=plain&tags=data'), on: { ...all, Categories: 'All', Tags: 'data' }, search: 'plain', ...busy, ...plainFound, writes: replace(200) }),
    at({ do: 'clear-search' }, ['charts', 'portal'], { url: P('tags=data'), on: { ...all, Tags: 'data' }, active: ['data'], writes: replace(200) })]],
});

const W = (query = '') => `/client-demo/work${query ? `?${query}` : ''}`;
const studio = { Categories: 'Studio' };
const show = (query, ids, expect) => [at(load(W(query)), ids, { url: W(query), ...expect }), at(reload, ids, { url: W(query), ...expect })];
const everything = ['atlas', 'journal', 'exhibit'];
const CA = W('tags=branding&campaign=cv&campaign=demo#results');
const CB = W('campaign=cv&campaign=demo&tags=editorial#results');
const toEditorial = [
  at(load(CA), ['atlas', 'exhibit'], { url: CA, on: { Tags: 'branding' }, historyLength: 2 }),
  at(pick('Tags', 'editorial'), ['journal', 'exhibit'], { url: CB, on: { Tags: 'editorial' }, writes: push, historyLength: 3 }),
];
const arrive = (from) => [
  at({ do: 'follow', from, within: 'main', name: 'branding', as: `Click branding on ${from}` }, ['atlas', 'exhibit'], { url: W('tags=branding'), on: { Tags: 'branding' }, active: ['branding'] }),
  at({ do: 'load-destination' }, ['atlas', 'exhibit'], { url: W('tags=branding'), on: { Tags: 'branding' }, active: ['branding'] }),
  at(reload, ['atlas', 'exhibit'], { url: W('tags=branding'), on: { Tags: 'branding' }, active: ['branding'] }),
];
const client = {
  C1: ['client-site', [
    at(load(W()), everything, { active: [] }),
    at(pick('Tags', 'editorial'), ['journal', 'exhibit'], { url: W('tags=editorial'), on: { Tags: 'editorial' }, writes: push }),
    at({ do: 'clear-all' }, everything, { url: W(), on: { Tags: 'All', Categories: 'All' }, active: [], writes: push })]],
  C2: ['client-site', show('tags=branding', ['atlas', 'exhibit'], { on: { Tags: 'branding' }, active: ['branding'] })],
  C3: ['client-site', show('tags=editorial', ['journal', 'exhibit'], { on: { Tags: 'editorial' }, active: ['editorial'] })],
  C4: ['client-site', show('tags=branding&tags=editorial', everything, { on: { Tags: 'Multiple' }, active: ['branding', 'editorial'] })],
  C5: ['client-site', show('categoryIds=studio&tags=editorial', ['exhibit'], { on: { ...studio, Tags: 'editorial' }, active: ['Studio', 'editorial'] })],
  C6: ['client-site', [
    at(load(W('categoryIds=studio&tags=branding&tags=editorial')), ['atlas', 'exhibit'], { url: W('categoryIds=studio&tags=branding&tags=editorial'), on: { ...studio, Tags: 'Multiple' }, active: ['Studio', 'branding', 'editorial'] }),
    at(pick('Tags', 'editorial'), ['exhibit'], { url: W('categoryIds=studio&tags=editorial'), on: { ...studio, Tags: 'editorial' }, active: ['Studio', 'editorial'], writes: push }),
    at(reload, ['exhibit'], { url: W('categoryIds=studio&tags=editorial'), on: { ...studio, Tags: 'editorial' }, active: ['Studio', 'editorial'] })]],
  C7: ['client-site', [
    at(load(W('categoryIds=studio&tags=editorial')), ['exhibit'], { url: W('categoryIds=studio&tags=editorial'), on: { ...studio, Tags: 'editorial' } }),
    at(pick('Tags', 'All'), ['atlas', 'exhibit'], { url: W('categoryIds=studio'), on: { ...studio, Tags: 'All' }, active: ['Studio'], writes: push })]],
  C8: ['client-site', show('search=journal&categoryIds=studio', [], { on: studio, search: 'journal', active: ['Studio'], resultsText: NONE, gridVisible: false })],
  C9: ['client-site', [
    at(load(W('search=journal&categoryIds=studio')), [], { url: W('search=journal&categoryIds=studio'), on: studio, search: 'journal', resultsText: NONE, gridVisible: false }),
    at({ do: 'clear-search' }, ['atlas', 'exhibit'], { url: W('categoryIds=studio'), on: studio, active: ['Studio'], writes: replace(200) })]],
  C10: ['client-site', show('search=journal', ['journal'], { search: 'journal', active: [] })],
  C11: ['client-site', show('tags=editorial&updated=most-recent', ['journal', 'exhibit'], { on: { Tags: 'editorial' }, active: ['editorial'] })],
  C12: ['renamed-tag', ['load', 'reload'].map((name) => at(name === 'load' ? load('/studio-demo/case-studies?tags=identity') : reload, ['atlas', 'exhibit'], { url: '/studio-demo/case-studies?tags=identity', on: { Tags: 'identity' }, active: ['identity'] }))],
  'C13/root': ['client-site', arrive('/client-demo/')],
  'C13/about': ['client-site', arrive('/client-demo/about')],
  H5: ['client-site', toEditorial],
  H6: ['client-site', [...toEditorial, at(search('book'), ['journal'], { url: W('campaign=cv&campaign=demo&search=book&tags=editorial#results'), on: { Tags: 'editorial' }, search: 'book', writes: replace(200), historyLength: 3 })]],
  H7: ['client-site', [...toEditorial,
    at(search('book', 100), ['journal'], { url: CB, on: { Tags: 'editorial' }, search: 'book', pending: 200, historyLength: 3 }),
    at({ do: 'back', settle: 0 }, ['atlas', 'exhibit'], { url: CA, on: { Tags: 'branding' }, historyLength: 3 }),
    at(wait(1000, 'Wait beyond the pending deadline'), ['atlas', 'exhibit'], { url: CA, on: { Tags: 'branding' }, historyLength: 3 }),
    at({ do: 'forward' }, ['journal', 'exhibit'], { url: CB, on: { Tags: 'editorial' }, historyLength: 3 })]],
  H8: ['client-site', [...toEditorial,
    at({ do: 'clear-all' }, everything, { url: W('campaign=cv&campaign=demo#results'), on: { Tags: 'All' }, active: [], writes: push, historyLength: 4 }),
    at({ do: 'clear-all', as: 'Clear all again' }, everything, { url: W('campaign=cv&campaign=demo#results'), on: { Tags: 'All' }, active: [], historyLength: 4 })]],
};

const name = ({ as, do: action, url, control, option, text, project, tag, settle }) => as ?? { load: `Load ${url}`, reload: 'Reload', back: 'Back', forward: 'Forward', select: `Choose ${option} in ${control}`, search: `Search ${text}`, 'clear-search': 'Clear search', 'clear-all': 'Clear all', 'card-tag': `Press the ${tag} tag on ${project}`, wait: `Wait ${settle} ms`, 'load-destination': 'Load the destination of that link directly' }[action] + (settle !== undefined && action !== 'wait' ? `, ${settle} ms later` : '');

function record(id, host, input, { counts, total }, checkpoints) {
  let documents = 0;
  return {
    id, contract: 'canonical', snapshotId: host === 'portfolio' ? `catalog:${input}` : `client:${input}`,
    start: { url: checkpoints[0].step.url ?? checkpoints[0].step.from, ...START },
    checkpoints: checkpoints.map((item) => {
      if (['load', 'reload', 'load-destination', 'follow'].includes(item.step.do)) documents += 1;
      const displayed = { ...item.on, Search: item.search ?? '', ...(item.active ? { 'Active filters': item.active.join(', ') } : {}), ...(item.pressed === undefined ? {} : { 'Active card tags': item.pressed }) };
      return {
        action: name(item.step), projectIds: item.ids, visibleCount: item.ids.length, totalCount: total, choiceCounts: counts,
        ...(item.found ? { choiceFoundCounts: item.found } : {}), displayed,
        effective: item.on?.Updated ? { Updated: item.effective ?? item.on.Updated } : {},
        disabledControls: item.disabled ?? [], emptyState: item.ids.length === 0,
        resultsText: item.resultsText ?? label(item.ids.length, item.search), gridVisible: item.gridVisible ?? true,
        ...(item.historyLength ? { historyLength: item.historyLength } : {}),
        documentToken: `document-${documents}`, integrationMountToken: `mount-${documents}`,
        ...(item.pending ? { pendingWriteAtMs: item.pending } : {}),
        url: item.url ?? item.step.url, writes: item.writes ?? [],
      };
    }),
  };
}

const records = [];
const scripts = {};
const keep = (id, host, input, checkpoints) => { scripts[id] = { host, input, steps: checkpoints.map(({ step }) => step) }; };
for (const [id, [catalog, checkpoints]] of Object.entries(portfolio)) keep(id, 'portfolio', catalog, checkpoints), records.push(record(id, 'portfolio', catalog, await portfolioChoices(catalog), checkpoints));
for (const [id, [input, checkpoints]] of Object.entries(client)) keep(id, 'client', input, checkpoints), records.push(record(id, 'client', input, input === 'renamed-tag' ? renamedChoices : clientChoices, checkpoints));

await mkdir(new URL('./canonical/', import.meta.url), { recursive: true });
const groups = Object.groupBy(records, (item) => item.id[0]);
for (const [group, list] of Object.entries(groups)) await writeFile(new URL(`./canonical/${group}.json`, import.meta.url), `[\n${list.map(({ checkpoints, ...rest }) => `${JSON.stringify(rest).slice(0, -1)},"checkpoints":[\n${checkpoints.map((item) => JSON.stringify(item)).join(',\n')}\n]}`).join(',\n')}\n]\n`);
await writeFile(new URL('./canonical/scripts.json', import.meta.url), `{\n${Object.entries(scripts).map(([id, script]) => `${JSON.stringify(id)}:${JSON.stringify(script)}`).join(',\n')}\n}\n`);
await writeFile(new URL('./canonical/C13-C14-links.json', import.meta.url), `${JSON.stringify({
  C13: { from: ['/client-demo/', '/client-demo/about'], linkText: 'branding', href: '/client-demo/work?tags=branding', basePathOccurrences: 1, scriptAndStylesheetLoad: true, unlinkedTag: { text: 'research', anchor: false } },
  C14: [
    { kind: 'external', href: 'https://example.test/exhibit', reaches: 'https://example.test/exhibit', response: 'stubbed' },
    { kind: 'fragment', href: '#contact', startHash: '', endHash: '#contact', target: 'contact', keeps: ['path', 'query', 'document'] },
  ],
}, null, 2)}\n`);
console.log(`${records.length} cases, ${records.reduce((sum, item) => sum + item.checkpoints.length, 0)} checkpoints.`);
