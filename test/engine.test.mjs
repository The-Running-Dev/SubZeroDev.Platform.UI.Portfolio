import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import test from "node:test";
import { applyProjectsAction, describeProjectAge, filterProjects, genericProjectsPolicyV1, parseProjectsLocation, selectProjects, validateProjectsViewModelV1, writeProjectsLocation } from "../src/index.js";
import { portfolioPolicy, projectsModel } from "../fixtures/portfolio/src/adapter.mjs";
import { clock, recorded } from "./composable.mjs";
import { projectId } from "../fixtures/harness/lib.mjs";

const four = projectsModel(await recorded("baseline/catalogs/four.json"));
const generic = { ...four, dateChoices: undefined };
delete generic.dateChoices;
const ids = (results) => results.projects.map((project) => projectId(project.title));
const at = (url, model = four, policy = portfolioPolicy) => parseProjectsLocation(model, policy, url);
const select = (query, model = four, policy = portfolioPolicy) => selectProjects(model, query, policy, policy.dates ? clock : undefined);
const act = (query, action, model = four, policy = portfolioPolicy) => applyProjectsAction(model, query, policy, action);
const instant = Date.parse(clock.now);
const project = (id, updatedAt, more = {}) => ({ id, title: id, summary: "s", categoryIds: ["a"], subcategoryIds: ["a/x"], tags: ["t"], technologies: [], links: [], ...(updatedAt ? { updatedAt } : {}), ...more });
const catalog = (projects, more = {}) => ({ version: 1, heading: "Projects", categories: [{ id: "a", label: "A" }, { id: "b", label: "B" }], subcategories: [{ id: "a/x", label: "X", categoryId: "a" }, { id: "a/y", label: "Y", categoryId: "a" }, { id: "b/x", label: "X", categoryId: "b" }], sortChoices: [{ id: "newest", label: "Newest" }, { id: "title", label: "Title" }], projects, ...more });
const around = (iso) => [-1, 0, 1].map((ms) => new Date(Date.parse(iso) + ms).toISOString());
const clean = { search: "", categoryIds: [], tags: [], sortChoiceId: "newest" };
const invalidPolicy = (path) => (error) => { assert.equal(error.code, "view.validation_failed"); assert.deepEqual(error.issues.map((item) => [item.code, item.path]), [["view.invalid_policy", path]]); return true; };

test("B1 and B2: the date filter starts at midnight six months back, and the badge at 180 days", () => {
  const model = catalog(around("2025-02-15T00:00:00Z").map((date, index) => project(`p${index}`, date)));
  assert.deepEqual(ids(select(clean, model)).sort(), ["p1", "p2"]);
  assert.deepEqual(around("2025-02-16T12:00:00Z").map((date) => describeProjectAge(date, clock).recent), [false, false, true]);
});

test("B3: recently updated counts from the clock's exact time and never from the visible results", () => {
  const model = catalog(around("2025-02-15T12:00:00Z").map((date, index) => project(`p${index}`, date)));
  assert.equal(select(clean, model).visibleCount, 3);
  assert.equal(select(clean, model).statistics.recentlyUpdated, 2);
  assert.equal(select({ ...clean, search: "p2" }, model).statistics.recentlyUpdated, 2);
});

test("B4: ages round down through days, weeks, months and years", () => {
  const age = (ms) => describeProjectAge(new Date(instant - ms).toISOString(), clock).label;
  const DAY = 86400000;
  assert.deepEqual([0, DAY - 1, DAY, 7 * DAY - 1000, 7 * DAY, 29 * DAY, 30 * DAY, 364 * DAY, 365 * DAY, 800 * DAY].map(age), ["Today", "Today", "1 day ago", "6 days ago", "1 week ago", "4 weeks ago", "1 month ago", "12 months ago", "1 year ago", "2 years ago"]);
});

test("B5: with nothing recent the default shows everything, and undated projects belong to older and all", () => {
  const model = catalog([project("undated"), project("old", "2023-01-01")]);
  const results = select(clean, model);
  assert.deepEqual([results.dates.displayed, results.dates.effective, ids(results).sort()], ["all-dates", "all-dates", ["old", "undated"]]);
  assert.deepEqual(results.dates.choices.map(({ id, count }) => [id, count]), [["older", 1], ["all-dates", 2]]);
  assert.equal(select({ ...clean, updated: "older" }, model).visibleCount, 2);
});

test("B6 and B7: catalog figures describe the whole catalog", () => {
  const model = catalog([project("one"), project("two"), project("three", undefined, { subcategoryIds: ["a/y"] }), project("four", undefined, { categoryIds: ["b"], subcategoryIds: ["b/x"] })]);
  for (const search of ["", "two"]) assert.deepEqual(select({ ...clean, search }, model).statistics, { total: 4, technologies: 3, recentlyUpdated: 0, averageAgeYears: 0 });
  const aged = (offset) => catalog([project("young", new Date(instant - 182 * 86400000).toISOString()), project("old", new Date(instant - 183 * 86400000 + offset).toISOString()), project("undated")]);
  assert.deepEqual([0, 1].map((offset) => select({ ...clean, search: "young" }, aged(offset)).statistics.averageAgeYears), [1, 0]);
  assert.deepEqual(selectProjects(model, clean, genericProjectsPolicyV1).statistics, { total: 4, technologies: 3 });
});

test("month subtraction overflows forward and follows the clock's zone", () => {
  const model = catalog([project("a", "2025-03-01T00:00:00Z"), project("b", "2025-02-28T23:59:59Z")]);
  const results = selectProjects(model, clean, portfolioPolicy, { now: "2025-08-29T12:00:00Z", timeZone: "UTC" });
  assert.deepEqual(ids(results), ["a"], "six months before 29 August is 29 February, which 2025 does not have");
  const edge = catalog([project("a", "2025-02-14T21:59:59Z"), project("b", "2025-02-14T22:00:00Z")]);
  assert.deepEqual(ids(selectProjects(edge, clean, portfolioPolicy, { ...clock, timeZone: "Europe/Sofia" })), ["b"]);
});

test("filterProjects equals the engine under the generic policy", () => {
  for (const query of [clean, { ...clean, search: " canvas " }, { ...clean, categoryIds: ["frontend"], tags: ["data", "ui"] }, { ...clean, sortChoiceId: "title" }]) assert.deepEqual(filterProjects(generic, query), selectProjects(generic, query, genericProjectsPolicyV1).projects);
});

test("search matches one field at a time and untrimmed, or any text and trimmed", () => {
  const model = catalog([project("alpha beta")]);
  const count = (search, policy) => selectProjects(model, { ...clean, search }, policy, clock).visibleCount;
  assert.deepEqual([count("beta s", portfolioPolicy), count("beta s", genericProjectsPolicyV1), count(" beta ", portfolioPolicy), count(" beta ", genericProjectsPolicyV1), count("BETA", portfolioPolicy)], [0, 1, 0, 1, 1]);
});

test("a catalog-wide search disables its controls and keeps the stored selection", () => {
  const searching = act(at("/projects?categoryIds=frontend"), { kind: "search", value: "plain" });
  const results = select(searching);
  assert.deepEqual([ids(results), results.disabled, results.dates.displayed], [["plain"], { category: true, subcategory: true, cardTag: true, updated: true }, "all-dates"]);
  assert.deepEqual(results.categories.map(({ id, count, searchCount }) => [id, searchCount, count]), [["frontend", 0, 2], ["backend", 1, 2]]);
  for (const action of [{ kind: "select-category", id: "backend" }, { kind: "select-all-categories" }, { kind: "select-subcategory", id: "backend/api" }, { kind: "select-tag", id: "ui", from: "card" }, { kind: "clear-facet", facet: "category" }, { kind: "set-updated", range: "older" }]) assert.equal(act(searching, action), searching, action.kind);
  assert.deepEqual(ids(select(act(searching, { kind: "search", value: "" }))), ["canvas", "charts"]);
  assert.deepEqual(act(searching, { kind: "select-tag", id: "data", from: "control" }), { search: "plain", categoryIds: [], tags: ["data"], sortChoiceId: "newest" });
});

test("unknown ids and repeated choices return the same query object", () => {
  const query = at("/projects?tags=ui");
  for (const action of [{ kind: "select-category", id: "none" }, { kind: "select-category", id: "__portfolio_missing_category__" }, { kind: "select-subcategory", id: "none" }, { kind: "set-sort", id: "none" }, { kind: "set-updated", range: "none" }, { kind: "select-tag", id: "", from: "control" }, { kind: "select-tag", id: "ui", from: "control" }, { kind: "none" }]) assert.equal(act(query, action), query, JSON.stringify(action));
  assert.deepEqual(act(query, { kind: "select-tag", id: "ui", from: "card" }), clean, "the active card tag switches off");
  const all = act(query, { kind: "select-all-categories" });
  assert.equal(all.allCategories, true);
  assert.equal(act(all, { kind: "select-all-categories" }), all);
  const tagged = act(query, { kind: "select-tagged" });
  assert.deepEqual([tagged.tagged, act(tagged, { kind: "select-tagged" }) === tagged], [true, true]);
});

test("an independent selection changes one facet and toggles its only value", () => {
  const query = at("/work?categoryIds=frontend&tags=ui", generic, genericProjectsPolicyV1);
  const go = (action, from = query) => act(from, action, generic, genericProjectsPolicyV1);
  assert.deepEqual(go({ kind: "select-tag", id: "data", from: "card" }), { ...query, tags: ["data"] });
  assert.deepEqual(go({ kind: "select-category", id: "frontend" }), { ...query, categoryIds: [] });
  assert.deepEqual(go({ kind: "clear-facet", facet: "tag" }), { ...query, tags: [] });
  assert.deepEqual(go({ kind: "clear-all" }, { ...query, search: "x", sortChoiceId: "title" }), { search: "", categoryIds: [], tags: [], sortChoiceId: "title" });
  assert.deepEqual(go({ kind: "select-all-categories" }), { ...query, categoryIds: [] });
  const tagged = go({ kind: "select-tagged" });
  assert.deepEqual([tagged.tagged, go({ kind: "select-tagged" }, tagged).tagged], [true, undefined]);
});

test("a write keeps the path, fragment and unowned pairs, and drops old keys and defaults", () => {
  const write = (url, query) => writeProjectsLocation(four, portfolioPolicy, url, query);
  assert.equal(write("/projects?campaign=a%20b&filter=tag-ui&campaign=c&x#top", { ...clean, tags: ["a,b", "c&d"] }), "/projects?campaign=a%20b&campaign=c&x&tags=a%2Cb&tags=c%26d#top");
  assert.equal(write("/projects?filter=all", clean), "/projects");
  assert.equal(writeProjectsLocation(generic, genericProjectsPolicyV1, "/work?updated=older&filter=x&tags=ui", { ...clean, sortChoiceId: "" }), "/work?updated=older&filter=x", "a policy without dates or old keys owns neither");
  assert.deepEqual(at("/projects?tags=%E0%A4%A&tags=a+b").tags, ["%E0%A4%A", "a b"], "a broken escape is kept as text");
});

test("canonical keys win over old ones, by dimension, even when empty or unknown", () => {
  const query = (search) => { const { sortChoiceId, search: none, ...rest } = at(`/projects?${search}`); return rest; };
  assert.deepEqual(query("filter=category-frontend&categoryIds=missing"), { categoryIds: [], tags: [] });
  assert.deepEqual(query("filter=tag-ui&tagged=false"), { categoryIds: [], tags: [] });
  assert.deepEqual(query("filter=tag-ui&categoryIds=frontend"), { categoryIds: ["frontend"], tags: ["ui"] });
  assert.deepEqual(query("categoryIds="), { categoryIds: [], allCategories: true, tags: [] });
  assert.deepEqual(query("tags=&tagged=true"), { categoryIds: [], tags: [] });
  assert.deepEqual(query("filter=nothing"), { categoryIds: ["__portfolio_missing_category__"], tags: [] });
});

test("a reserved id matches nothing, is reported, and is never offered or named", () => {
  for (const [filter, facet] of [["Unlisted-React", "category"], ["Frontend-Unlisted", "subcategory"]]) {
    const results = select(at(`/projects?filter=${filter}`));
    assert.deepEqual([results.visibleCount, results.unmatchedFacet, results.activeFilters], [0, facet, []]);
    assert.equal([...results.categories, ...results.subcategories].some((choice) => choice.id.startsWith("__")), false);
  }
  const both = select({ ...clean, categoryIds: ["__portfolio_missing_category__"], subcategoryIds: ["__portfolio_missing_subcategory__"] });
  assert.equal(both.unmatchedFacet, "category");
  assert.equal(select({ ...clean, search: "plain", categoryIds: ["__portfolio_missing_category__"] }).unmatchedFacet, undefined);
});

test("S23.18 every query the engine can reach survives its own address", () => {
  const actions = [{ kind: "search", value: "a" }, { kind: "search", value: "" }, { kind: "select-all-categories" }, { kind: "select-category", id: "frontend" }, { kind: "select-subcategory", id: "backend/api" }, { kind: "select-tag", id: "ui", from: "card" }, { kind: "select-tag", id: "data", from: "control" }, { kind: "select-tagged" }, { kind: "clear-facet", facet: "tag" }, { kind: "set-updated", range: "most-recent" }, { kind: "set-updated", range: "all-dates" }, { kind: "set-updated", range: "last-month" }, { kind: "set-sort", id: "title" }, { kind: "clear-all" }];
  for (const [model, policy] of [[four, portfolioPolicy], [generic, genericProjectsPolicyV1], [generic, { ...genericProjectsPolicyV1, defaultSortId: "title", keepExplicitAll: true }]]) {
    const starts = ["", "?filter=all-tags", "?filter=none", "?filter=Frontend-none", "?tags=ui&tags=data&categoryIds=frontend", "?sort=title"].map((search) => at(`/p${search}`, model, policy));
    const seen = new Map(starts.map((query) => [JSON.stringify(query), query]));
    for (let depth = 0, edge = starts; depth < 3; depth++) {
      const next = [];
      for (const query of edge) for (const action of actions) { const result = act(query, action, model, policy); const key = JSON.stringify(result); if (!seen.has(key)) { seen.set(key, result); next.push(result); } }
      edge = next;
    }
    assert.ok(seen.size > 40, `${seen.size} states`);
    for (const query of seen.values()) {
      const again = at(writeProjectsLocation(model, policy, "/p?keep=1#x", query), model, policy);
      assert.deepEqual(again, query);
      const [before, after] = [query, again].map((state) => { const results = select(state, model, policy); return [ids(results), results.dates?.displayed, results.dates?.effective]; });
      assert.deepEqual(after, before);
    }
  }
});

test("S23.14 an unknown policy sort, a reserved id that collides, and dates without a clock are each rejected", () => {
  const run = (policy, given = clock) => () => selectProjects(four, clean, policy, given);
  assert.throws(run({ ...portfolioPolicy, defaultSortId: "oldest" }), invalidPolicy(["defaultSortId"]));
  const legacy = (more) => ({ ...portfolioPolicy, legacy: { ...portfolioPolicy.legacy, ...more } });
  assert.throws(run(legacy({ missingCategoryId: "frontend" })), invalidPolicy(["legacy", "missingCategoryId"]));
  assert.throws(run(legacy({ missingSubcategoryId: "frontend/react" })), invalidPolicy(["legacy", "missingSubcategoryId"]));
  assert.throws(run(legacy({ missingSubcategoryId: portfolioPolicy.legacy.missingCategoryId })), invalidPolicy(["legacy", "missingSubcategoryId"]));
  assert.throws(() => selectProjects(four, clean, portfolioPolicy), invalidPolicy(["dates"]));
  assert.throws(run(portfolioPolicy, { now: "yesterday", timeZone: "UTC" }), invalidPolicy(["dates"]));
  for (const call of [() => at("/projects", four, legacy({ missingCategoryId: "frontend" })), () => act(clean, { kind: "clear-all" }, four, { ...portfolioPolicy, defaultSortId: "oldest" }), () => writeProjectsLocation(four, { ...portfolioPolicy, defaultSortId: "oldest" }, "/", clean)]) assert.throws(call, (error) => error.issues[0].code === "view.invalid_policy");
  assert.equal(run(portfolioPolicy)().visibleCount, 4);
});

test("S23.13 the engine needs no location, timer, clock, locale or ambient zone", async () => {
  // Runs in its own process, because the poison would also break the test runner.
  const source = `
    import { applyProjectsAction, describeProjectAge, genericProjectsPolicyV1, parseProjectsLocation, selectProjects, writeProjectsLocation } from ${JSON.stringify(new URL("../src/index.js", import.meta.url).href)};
    const { portfolioPolicy } = await import(${JSON.stringify(new URL("../fixtures/portfolio/src/adapter.mjs", import.meta.url).href)});
    const model = ${JSON.stringify(four)};
    const refuse = (name) => () => { throw new Error("read " + name); };
    for (const name of ["location", "history", "window", "document", "navigator", "setTimeout", "setInterval", "performance"]) Object.defineProperty(globalThis, name, { get: refuse(name), configurable: true });
    const RealFormat = Intl.DateTimeFormat;
    Intl.DateTimeFormat = function (locale, options) { if (locale === undefined || !options?.timeZone) refuse("the ambient locale or zone")(); return new RealFormat(locale, options); };
    for (const name of ["toLocaleString", "toLocaleLowerCase", "toLocaleUpperCase", "localeCompare"]) if (String.prototype[name]) String.prototype[name] = refuse(name);
    globalThis.Date = new Proxy(Date, { construct: refuse("Date"), apply: refuse("Date"), get: refuse("Date") });
    const query = applyProjectsAction(model, parseProjectsLocation(model, portfolioPolicy, "/projects?filter=tag-ui"), portfolioPolicy, { kind: "set-updated", range: "last-month" });
    const clock = { now: "2025-08-15T12:00:00Z", timeZone: "Europe/Sofia" };
    const results = selectProjects(model, query, portfolioPolicy, clock);
    describeProjectAge("2025-01-01", clock);
    process.stdout.write(JSON.stringify([results.projects.map((project) => project.id), writeProjectsLocation(model, portfolioPolicy, "/projects", query)]));`;
  const { stdout } = await promisify(execFile)(process.execPath, ["--input-type=module", "--eval", source]);
  assert.deepEqual(JSON.parse(stdout), [["z-canvas", "a-portal"], "/projects?tags=ui&updated=last-month"]);
});

test("tag groups count projects, and first appearance breaks ties", () => {
  const model = catalog([project("one", undefined, { tags: ["b", "a", "c"] }), project("two", undefined, { tags: ["a", "c"] }), project("three", undefined, { tags: ["c"] })], { tagChoices: [{ id: "c", label: "See" }] });
  assert.equal(validateProjectsViewModelV1(model).ok, true);
  assert.deepEqual(selectProjects(model, clean, genericProjectsPolicyV1).tags.map(({ label, count, frequency }) => [label, count, frequency]), [["See", 3, "popular"], ["a", 2, "common"], ["b", 1, "rare"]]);
});
