// What the Portfolio fixture must show at each recorded checkpoint: the live page's record, changed only by the
// differences named in expected/legacy-differences.json. Addresses are scored by the independent cases, not here.

const visible = ['projectIds', 'visibleCount', 'totalCount', 'choiceCounts', 'choiceFoundCounts', 'displayed', 'effective', 'disabledControls', 'emptyState', 'resultsText', 'gridVisible', 'pageHeading', 'categorySummary', 'backToFiltersVisible'];
const contains = (text, search) => text.toLowerCase().includes(search.toLowerCase());

/** How many projects a search finds in each category and technology, straight from the public catalog. */
export function foundCounts(catalog, search) {
  const found = (projects) => projects.filter((project) => [project.title, project.summary, ...(project.tags ?? [])].some((text) => contains(text, search))).length;
  const every = catalog.flatMap((category) => category.subCategories.flatMap((sub) => sub.projects));
  return Object.fromEntries([
    ...['Categories', 'Technologies'].map((name) => [`${name}:All`, found(every)]),
    ...catalog.map((category) => [`Categories:${category.category}`, found(category.subCategories.flatMap((sub) => sub.projects))]),
    ...catalog.flatMap((category) => category.subCategories.map((sub) => [`Technologies:${sub.name}`, found(sub.projects)])),
  ]);
}

const selection = (at, control, name) => ({ ...at, displayed: { ...at.displayed, [control]: name }, effective: { ...at.effective, Selection: `${control}=${name}` } });
const rules = {
  'found-counts': (at, { catalog }) => (at.choiceFoundCounts ? { ...at, choiceFoundCounts: Object.fromEntries(Object.keys(at.choiceFoundCounts).map((key) => [key, foundCounts(catalog, at.displayed.Search)[key]])) } : at),
  'mixed-case-child': (at) => (at.effective.Selection === 'other' ? selection(at, 'Technologies', 'React') : at),
  'all-dates-token': (at) => ({ ...at, displayed: { ...at.displayed, Updated: 'All Time' }, effective: { ...at.effective, Updated: 'All Time' } }),
  'colliding-tags': (at) => selection(at, 'Tags', 'Multiple'),
  // A reload gives back what was on screen. The live page forgets the search and the date range.
  'search-and-updated-writes': (at, { before }) => (at.action === 'Reload' && before ? { ...at, ...Object.fromEntries(visible.map((field) => [field, before[field]])) } : at),
};

/** The part of a checkpoint that its comparison kinds cover. */
function scored(at, before, after, kinds) {
  const { 'Active filters': _, ...displayed } = at.displayed;
  const carried = kinds.includes('carried-history');
  return {
    action: at.action,
    ...Object.fromEntries(visible.map((field) => [field, at[field]])), displayed,
    documentToken: at.documentToken, integrationMountToken: at.integrationMountToken,
    // The button has the same words in both. The live one repeats them in an attribute without the arrow.
    ...(at.focusedElement === undefined ? {} : { focusedElement: at.focusedElement.replace(/^\W+/, '').toLowerCase() }),
    ...(at.scroll ? { scroll: { ...at.scroll, moved: before?.scroll === undefined ? undefined : before.scroll.offsetPx !== at.scroll.offsetPx } } : {}),
    // A timer that ends without a write changes nothing, so only one that writes is compared.
    ...(carried ? { writes: at.writes, added: before && before.documentToken === at.documentToken ? at.historyLength - before.historyLength : undefined, pendingWriteAtMs: after?.writes.length ? at.pendingWriteAtMs : undefined } : {}),
  };
}

const arranged = (kinds) => kinds.includes('harness-setup');
const record = (expected, checkpoints) => ({ id: expected.id, checkpoints });

export function expectedLegacy(expected, kinds, { catalog, differences }) {
  const named = differences.filter((one) => one.legacyCases.includes(expected.id) && rules[one.id]).map((one) => one.id);
  const wanted = [];
  expected.checkpoints.forEach((at, index) => {
    const before = wanted[index - 1];
    // A restored reload replaces the whole view, so it goes last.
    wanted.push([...named].sort((a) => (a === 'search-and-updated-writes' ? 1 : -1)).reduce((next, name) => rules[name](next, { catalog, before }), at));
  });
  return record(expected, wanted.map((at, index) => (arranged(kinds[index]) ? { action: at.action } : scored(at, expected.checkpoints[index - 1], expected.checkpoints[index + 1], kinds[index]))));
}

export const observedLegacy = (observed, expected, kinds) => record(expected, observed.checkpoints.map((at, index) => (kinds[index] && arranged(kinds[index]) ? { action: at.action } : scored(at, observed.checkpoints[index - 1], expected.checkpoints[index + 1], kinds[index] ?? []))));
