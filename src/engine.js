// The filter engine: parsing, selection, date rules, actions, results and serialization.
// Pure functions of catalog, query, policy and clock. No location, timer, clock or locale is read (P38).
import { ValidationError } from "./errors.js";
import { DAY, monthsBefore, parseInstant } from "./instants.js";

export const projectSortIds = new Set(["newest", "title"]);
export const projectDateRanges = ["most-recent", "last-month", "last-3-months", "last-6-months", "last-year", "older", "all-dates"];
const rangeMonths = { "most-recent": 6, "last-month": 1, "last-3-months": 3, "last-6-months": 6, "last-year": 12 };
export const dateRangeLabels = { "most-recent": "Most Recent", "last-month": "Last Month", "last-3-months": "Last 3 Months", "last-6-months": "Last 6 Months", "last-year": "Last Year", older: "Older than 1 Year", "all-dates": "All Time" };

const now = Object.freeze({ method: "push", delayMs: 0 });
export const genericProjectsPolicyV1 = Object.freeze({
  search: Object.freeze({ scope: "intersect", match: "any-text", disables: Object.freeze([]) }),
  selection: "independent",
  keepExplicitAll: false,
  writes: Object.freeze({
    facet: now,
    search: Object.freeze({ method: "replace", delayMs: 200 }),
    updated: Object.freeze({ method: "replace", delayMs: 0 }),
    sort: Object.freeze({ method: "replace", delayMs: 0 }),
    clear: now,
  }),
});

const compareOrdinal = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const unique = (values) => [...new Set(values)];

// --- Policy ---------------------------------------------------------------

function checkPolicy(model, policy, clock) {
  const issues = [];
  const reject = (path, message) => issues.push({ code: "view.invalid_policy", path, message });
  if (policy.defaultSortId !== undefined && !model.sortChoices.some((choice) => choice.id === policy.defaultSortId)) reject(["defaultSortId"], "The default sort must be one of the model's sort choices.");
  const { missingCategoryId: category, missingSubcategoryId: subcategory } = policy.legacy ?? {};
  const real = new Set([...model.categories, ...(model.subcategories ?? [])].map((choice) => choice.id));
  if (category !== undefined && real.has(category)) reject(["legacy", "missingCategoryId"], "A reserved id must differ from every real choice.");
  if (subcategory !== undefined && real.has(subcategory)) reject(["legacy", "missingSubcategoryId"], "A reserved id must differ from every real choice.");
  if (category !== undefined && category === subcategory) reject(["legacy", "missingSubcategoryId"], "The two reserved ids must differ.");
  if (clock !== undefined && policy.dates !== undefined && (clock === null || parseInstant(clock.now) === undefined)) reject(["dates"], "Dates require a clock with an ISO instant.");
  if (issues.length > 0) throw new ValidationError("view.validation_failed", "projects policy is invalid.", { modelKind: "projects", issues });
}

// --- Query ----------------------------------------------------------------

const isSearching = (query, policy) => (policy.search.match === "per-field" ? query.search : query.search.trim()) !== "";
const isDisabled = (query, policy, control) => isSearching(query, policy) && policy.search.disables.includes(control);
const hasFacet = (query) => query.categoryIds.length > 0 || (query.subcategoryIds ?? []).length > 0 || query.tags.length > 0 || query.tagged === true;
const defaultRange = (query, policy) => (isSearching(query, policy) || hasFacet(query) ? policy.dates.narrowedDefault : policy.dates.cleanDefault);
const sortIn = (model, policy, id) => (model.sortChoices.some((choice) => choice.id === id) ? id : policy.defaultSortId ?? "");

/** The one form of a query the engine produces: known ids only, and optional fields only when they say something. */
function normalize(model, policy, query) {
  const known = (choices, reserved) => { const ids = new Set(choices.map((choice) => choice.id)); if (reserved !== undefined) ids.add(reserved); return (list) => unique(list ?? []).filter((id) => ids.has(id)); };
  const categoryIds = known(model.categories, policy.legacy?.missingCategoryId)(query.categoryIds);
  const subcategoryIds = known(model.subcategories ?? [], policy.legacy?.missingSubcategoryId)(query.subcategoryIds);
  const tags = unique(query.tags ?? []).filter((tag) => tag !== "");
  const next = {
    search: query.search ?? "",
    categoryIds,
    ...(query.allCategories === true && policy.keepExplicitAll && categoryIds.length === 0 && subcategoryIds.length === 0 ? { allCategories: true } : {}),
    ...(subcategoryIds.length > 0 ? { subcategoryIds } : {}),
    tags,
    ...(query.tagged === true && tags.length === 0 ? { tagged: true } : {}),
    sortChoiceId: sortIn(model, policy, query.sortChoiceId),
  };
  if (policy.dates && projectDateRanges.includes(query.updated) && query.updated !== defaultRange(next, policy)) next.updated = query.updated;
  return next;
}

export function sameProjectsQuery(a, b) {
  const key = (query) => JSON.stringify([query.search, query.categoryIds, query.allCategories === true, query.subcategoryIds ?? [], query.tags, query.tagged === true, query.updated ?? null, query.sortChoiceId]);
  return a === b || key(a) === key(b);
}

// --- Actions --------------------------------------------------------------

const only = (list, id) => list.length === 1 && list[0] === id;

function changeFacet(query, policy, facet, change) {
  const exclusive = policy.selection === "exclusive";
  const kept = exclusive ? { search: query.search, sortChoiceId: query.sortChoiceId, categoryIds: [], tags: [] } : { ...query, updated: undefined };
  if (facet === "category" && !exclusive) kept.allCategories = undefined;
  if (facet === "tag" && !exclusive) Object.assign(kept, { tags: [], tagged: undefined });
  return { ...kept, ...change };
}

function choose(query, policy, facet, field, id, togglesOff) {
  const current = query[field] ?? [];
  if (only(current, id)) {
    if (!togglesOff) return query;
    return changeFacet(query, policy, facet, { [field]: [] });
  }
  return changeFacet(query, policy, facet, { [field]: [id] });
}

export function applyProjectsAction(model, query, policy, action) {
  checkPolicy(model, policy);
  const independent = policy.selection === "independent";
  const known = (choices) => (choices ?? []).some((choice) => choice.id === action.id);
  const next = (() => {
    switch (action.kind) {
      case "search": return { ...query, search: action.value, updated: undefined };
      case "select-all-categories":
        if (isDisabled(query, policy, "category")) return query;
        if (policy.keepExplicitAll && query.allCategories === true && (independent || !hasFacet(query))) return query;
        return changeFacet(query, policy, "category", { categoryIds: [], allCategories: policy.keepExplicitAll || undefined });
      case "select-category":
        if (isDisabled(query, policy, "category") || !known(model.categories)) return query;
        return choose(query, policy, "category", "categoryIds", action.id, independent);
      case "select-subcategory":
        if (isDisabled(query, policy, "subcategory") || !known(model.subcategories)) return query;
        return choose(query, policy, "subcategory", "subcategoryIds", action.id, independent);
      case "select-tag":
        if ((action.from === "card" && isDisabled(query, policy, "card-tag")) || action.id === "") return query;
        return choose(query, policy, "tag", "tags", action.id, independent || action.from === "card");
      case "select-tagged":
        if (query.tagged === true) return independent ? changeFacet(query, policy, "tag", {}) : query;
        return changeFacet(query, policy, "tag", { tagged: true });
      case "clear-facet": {
        const { facet } = action;
        if (facet !== "tag" && isDisabled(query, policy, facet)) return query;
        const active = { category: query.categoryIds.length > 0 || query.allCategories === true, subcategory: (query.subcategoryIds ?? []).length > 0, tag: query.tags.length > 0 || query.tagged === true }[facet];
        return active ? changeFacet(query, policy, facet, { category: { categoryIds: [] }, subcategory: { subcategoryIds: [] }, tag: { tags: [] } }[facet]) : query;
      }
      case "set-updated":
        if (!policy.dates || isDisabled(query, policy, "updated") || !projectDateRanges.includes(action.range)) return query;
        return { ...query, updated: action.range };
      case "set-sort": return model.sortChoices.some((choice) => choice.id === action.id) ? { ...query, sortChoiceId: action.id } : query;
      case "clear-all": return { search: "", categoryIds: [], tags: [], sortChoiceId: query.sortChoiceId };
      default: return query;
    }
  })();
  if (next === query) return query;
  const result = normalize(model, policy, next);
  return sameProjectsQuery(result, query) ? query : result;
}

// --- URL ------------------------------------------------------------------

const ownedKeys = ["search", "categoryIds", "subcategoryIds", "tags", "tagged", "sort"];

function decode(text) {
  const spaced = text.replace(/\+/g, " ");
  try { return decodeURIComponent(spaced); } catch { return spaced; }
}

function splitUrl(url) {
  const hashAt = url.indexOf("#");
  const beforeHash = hashAt < 0 ? url : url.slice(0, hashAt);
  const queryAt = beforeHash.indexOf("?");
  const raw = queryAt < 0 ? "" : beforeHash.slice(queryAt + 1);
  return {
    path: queryAt < 0 ? beforeHash : beforeHash.slice(0, queryAt),
    hash: hashAt < 0 ? "" : url.slice(hashAt),
    pairs: raw.split("&").filter((part) => part !== "").map((part) => {
      const at = part.indexOf("=");
      return { raw: part, key: decode(at < 0 ? part : part.slice(0, at)), value: at < 0 ? "" : decode(part.slice(at + 1)) };
    }),
  };
}

export function parseProjectsLocation(model, policy, url) {
  checkPolicy(model, policy);
  const { pairs } = splitUrl(url);
  const has = (key) => pairs.some((pair) => pair.key === key);
  const first = (key) => pairs.find((pair) => pair.key === key)?.value;
  const values = (key) => pairs.filter((pair) => pair.key === key).map((pair) => pair.value);
  const oldPairs = policy.legacy ? pairs.filter((pair) => policy.legacy.keys.includes(pair.key)).map((pair) => [pair.key, pair.value]) : [];
  const old = oldPairs.length > 0 ? policy.legacy.resolve(oldPairs, model) : {};
  const categoryIds = values("categoryIds");
  const byCategory = has("categoryIds") || has("subcategoryIds")
    ? { categoryIds, subcategoryIds: values("subcategoryIds"), allCategories: categoryIds.length > 0 && categoryIds.every((id) => id === "") }
    : { categoryIds: old.categoryIds, subcategoryIds: old.subcategoryIds, allCategories: old.allCategories };
  const byTag = has("tags") ? { tags: values("tags") } : has("tagged") ? { tagged: first("tagged") === "true" } : { tags: old.tags, tagged: old.tagged };
  return normalize(model, policy, { search: first("search"), ...byCategory, ...byTag, sortChoiceId: first("sort"), updated: first("updated") });
}

export function writeProjectsLocation(model, policy, url, query) {
  checkPolicy(model, policy);
  const { path, hash, pairs } = splitUrl(url);
  const owned = new Set([...ownedKeys, ...(policy.dates ? ["updated"] : []), ...(policy.legacy?.keys ?? [])]);
  const state = normalize(model, policy, query);
  const written = [
    ...(state.search === "" ? [] : [["search", state.search]]),
    ...(state.allCategories ? [["categoryIds", ""]] : state.categoryIds.map((id) => ["categoryIds", id])),
    ...(state.subcategoryIds ?? []).map((id) => ["subcategoryIds", id]),
    ...state.tags.map((tag) => ["tags", tag]),
    ...(state.tagged ? [["tagged", "true"]] : []),
    ...(state.sortChoiceId === (policy.defaultSortId ?? "") ? [] : [["sort", state.sortChoiceId]]),
    ...(state.updated === undefined ? [] : [["updated", state.updated]]),
  ].map(([key, value]) => `${key}=${encodeURIComponent(value)}`);
  const search = [...pairs.filter((pair) => !owned.has(pair.key)).map((pair) => pair.raw), ...written].join("&");
  return `${path}${search === "" ? "" : `?${search}`}${hash}`;
}

// --- Matching and order ---------------------------------------------------

function matchesSearch(project, query, policy) {
  if (!isSearching(query, policy)) return true;
  if (policy.search.match === "per-field") {
    const needle = query.search.toLowerCase();
    return [project.title, project.summary, ...project.tags].some((text) => text.toLowerCase().includes(needle));
  }
  return [project.title, project.summary, ...project.tags, ...project.technologies].join(" ").toLowerCase().includes(query.search.trim().toLowerCase());
}

const matchesFacet = (values, selected) => selected.length === 0 || selected.some((id) => values.includes(id));
const matchesFacets = (project, query) => matchesFacet(project.categoryIds, query.categoryIds)
  && matchesFacet(project.subcategoryIds ?? [], query.subcategoryIds ?? [])
  && (query.tags.length > 0 ? matchesFacet(project.tags, query.tags) : query.tagged !== true || project.tags.length > 0);

/** Newest first: a modified instant, then an ongoing period, then a finished one, then neither. */
function recency(project) {
  const updated = parseInstant(project.updatedAt);
  if (updated !== undefined) return { rank: 0, key: updated };
  if (!project.period) return { rank: 3, key: "" };
  return project.period.ongoing ? { rank: 1, key: project.period.start } : { rank: 2, key: project.period.end ?? project.period.start };
}

function sortProjects(projects, sortId) {
  if (sortId === "title") return projects.slice().sort((a, b) => compareOrdinal(a.title, b.title));
  if (sortId !== "newest") return projects;
  return projects.map((project) => ({ project, ...recency(project) })).sort((a, b) => a.rank - b.rank || compareOrdinal(b.key, a.key)).map((entry) => entry.project);
}

export function filterProjects(model, query) {
  return sortProjects(model.projects.filter((project) => matchesSearch(project, query, genericProjectsPolicyV1) && matchesFacets(project, query)), query.sortChoiceId);
}

// --- Dates ----------------------------------------------------------------

function dateRules(clock) {
  const instant = parseInstant(clock.now);
  const cutoff = (months) => monthsBefore(instant, clock.timeZone, months, { midnight: true });
  const cutoffs = Object.fromEntries(Object.entries(rangeMonths).map(([range, months]) => [range, cutoff(months)]));
  return (project, range) => {
    if (range === "all-dates") return true;
    const updated = parseInstant(project.updatedAt);
    if (range === "older") return updated === undefined || updated < cutoffs["last-year"];
    return updated !== undefined && updated >= cutoffs[range];
  };
}

export function describeProjectAge(updatedAt, clock) {
  const elapsed = parseInstant(clock.now) - parseInstant(updatedAt);
  const days = Math.floor(elapsed / DAY);
  const ago = (count, unit) => `${count} ${unit}${count === 1 ? "" : "s"} ago`;
  const label = days < 1 ? "Today" : days < 7 ? ago(days, "day") : days < 30 ? ago(Math.floor(days / 7), "week") : days < 365 ? ago(Math.floor(days / 30), "month") : ago(Math.floor(days / 365), "year");
  return { label, recent: elapsed < 180 * DAY };
}

function catalogStatistics(model, clock) {
  const statistics = { total: model.projects.length, technologies: (model.subcategories ?? []).length };
  if (clock === undefined) return statistics;
  const instant = parseInstant(clock.now);
  const dates = model.projects.map((project) => parseInstant(project.updatedAt)).filter((updated) => updated !== undefined);
  const cutoff = monthsBefore(instant, clock.timeZone, 6, { midnight: false });
  const elapsed = dates.reduce((sum, updated) => sum + instant - updated, 0);
  return {
    ...statistics,
    recentlyUpdated: dates.filter((updated) => updated >= cutoff).length,
    averageAgeYears: dates.length === 0 ? 0 : Math.round(elapsed / dates.length / (365 * DAY)) || 0,
  };
}

// --- Results --------------------------------------------------------------

export function selectProjects(model, query, policy, clock) {
  checkPolicy(model, policy, policy.dates ? clock ?? null : undefined);
  const searching = isSearching(query, policy);
  const found = searching ? model.projects.filter((project) => matchesSearch(project, query, policy)) : model.projects;
  const matches = searching && policy.search.scope === "catalog" ? found : found.filter((project) => matchesFacets(project, query));

  let visible = matches;
  let dates;
  if (policy.dates) {
    const inRange = dateRules(clock);
    const some = (projects, range) => projects.some((project) => inRange(project, range));
    let displayed = isDisabled(query, policy, "updated") ? "all-dates" : query.updated ?? defaultRange(query, policy);
    if (displayed === "most-recent" && !some(model.projects, displayed)) displayed = "all-dates";
    const namedTagsOnly = !searching && query.tags.length > 0 && query.categoryIds.length === 0 && (query.subcategoryIds ?? []).length === 0;
    let effective = policy.dates.namedTagsIgnoreCutoff && namedTagsOnly ? "all-dates" : displayed;
    if (effective === "most-recent" && matches.length > 0 && !some(matches, effective)) effective = "all-dates";
    visible = matches.filter((project) => inRange(project, effective));
    const choices = (model.dateChoices ?? projectDateRanges.map((id) => ({ id, label: dateRangeLabels[id] }))).map(({ id, label }) => ({
      // An undated project is listed under "older" but not counted there, so it cannot make that range appear on its own.
      id, label, count: model.projects.filter((project) => inRange(project, id) && (id === "all-dates" || project.updatedAt !== undefined)).length,
    })).filter((choice) => choice.count > 0 || choice.id === "all-dates");
    dates = { choices, displayed, effective };
  }

  const { missingCategoryId, missingSubcategoryId } = policy.legacy ?? {};
  const subcategoryIds = query.subcategoryIds ?? [];
  const facetsApply = !(searching && policy.search.scope === "catalog");
  const unmatchedFacet = facetsApply && missingCategoryId !== undefined && only(query.categoryIds, missingCategoryId) ? "category"
    : facetsApply && missingSubcategoryId !== undefined && only(subcategoryIds, missingSubcategoryId) ? "subcategory" : undefined;

  const choice = (item, belongs, selected) => ({
    id: item.id, label: item.label, count: model.projects.filter(belongs).length,
    ...(searching ? { searchCount: found.filter(belongs).length } : {}),
    selected: selected.includes(item.id),
  });
  const tagLabels = new Map((model.tagChoices ?? []).map((item) => [item.id, item.label]));
  const tagCounts = new Map();
  for (const project of model.projects) for (const tag of new Set(project.tags)) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
  const labelOf = (choices, id) => choices.find((item) => item.id === id)?.label;
  const named = (facet, ids, label) => ids.map((id) => ({ facet, id, label: label(id) })).filter((item) => item.label !== undefined);

  return {
    projects: sortProjects(visible, query.sortChoiceId),
    visibleCount: visible.length,
    totalCount: model.projects.length,
    categories: model.categories.map((item) => choice(item, (project) => project.categoryIds.includes(item.id), query.categoryIds)),
    subcategories: (model.subcategories ?? []).map((item) => ({ ...choice(item, (project) => (project.subcategoryIds ?? []).includes(item.id), subcategoryIds), categoryId: item.categoryId })),
    tags: [...tagCounts].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, label: tagLabels.get(id) ?? id, count, selected: query.tags.includes(id), frequency: count >= 3 ? "popular" : count === 2 ? "common" : "rare" })),
    tagged: { count: model.projects.filter((project) => project.tags.length > 0).length, selected: query.tagged === true },
    ...(unmatchedFacet === undefined ? {} : { unmatchedFacet }),
    activeFilters: [
      ...named("category", query.categoryIds, (id) => labelOf(model.categories, id)),
      ...named("subcategory", subcategoryIds, (id) => labelOf(model.subcategories ?? [], id)),
      ...named("tag", query.tags, (id) => tagLabels.get(id) ?? id),
    ],
    ...(dates ? { dates } : {}),
    disabled: {
      category: isDisabled(query, policy, "category"), subcategory: isDisabled(query, policy, "subcategory"),
      cardTag: isDisabled(query, policy, "card-tag"), updated: isDisabled(query, policy, "updated"),
    },
    statistics: catalogStatistics(model, clock),
  };
}
