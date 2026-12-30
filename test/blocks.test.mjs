import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import React from "react";
import * as blocks from "../src/blocks.js";
import { ComposedPage, CV, Portfolio, Projects, genericProjectsPolicyV1, parseProjectsLocation } from "../src/index.js";
import { cvModel, homeModel, portfolioPolicy, projectsModel } from "../fixtures/portfolio/src/adapter.mjs";
import { pageModel } from "../fixtures/client-site/src/mapping.mjs";
import { clock, elementsOf, recorded, render, text } from "./composable.mjs";

const snapshot = "baseline/snapshots/portfolio-2026-12-29";
const [catalog, portfolio, cv, payload] = await Promise.all([recorded(`${snapshot}/projects.json`), recorded(`${snapshot}/portfolioData.json`), recorded(`${snapshot}/cvData.json`), recorded("client/payloads/m9-every-kind.json")]);
const cvPage = cvModel(cv, catalog, clock.now);
const home = homeModel(portfolio, catalog, clock.now);
const clientPage = pageModel(payload, (tag) => `/work?tags=${tag}`);
const { roles, education, projects } = clientPage.content;
const role = roles[0];
const card = projects[0];
const minimal = { role: { id: "r", title: "T", organization: "O", period: { display: "2020" }, achievements: [], technologies: [] }, card: { id: "x", title: "X", summary: "S", categoryIds: [], tags: [], technologies: [], links: [] } };

test("P35 the pages and a client use the same block, not a copy of it", () => {
  const { RoleTimeline, RoleEntry, EducationList, EducationEntry, CVSummary, AchievementList, ProjectList, TechOverview, ContributionList, CareerTimeline, Quote, SectionNav, CVHeader, RecentProjects, ProjectCard, Hero, StatGrid, CategoryGrid, TechStack } = blocks;
  const every = (list, element) => { const found = new Set(elementsOf(element, list)); assert.deepEqual(list.filter((block) => !found.has(block)).map((block) => block.name), []); };
  every([CVHeader, SectionNav, CVSummary, TechOverview, RoleTimeline, RoleEntry, ProjectList, ContributionList, CareerTimeline, EducationList, EducationEntry, Quote], React.createElement(CV, { model: cvPage }));
  every([Hero, StatGrid, CategoryGrid, TechStack, RecentProjects, ProjectCard], React.createElement(Portfolio, { model: home }));
  every([Hero, CVSummary, RoleTimeline, RoleEntry, EducationList, EducationEntry, RecentProjects, ProjectCard, AchievementList, TechOverview, ContributionList, CareerTimeline, StatGrid, CategoryGrid, TechStack, Quote], React.createElement(ComposedPage, { model: clientPage, richTextSlots: [{ id: "lead-bio", content: "Bio" }] }));
});

test("S23.31 an entry or card renders alone, without a list around it", () => {
  for (const markup of [render(blocks.RoleEntry, { role }), render(blocks.EducationEntry, { item: education[0] }), render(blocks.ProjectCard, { project: card })]) {
    assert.match(markup, /^<article /);
    assert.doesNotMatch(markup, /szd-portfolio-entries|<section/);
  }
  assert.match(render(blocks.RoleTimeline, { roles: [role] }), /<ul class="szd-portfolio-entries"><li[^>]*><article /);
});

test("P48 left-out content leaves no element, no wrapper and no heading", () => {
  const lists = [[blocks.RoleTimeline, "roles"], [blocks.EducationList, "items"], [blocks.AchievementList, "items"], [blocks.ContributionList, "items"], [blocks.CareerTimeline, "periods"], [blocks.ProjectList, "projects"], [blocks.StatGrid, "items"], [blocks.CategoryGrid, "categories"], [blocks.TechStack, "technologies"], [blocks.RecentProjects, "projects"], [blocks.SectionNav, "items"]];
  for (const [block, field] of lists) assert.equal(render(block, { [field]: [], heading: "H", label: "L", id: "x" }), "", block.name);
  assert.equal(render(blocks.TechOverview, { badges: [], chips: [], heading: "H" }), "");
  assert.equal(render(blocks.RoleEntry, { role: minimal.role }), '<article class="szd-portfolio-entry szd-portfolio-cv-role" data-szd-portfolio-item="r"><h3 class="szd-portfolio-entry-title">T</h3><p class="szd-portfolio-cv-organization">O</p><p class="szd-portfolio-cv-period">2020</p></article>');
  assert.equal(render(blocks.ProjectCard, { project: minimal.card }), '<article class="szd-portfolio-entry szd-portfolio-project" data-szd-portfolio-item="x"><h3 class="szd-portfolio-project-title">X</h3><p class="szd-portfolio-project-summary">S</p></article>');
  assert.equal(render(blocks.EducationEntry, { item: { id: "e", institution: "I", qualification: "Q" } }), '<article class="szd-portfolio-entry szd-portfolio-cv-education" data-szd-portfolio-item="e"><h3 class="szd-portfolio-entry-title">I</h3><p class="szd-portfolio-cv-qualification">Q</p></article>');
});

test("a section heading sets the level of the entries under it", () => {
  const levels = (block, props) => [...render(block, props).matchAll(/<h(\d)/g)].map((match) => Number(match[1]));
  for (const [block, props] of [[blocks.RoleTimeline, { roles: [minimal.role] }], [blocks.EducationList, { items: education.slice(0, 1) }], [blocks.RecentProjects, { projects: [minimal.card] }], [blocks.CategoryGrid, { categories: [{ id: "a", label: "A" }] }]]) {
    assert.deepEqual([levels(block, { ...props, heading: "H" }), levels(block, { ...props, heading: "H", headingLevel: 3 }), levels(block, props), levels(block, { ...props, headingLevel: 4 })], [[2, 3], [3, 4], [2], [4]], block.name);
  }
});

test("the order inside an entry is fixed", () => {
  const order = (markup, names) => { const at = names.map((name) => markup.indexOf(name)); assert.ok(at.every((value, index) => value >= 0 && (index === 0 || value > at[index - 1])), `${names} at ${at}`); };
  const full = { ...minimal.role, location: "Sofia", website: { label: "Site", href: "https://example.test" }, summary: text("Summary"), achievements: [text("Won")], technologies: ["Go"] };
  order(render(blocks.RoleEntry, { role: full }), [">T<", ">O<", ">Site<", ">2020<", ">Sofia<", ">Summary<", ">Won<", ">Go<"]);
  const item = { id: "e", institution: "School", qualification: "Degree", period: "2001", details: "Notes" };
  order(render(blocks.EducationEntry, { item }), ["School</h3>", "Degree<", "2001", "Notes"]);
  order(render(blocks.EducationEntry, { item, titleField: "qualification" }), ["Degree</h3>", "School<", "2001", "Notes"]);
  order(render(blocks.ProjectCard, { project: { ...minimal.card, tags: ["ui"], technologies: ["Go"], links: [{ label: "Open", href: "/x" }] } }), [">X<", ">S<", ">ui<", ">Go<", ">Open<"]);
});

test("S25.2 a period shows its own text exactly, or its dates as before", () => {
  const shown = (period) => /szd-portfolio-cv-period">([^<]*)</.exec(render(blocks.RoleEntry, { role: { ...minimal.role, period } }))[1];
  assert.deepEqual([{ display: "2013–2014" }, { start: "2013", end: "2014", ongoing: false, display: "2013–2014" }, { start: "2013", end: "2014", ongoing: false }, { start: "2013", ongoing: true }].map(shown), ["2013–2014", "2013–2014", "2013 – 2014", "2013 – Present"]);
});

test("S25.1 the CV page shows every part of the recorded CV", () => {
  const markup = render(CV, { model: cvPage });
  const plain = markup.replace(/<[^>]+>/g, "\n").replaceAll("&amp;", "&").replaceAll("&#x27;", "'").replaceAll("&quot;", '"');
  const wanted = [cv.header.phone, ...cv.chips, ...cv.roles.flatMap((item) => [item.title.trim(), item.company]), ...cv.roles.map((item) => item.location).filter(Boolean)];
  assert.deepEqual(wanted.filter((value) => !plain.includes(value)), []);
  for (const part of ["szd-portfolio-cv-focus", "szd-portfolio-badge", "szd-portfolio-cv-impact", "szd-portfolio-cv-year", "szd-portfolio-cv-website", "szd-portfolio-quote", "szd-portfolio-cv-career-focus"]) assert.match(markup, new RegExp(`class="[^"]*${part}`), part);
});

test("S25.3 navigation lists only rendered sections that have a label, and every link has its target", () => {
  const section = (id, more) => ({ kind: "roles", id, heading: id, roles: [minimal.role], ...more });
  const model = { version: 1, header: { name: "N", contact: [] }, navigation: { label: "Sections", backToTop: { label: "Up", targetId: "top" } }, sections: [section("shown", { navigationLabel: "Shown" }), section("silent"), section("empty", { navigationLabel: "Empty", roles: [] })] };
  const markup = render(CV, { model });
  const targets = [...markup.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(targets, ["shown", "top"]);
  for (const target of targets) assert.equal(markup.split(`id="${target}"`).length, 2, target);
  assert.doesNotMatch(markup, /Empty|empty/);
});

test("S25.4 markup in plain text stays text, and rich text comes only from a named slot", () => {
  const danger = "<img src=x onerror=1>";
  const model = { version: 1, header: { name: danger, contact: [] }, sections: [{ kind: "summary", id: "a", heading: danger, body: text(danger) }, { kind: "quote", id: "b", body: { kind: "rich-text-slot", slotId: "q" } }] };
  const markup = render(CV, { model, richTextSlots: [{ id: "q", content: React.createElement("em", null, "said") }, { id: "other", content: "unused" }] });
  assert.doesNotMatch(markup, /<img|unused/);
  assert.match(markup, /<em>said<\/em>/);
});

test("a tag is a button when it can be chosen, a link when it has one, and text otherwise", () => {
  const project = { ...minimal.card, tags: ["ui", "data"], tagLinks: [{ label: "ui", href: "/work?tags=ui" }] };
  const chosen = render(blocks.ProjectCard, { project, onTagSelect: () => {}, activeTags: ["data"], tagLabels: { ui: "UI" } });
  assert.deepEqual([...chosen.matchAll(/aria-pressed="(\w+)"[^>]*>([^<]+)</g)].map((match) => match.slice(1)), [["false", "UI"], ["true", "data"]]);
  assert.doesNotMatch(chosen, /<a /);
  const linked = render(blocks.ProjectCard, { project });
  assert.match(linked, /<a [^>]*href="\/work\?tags=ui">ui<\/a>/);
  assert.match(linked, /<li>data<\/li>/);
  assert.match(render(blocks.ProjectCard, { project, onTagSelect: () => {}, tagsDisabled: true }), /<button[^>]* disabled=""/);
  assert.match(render(blocks.ProjectCard, { project, age: { label: "Today", recent: true } }), /Today<\/span><span class="szd-portfolio-project-recent">Recent/);
});

test("tags collapse only when asked", () => {
  const project = { ...minimal.card, tags: ["a", "b", "c"] };
  const count = (props) => (render(blocks.ProjectCard, { project, ...props }).match(/<li>/g) ?? []).length;
  assert.deepEqual([count({}), count({ collapsedTagCount: 2 }), count({ collapsedTagCount: 2, expanded: true }), count({ collapsedTagCount: 3 })], [3, 2, 3, 3]);
  assert.match(render(blocks.ProjectCard, { project, collapsedTagCount: 2 }), /<li class="szd-portfolio-more-tags">\+1<\/li><\/ul>/);
  assert.doesNotMatch(render(blocks.ProjectCard, { project, collapsedTagCount: 2, expanded: true }) + render(blocks.ProjectCard, { project }), /more-tags/);
  assert.match(render(blocks.ProjectCard, { project, collapsedTagCount: 2 }), /aria-expanded="false" aria-label="View more: [^"]+">View more</);
  assert.match(render(blocks.ProjectCard, { project, collapsedTagCount: 3 }), /View more/, "the host may also shorten the summary");
  assert.doesNotMatch(render(blocks.ProjectCard, { project }), /View more|project-footer/);
  assert.match(render(blocks.ProjectCard, { project, collapsedTagCount: 2, age: { label: "Today" } }), /<div class="szd-portfolio-project-footer"><p class="szd-portfolio-project-age">.*<\/p><button.*<\/button><\/div><\/article>$/);
});

test("sub-technologies can be reached without hovering", () => {
  const technology = { id: "t", label: "ORM", subTechnologies: ["Dapper"] };
  assert.match(render(blocks.TechStack, { technologies: [technology] }), /tabindex="0"/);
  assert.match(render(blocks.TechStack, { technologies: [{ ...technology, subTechnologies: ["Dapper", "TypeORM"] }] }), /<p class="szd-portfolio-technology-more-title" aria-hidden="true">ORM<\/p><ul class="szd-portfolio-technology-names"><li>Dapper<\/li><li>TypeORM<\/li><\/ul>/);
  assert.doesNotMatch(render(blocks.TechStack, { technologies: [{ ...technology, link: { label: "ORM", href: "/x" } }] }), /tabindex/, "a linked one is focusable already");
  assert.doesNotMatch(render(blocks.TechStack, { technologies: [{ ...technology, subTechnologies: [] }] }), /tabindex|▼/);
});

test("the controlled Projects page shows the engine's results and reports what was chosen", () => {
  const model = projectsModel(catalog);
  const page = (url, more) => render(Projects, { model, query: parseProjectsLocation(model, portfolioPolicy, url), policy: portfolioPolicy, clock, onAction: () => {}, showSort: false, showClearAll: false, ...more });
  const several = page("/projects?tags=React&tags=Angular");
  assert.match(several, /<option value="several" disabled="" hidden="" selected="">Multiple<\/option>/);
  assert.match(several, /szd-portfolio-active-filters"><span>Active filters<\/span><ul><li>React<\/li><li>Angular<\/li>/);
  assert.match(page("/projects?filter=none"), /No projects found/);
  assert.doesNotMatch(page("/projects?filter=none"), /szd-portfolio-project-grid/);
  assert.match(page("/projects?filter=Frontend-none"), /Projects: 0<\/h3><\/div><ul class="szd-portfolio-project-grid"><\/ul>/);
  const quiet = { ...model, projects: model.projects.map(({ updatedAt, ...project }) => project) };
  const asked = page("/projects?updated=last-month", { model: quiet });
  assert.match(asked, /<option value="last-month" disabled="" hidden="" selected="">Last Month \(0\)<\/option><option value="all-dates">/, "a range nobody is offered is still named when an address asks for it");
  assert.match(page("/projects?search=docker"), /Updated<\/span><select disabled=""/);
  assert.doesNotMatch(page("/projects"), /Clear all|szd-portfolio-filter-sort/);
  const generic = render(Projects, { model, query: parseProjectsLocation(model, genericProjectsPolicyV1, "/work"), onAction: () => {} });
  assert.match(generic, /Clear all/);
  assert.doesNotMatch(generic, /szd-portfolio-filter-updated/);
});

/** The props of the first element of a type, after calling the components above it. */
function propsOf(element, type) {
  if (Array.isArray(element)) { for (const child of element) { const found = propsOf(child, type); if (found) return found; } return undefined; }
  if (element === null || typeof element !== "object") return undefined;
  if (element.type === type) return element.props;
  return typeof element.type === "function" ? propsOf(element.type(element.props), type) : propsOf(element.props?.children, type);
}

test("the filter bar and search box report actions and nothing else", () => {
  const actions = [];
  const onAction = (action) => actions.push(action);
  const choice = (id, selected = false) => ({ id, label: id, count: 1, selected });
  const results = { categories: [choice("all")], subcategories: [{ ...choice("several"), categoryId: "all" }], tags: [choice("ui")], tagged: { count: 1, selected: false }, activeFilters: [], disabled: {}, totalCount: 1, visibleCount: 1, dates: { displayed: "older", choices: [{ id: "older", label: "Older", count: 1 }] } };
  const sort = { value: "newest", choices: [{ id: "newest", label: "New" }] };
  for (const [control, value] of [["category", "id:all"], ["category", "all"], ["subcategory", "id:several"], ["tag", "id:ui"], ["updated", "older"], ["sort", "newest"]]) propsOf(blocks.FilterBar({ results, onAction, sort, controls: [control] }), "select").onChange({ target: { value } });
  propsOf(blocks.FilterBar({ results, onAction, controls: ["clear-all"] }), "button").onClick();
  assert.deepEqual(actions, [{ kind: "select-category", id: "all" }, { kind: "clear-facet", facet: "category" }, { kind: "select-subcategory", id: "several" }, { kind: "select-tag", id: "ui", from: "control" }, { kind: "set-updated", range: "older" }, { kind: "set-sort", id: "newest" }, { kind: "clear-all" }]);
  const values = [];
  const box = blocks.SearchBox({ value: "a", label: "Search", clearLabel: "Clear", onChange: (value) => values.push(value) });
  propsOf(box, "input").onChange({ target: { value: "ab" } });
  let focused = false;
  propsOf(box, "button").onClick({ currentTarget: { parentElement: { querySelector: (name) => ({ focus: () => { focused = name === "input"; } }) } } });
  assert.deepEqual(values, ["ab", ""]);
  assert.ok(focused, "the box takes the focus from the button that goes away");
});

test("S23.33 the composed page follows its layout exactly and refuses anything it cannot render", () => {
  const slots = [{ id: "lead-bio", content: "Bio" }];
  const page = (layout, more) => render(ComposedPage, { model: { ...clientPage, layout: { version: 1, sections: layout } }, richTextSlots: slots, ...more });
  const markup = page([{ kind: "projects", id: "b", heading: "Second", itemIds: [projects[1].id, projects[0].id] }, { kind: "roles", id: "a", itemIds: [roles[1].id] }], { sectionIdPrefix: "client-" });
  assert.match(markup, /^<div class="szd-portfolio-composed-page"><section id="client-b"/);
  assert.deepEqual([...markup.matchAll(/data-szd-portfolio-item="([^"]+)"/g)].map((match) => match[1]), [projects[1].id, projects[0].id, roles[1].id]);
  assert.deepEqual([...markup.matchAll(/<section id="([^"]+)"/g)].map((match) => match[1]), ["client-b", "client-a"]);
  assert.doesNotMatch(markup, /<main|<h1/);
  assert.throws(() => page([{ kind: "gallery", id: "x" }]), (error) => error.code === "view.validation_failed" && error.modelKind === "composed-page" && error.issues[0].code === "view.unknown_section");
  const rich = { ...clientPage, content: { ...clientPage.content, roles: [{ ...minimal.role, summary: { kind: "rich-text-slot", slotId: "gone" } }], summary: { kind: "rich-text-slot", slotId: "gone" } } };
  const missing = (sections) => () => render(ComposedPage, { model: { ...rich, layout: { version: 1, sections } }, richTextSlots: slots });
  assert.throws(missing([{ kind: "roles", id: "a" }, { kind: "summary", id: "b" }]), (error) => { assert.deepEqual(error.issues.map((item) => [item.code, item.path]), [["view.unknown_rich_text_slot", ["content", "roles", 0, "summary", "slotId"]], ["view.unknown_rich_text_slot", ["content", "summary", "slotId"]]]); return true; });
  assert.doesNotThrow(missing([{ kind: "projects", id: "a" }]), "content that is not shown needs no slot");
});

test("every class, custom property and attribute of the blocks is in the package's namespace", async () => {
  const pages = [render(CV, { model: cvPage }), render(Portfolio, { model: home, renderIcon: (icon) => icon }), render(ComposedPage, { model: clientPage, richTextSlots: [{ id: "lead-bio", content: "Bio" }] })];
  for (const markup of pages) {
    for (const [, value] of markup.matchAll(/ class="([^"]*)"/g)) for (const name of value.split(" ")) assert.match(name, /^szd-portfolio-/);
    for (const [, name] of markup.matchAll(/ (data-[a-z-]+)=/g)) assert.match(name, /^data-szd-portfolio-/);
  }
  const css = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.match(css, /@media \(hover: none\) \{\s*\.szd-portfolio-technology-more \{\s*display: block/);
  assert.match(css, /\.szd-portfolio-technology:focus-within \.szd-portfolio-technology-more \{\s*display: block/);
});

test("S24.2 ThemeToggle shows the theme it is given and asks for the other one", () => {
  const labels = { light: "Light theme", dark: "Dark theme" };
  assert.equal(render(blocks.ThemeToggle, { value: "dark", labels, onChange() {} }), '<button type="button" class="szd-portfolio-theme-toggle" data-szd-portfolio-theme="dark"><span>Dark theme</span></button>');
  assert.equal(render(blocks.ThemeToggle, { value: "light", labels, onChange() {}, id: "t", className: "mine" }), '<button type="button" id="t" class="szd-portfolio-theme-toggle mine" data-szd-portfolio-theme="light"><span>Light theme</span></button>');
  const asked = [];
  for (const value of ["light", "dark", "dark"]) blocks.ThemeToggle({ value, labels, onChange: (next) => asked.push(next) }).props.onClick();
  assert.deepEqual(asked, ["dark", "light", "light"], "it holds no value of its own");
});

test("S24.4 TextSizeControl can be one button that moves through the sizes and round again", () => {
  const model = { version: 1, label: "Text size", defaultChoiceId: "m", choices: [{ id: "s", label: "Small", scaleToken: "a" }, { id: "m", label: "Medium", scaleToken: "b" }, { id: "l", label: "Large", scaleToken: "c" }] };
  const show = (value) => render(blocks.TextSizeControl, { model, value, onChange() {}, presentation: "cycle" });
  assert.equal(show("m"), '<button type="button" class="szd-portfolio-text-size-cycle" data-szd-portfolio-text-size-value="m"><span>Text size: Medium</span></button>');
  assert.equal(show("gone"), '<button type="button" class="szd-portfolio-text-size-cycle"><span>Text size</span></button>');
  const after = (value) => { let asked; blocks.TextSizeControl({ model, value, onChange: (next) => { asked = next; }, presentation: "cycle" }).props.onClick(); return asked; };
  assert.deepEqual(["s", "m", "l", "gone"].map(after), ["m", "l", "s", "s"]);
  assert.equal(render(blocks.TextSizeControl, { model, value: "m", onChange() {}, presentation: "choices" }), render(blocks.TextSizeControl, { model, value: "m", onChange() {} }), "the default is unchanged");
  assert.throws(() => blocks.TextSizeControl({ model: {}, value: "m", onChange() {}, presentation: "cycle" }), { code: "view.validation_failed" });
});

const smallCatalog = () => ({
  version: 1, heading: "Projects", categories: [{ id: "a", label: "A" }], subcategories: [{ id: "a/x", label: "X", categoryId: "a" }],
  dateChoices: [{ id: "most-recent", label: "Most Recent" }, { id: "all-dates", label: "All Time" }], sortChoices: [{ id: "newest", label: "Newest" }],
  projects: [["one", ["often", "twice", "once"]], ["two", ["often", "twice"]], ["three", ["often"]]].map(([id, tags], index) => ({ id, title: id, summary: "s", categoryIds: ["a"], subcategoryIds: ["a/x"], tags, technologies: [], links: [], updatedAt: `2025-0${index + 5}-01T00:00:00.000Z` })),
});
const clockedPolicy = { ...genericProjectsPolicyV1, defaultSortId: "newest", dates: { cleanDefault: "most-recent", narrowedDefault: "all-dates", namedTagsIgnoreCutoff: true } };
const cleanQuery = { search: "", categoryIds: [], tags: [], sortChoiceId: "newest" };
const projectsPage = (more) => render(Projects, { model: smallCatalog(), query: cleanQuery, policy: clockedPolicy, clock: { now: "2025-08-15T12:00:00Z", timeZone: "UTC" }, onAction() {}, ...more });

test("S26.4 the tag choices are grouped by how many projects carry them, and an empty group is left out", () => {
  const groups = (markup) => [...markup.matchAll(/<optgroup label="([^"]+)">(.*?)<\/optgroup>/g)].map(([, label, inner]) => [label, [...inner.matchAll(/<option[^>]*>([^<]+)/g)].map((match) => match[1])]);
  assert.deepEqual(groups(projectsPage({ labels: { rare: "Less common" } })), [["Popular", ["often (3)"]], ["Common", ["twice (2)"]], ["Less common", ["once (1)"]]]);
  const model = smallCatalog();
  assert.deepEqual(groups(projectsPage({ model: { ...model, projects: model.projects.slice(1) } })).map(([label]) => label), ["Common", "Rare"]);
});

test("S26.6 the statistics show the whole catalog, and leave out what the model or a missing clock can't give", () => {
  const figures = (markup) => [...markup.matchAll(/statistic-value">([^<]+)<\/p><p class="szd-portfolio-statistic-label">([^<]+)/g)].map((match) => `${match[2]} ${match[1]}`);
  const all = ["Total 3", "Recently updated 3", "Technology 1", "Average age 0y"];
  assert.deepEqual(figures(projectsPage()), all);
  assert.deepEqual(figures(projectsPage({ query: { ...cleanQuery, search: "one" } })), all, "a search does not change them");
  assert.deepEqual(figures(projectsPage({ clock: undefined, policy: { ...clockedPolicy, dates: undefined } })), ["Total 3", "Technology 1"]);
  const { subcategories, ...model } = smallCatalog();
  assert.deepEqual(figures(projectsPage({ model: { ...model, projects: model.projects.map(({ subcategoryIds, ...project }) => project) } })), ["Total 3", "Recently updated 3", "Average age 0y"]);
});

test("S26.13 Back to Filters stands where the results end", () => {
  const calls = [];
  const resultsNavigation = { backToFiltersLabel: "Back", onShowResults: () => calls.push("results"), onBackToFilters: () => calls.push("filters") };
  const back = /class="szd-portfolio-back-to-filters">Back</g;
  const places = (markup) => [...markup.matchAll(back)].length;
  assert.equal(places(projectsPage()), 0, "a host without scrolling has no button");
  const listed = projectsPage({ resultsNavigation });
  assert.equal(places(listed), 1);
  assert.ok(listed.indexOf("back-to-filters") > listed.indexOf("</ul></article>") && listed.endsWith("Back</button></section>"), "after the cards");
  const empty = projectsPage({ resultsNavigation, query: { ...cleanQuery, search: "nothing" } });
  assert.equal(places(empty), 1);
  assert.match(empty, /results-hint">[^<]*<\/p><button type="button" class="szd-portfolio-back-to-filters">Back<\/button><\/div>/, "inside the empty message");
  propsOf(blocks.ResultsHeader({ visibleCount: 0, totalCount: 1, backToFilters: { label: "Back", onClick: resultsNavigation.onBackToFilters } }), "button").onClick();
  assert.deepEqual(calls, ["filters"]);
});

test("S26.1 the new Projects blocks show what they are given", () => {
  assert.equal(render(blocks.ProjectHeader, { title: "Work", subtitle: "Signs" }), '<header class="szd-portfolio-project-header"><h1 class="szd-portfolio-entry-title szd-portfolio-title">Work</h1><p class="szd-portfolio-summary">Signs</p></header>');
  assert.doesNotMatch(render(blocks.ProjectHeader, { title: "Work", headingLevel: 2 }), /<p|<h1/);
  assert.equal(render(blocks.ProjectStats, { items: [] }), "");
  assert.match(render(blocks.ProjectStats, { items: [{ id: "a", label: "Total", value: "3" }], className: "mine" }), /^<section class="szd-portfolio-section szd-portfolio-project-stats mine">/);
});
