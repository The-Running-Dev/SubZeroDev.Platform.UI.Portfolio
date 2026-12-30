// The scripted reference runs for L1, L3-L6, B1-B7, N1-N3 and the reference halves of G1-G4.
const p = (query = '') => `/projects${query ? `?${query}` : ''}`;
const load = (query) => ({ do: 'load', url: p(query) });
const reload = { do: 'reload' };
const pick = (control, option, rest) => ({ do: 'select', control, option, ...rest });
const updated = (option) => pick('Updated', option);
const search = (text, rest) => ({ do: 'search', text, ...rest });
const clear = { do: 'clear-search' };
const tag = (project, name, rest) => ({ do: 'card-tag', project, tag: name, ...rest });

const entries = {
  'no-filter': '', 'most-recent': 'filter=most-recent', all: 'filter=all', 'all-tags': 'filter=all-tags', 'all-dates': 'filter=all-dates',
  'category-name': 'filter=category-frontend', 'bare-category': 'filter=Frontend', child: 'filter=Frontend-React', tag: 'filter=tag-ui',
  'mixed-case-category-name': 'filter=Category-FrontEnd', 'mixed-case-category': 'filter=fRONTEND', 'mixed-case-child': 'filter=frontend-REACT', 'mixed-case-tag': 'filter=Tag-UI',
  'parent-of-untagged': 'filter=Backend', 'unknown-category': 'filter=unlisted', 'unknown-category-name': 'filter=category-unlisted', 'unknown-parent': 'filter=Unlisted-React', 'unknown-child': 'filter=Frontend-Unlisted', 'unknown-tag': 'filter=tag-unlisted',
};
const encoded = {
  'encoded-category-name': 'filter=category-r%26d%20labs', 'encoded-category': 'filter=R%26D%20Labs', 'encoded-child': 'filter=R%26D%20Labs-Node.js', 'encoded-tag': 'filter=tag-c%23', 'encoded-tag-words': 'filter=tag-unit-tests', 'encoded-tag-space': 'filter=tag-unit%20tests',
};
const L1 = [
  ...Object.entries(entries).map(([name, query]) => ({ id: `L1/${name}`, catalog: 'four', steps: [load(query), reload] })),
  ...Object.entries(encoded).map(([name, query]) => ({ id: `L1/${name}`, catalog: 'encoded', steps: [load(query), reload] })),
  { id: 'L1/new-tag', catalog: 'four-new-tag', steps: [load('filter=tag-long-form-essay'), reload] },
  { id: 'L1/new-tag-removed', catalog: 'four-new-tag-removed', steps: [load('filter=tag-long-form-essay'), reload] },
];

// Real links in the frozen public data. No catalog means the case reads projects.json from the snapshot.
const follow = (id, from, within, name) => ({ id: `L2/${id}`, steps: [{ do: 'follow', from, within, name, as: `Click ${name.source ?? name} on ${from}` }, { do: 'load-destination' }, reload] });
const L2 = [
  follow('home-category', '/', '.projectShowcase', /Desktop/),
  follow('home-technology-subcategory', '/', '.techStack', /^React/),
  follow('home-technology-tag', '/', '.techStack', /^TypeScript/),
  follow('cv-technology', '/cv', '#experience', /^C#$/),
];

const L3 = [
  { id: 'L3/toggle', catalog: 'four', steps: [load('filter=category-frontend'), tag('charts', 'data'), tag('charts', 'data')] },
  { id: 'L3/disabled', catalog: 'four', steps: [load('filter=category-frontend'), search('charts'), tag('charts', 'data', { force: true, as: 'Press the disabled data tag on charts' })] },
];

const L4 = [
  { id: 'L4/replace', catalog: 'four', steps: [load(), pick('Categories', 'Frontend'), pick('Categories', 'Backend'), pick('Technologies', 'React'), pick('Tags', 'data'), pick('Tags', 'All'), pick('Categories', 'Backend'), pick('Categories', 'All')] },
  { id: 'L4/reselect', catalog: 'four', steps: [load('filter=category-frontend'), { do: 'reselect', control: 'Categories' }] },
  { id: 'L4/search-outside-category', catalog: 'four', steps: [load('filter=category-frontend'), search('plain'), clear] },
  { id: 'L4/search-outside-tag', catalog: 'four', steps: [load('filter=tag-ui'), search('charts'), pick('Tags', 'data'), clear] },
  { id: 'L4/search-none', catalog: 'four', steps: [load(), search('nothing here'), clear] },
  { id: 'L4/search-untrimmed', catalog: 'four', steps: [load(), search(' plain'), search('PLAIN SUMMARY'), search('ui')] },
];

const starts = { 'missing-filter': ['', 'Categories', 'Backend'], all: ['filter=all', 'Categories', 'Backend'], category: ['filter=category-frontend', 'Categories', 'Backend'], child: ['filter=Frontend-React', 'Technologies', 'Vue'], tag: ['filter=tag-ui', 'Tags', 'data'], 'all-tags': ['filter=all-tags', 'Tags', 'data'] };
const L5 = [
  ...Object.entries(starts).map(([name, [query, control, option]]) => ({ id: `L5/${name}`, catalog: 'four', steps: [load(query), updated('Last Month'), reload, updated('Last Month'), pick(control, option), updated('Last Month'), search('plain'), clear, updated('Most Recent')] })),
  { id: 'L5/older-than-recent', catalog: 'dates', steps: [load(), pick('Updated', 'All Time'), pick('Categories', 'Frontend'), updated('Most Recent'), search('older'), clear] },
  { id: 'L5/no-recent', catalog: 'b5', details: true, steps: [load(), updated('Older than 1 Year'), pick('Categories', 'Frontend'), search('ancient'), clear] },
];

const A = 'filter=Frontend-React&campaign=cv&campaign=demo#results';
const B = 'filter=category-frontend&campaign=cv&campaign=demo#results';
const visit = (query) => ({ do: 'visit', url: p(query), as: `Setup: visit ${p(query)} in the same document` });
const L6 = [
  { id: 'L6/traversal', catalog: 'four', steps: [load('filter=frontend-react'), visit('filter=tag-data'), { do: 'back' }, { do: 'forward' }] },
  { id: 'L6/arrival-normalization', catalog: 'four', steps: [load('filter=most-recent&campaign=cv'), load('filter=All'), load('filter=FRONTEND&campaign=cv#results')] },
  { id: 'L6/timing', catalog: 'four', steps: [load(), pick('Categories', 'Frontend', { settle: 199 }), { do: 'wait', settle: 1 }, pick('Technologies', 'React', { settle: 100 }), pick('Tags', 'data', { settle: 199 }), { do: 'wait', settle: 1 }] },
  { id: 'L6/search-and-updated', catalog: 'four', steps: [load('campaign=cv#results'), search('plain'), clear, updated('Last Month'), updated('All Time')] },
];

const boundary = (id, catalog, ...steps) => ({ id, catalog, details: true, frozen: true, steps });
const BCases = [
  boundary('B1', 'b1', load(), updated('All Time')),
  boundary('B2', 'b2', load(), updated('All Time'), updated('Most Recent')),
  boundary('B3', 'b3', load(), updated('All Time'), search('before')),
  boundary('B4', 'b4', load(), updated('All Time')),
  boundary('B5', 'b5', load(), updated('Older than 1 Year')),
  boundary('B6', 'b6', load(), search('four')),
  boundary('B7/half', 'b7-half', load(), updated('All Time'), search('younger')),
  boundary('B7/below-half', 'b7-below', load(), updated('All Time')),
  boundary('B7/undated', 'b7-undated', load()),
];

const arrange = (source, target) => ({ do: 'arrange', source, target, as: `Setup: ${source} on screen, ${target} off screen`, settle: 0 });
const N = [
  { id: 'N1/default', catalog: 'four', steps: [load()] },
  { id: 'N1/frontend', catalog: 'four', steps: [load('filter=category-frontend')] },
  ...[['Categories', 'Frontend'], ['Technologies', 'React'], ['Tags', 'data'], ['Updated', 'Last Month']].flatMap(([control, option]) => [
    { id: `N2/${control.toLowerCase()}`, catalog: 'four', scroll: 'results', steps: [load(), arrange(control, 'results'), pick(control, option)] },
    { id: `N2/${control.toLowerCase()}-again`, catalog: 'four', scroll: 'results', steps: [load(), arrange(control, 'results'), { do: 'reselect', control }] }]),
  ...['pointer', 'keyboard'].map((by) => ({ id: `N3/nonempty-${by}`, catalog: 'four', scroll: 'filters', steps: [load(), arrange('backToFilters', 'filters'), { do: 'back-to-filters', by }] })),
  ...[['unmatched-category', 'filter=unlisted'], ['unmatched-parent', 'filter=Unlisted-React'], ['unmatched-child', 'filter=Frontend-Unlisted']].flatMap(([name, query]) => ['pointer', 'keyboard'].map((by) => (
    { id: `N3/${name}-${by}`, catalog: 'four', scroll: 'filters', steps: [load(query), arrange('backToFilters', 'filters'), { do: 'back-to-filters', by }] }))),
];

const G = [
  { id: 'G1/frontend-child', catalog: 'g1', steps: [load('filter=Frontend-React'), updated('Most Recent'), reload] },
  { id: 'G1/tooling-child', catalog: 'g1', steps: [load('filter=Tooling-React'), reload] },
  { id: 'G2', catalog: 'g2', steps: [load('filter=tag-ci-cd'), updated('Most Recent'), reload] },
  { id: 'G2/any-tagged', catalog: 'g2', steps: [load('filter=all-tags'), updated('Most Recent')] },
  { id: 'G3', catalog: 'four', steps: [load('filter=category-frontend'), tag('charts', 'data', { settle: 199 }), { do: 'wait', settle: 1 }, reload, { do: 'load', url: p('filter=tag-data') }, tag('charts', 'data')] },
  { id: 'G3/search-disabled', catalog: 'four', steps: [load('filter=category-frontend'), search('charts'), tag('charts', 'data', { force: true, as: 'Press the disabled data tag on charts' })] },
  { id: 'G3/search', catalog: 'four', steps: [load('filter=category-frontend'), search('plain'), pick('Tags', 'data', { settle: 199 }), { do: 'wait', settle: 1 }, clear] },
  { id: 'G4/delayed-write', catalog: 'four', steps: [load(A), visit(B), pick('Tags', 'data', { settle: 199 }), { do: 'wait', settle: 1 }, search('plain')] },
  { id: 'G4/traversal', catalog: 'four', steps: [load(A), visit(B), pick('Tags', 'data'), pick('Categories', 'Backend', { settle: 100, as: 'Choose Backend in Categories, write still pending' }), { do: 'back', settle: 0 }, { do: 'wait', settle: 1000, as: 'Wait beyond the pending deadline' }, { do: 'forward' }] },
];

export const legacyCases = [...L1, ...L2, ...L3, ...L4, ...L5, ...L6, ...BCases, ...N, ...G];
