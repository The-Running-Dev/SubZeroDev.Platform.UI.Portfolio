import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { validateComposedPageViewModelV1, validateCVViewModelV1, validatePortfolioViewModelV1, validateProjectsViewModelV1 } from "../src/index.js";
import { clone, recorded, text } from "./composable.mjs";

const link = (label = "L") => ({ label, href: "/work" });
const role = { id: "r", title: "T", organization: "O", period: { start: "2020", end: "2021", ongoing: false, display: "2020–2021" }, location: "Sofia", website: link(), summary: text("S"), achievements: [text("A")], technologies: ["C#"], technologyLinks: [link("C#")] };
const education = { id: "e", institution: "I", qualification: "Q", period: "2001", details: "D" };
const badge = { id: "b", label: "B", imageUrl: "https://example.test/b.svg" };
const contribution = { id: "c", title: "C", link: link(), description: text("D"), impact: "1k", technologies: ["C#"], technologyLinks: [link("C#")] };
const careerPeriod = { id: "p", period: { display: "2010s" }, label: "Era", focus: "F", projects: ["One"] };
const statistic = { id: "s", label: "S", value: "1" };
const category = { id: "a", label: "A", count: 1, iconKey: "k", description: "D", link: link() };
const technology = { id: "t", label: "T", iconKey: "k", link: link(), categoryLabel: "A", subTechnologies: ["U"] };
const project = { id: "x", title: "X", summary: "S", categoryIds: ["a"], subcategoryIds: ["a/x"], tags: ["ui"], tagLinks: [link("ui")], technologies: [], updatedAt: "2025-01-31", links: [link()] };

const portfolio = { version: 1, header: { title: "T", summary: "S" }, statistics: [statistic], categories: [category], technologies: [technology], recentProjects: [project] };
const projects = { version: 1, heading: "P", categories: [{ id: "a", label: "A" }], subcategories: [{ id: "a/x", label: "X", categoryId: "a" }], tagChoices: [{ id: "ui", label: "UI" }], dateChoices: [{ id: "older", label: "Older" }], sortChoices: [{ id: "newest", label: "New" }], projects: [project] };
const cv = {
  version: 1, header: { name: "N", headline: "H", focus: ["F"], contact: [{ label: "Phone" }] }, navigation: { label: "Sections", backToTop: { label: "Top", targetId: "top" } },
  sections: [
    { kind: "summary", id: "s1", heading: "H", navigationLabel: "N", body: text("B") }, { kind: "roles", id: "s2", heading: "H", roles: [role] },
    { kind: "projects", id: "s3", heading: "H", projects: [{ id: "p", name: "P", year: "2020", summary: text("S"), technologies: ["C#"], technologyLinks: [link("C#")], link: link() }] },
    { kind: "education", id: "s4", heading: "H", items: [education], titleField: "qualification" }, { kind: "achievements", id: "s5", heading: "H", items: [text("A")] },
    { kind: "tech-overview", id: "s6", heading: "H", badges: [badge], chips: ["C"] }, { kind: "contributions", id: "s7", heading: "H", items: [contribution] },
    { kind: "career-timeline", id: "s8", heading: "H", periods: [careerPeriod] }, { kind: "quote", id: "s9", body: text("Q") },
  ],
};
const composed = {
  version: 1,
  content: {
    hero: { title: "T", summary: "S" }, summary: text("S"), quote: { kind: "rich-text-slot", slotId: "q" }, roles: [role, { ...role, id: "r2" }], education: [education], projects: [project], contributions: [contribution], careerPeriods: [careerPeriod],
    achievements: [{ id: "w", body: text("W") }], techOverview: { badges: [badge], chips: [{ id: "chip", label: "C" }] }, statistics: [statistic], categories: [category], technologies: [technology],
  },
  layout: {
    version: 1,
    sections: [
      { kind: "hero", id: "intro" }, { kind: "summary", id: "about", heading: "H" }, { kind: "roles", id: "work", heading: "H", itemIds: ["r2", "r"] }, { kind: "roles", id: "again" }, { kind: "education", id: "study", itemIds: ["e"], titleField: "qualification" },
      { kind: "projects", id: "projects", itemIds: ["x"] }, { kind: "contributions", id: "open", itemIds: ["c"] }, { kind: "career-timeline", id: "eras", itemIds: ["p"] }, { kind: "achievements", id: "wins", itemIds: ["w"] },
      { kind: "tech-overview", id: "tech", itemIds: ["chip", "b"] }, { kind: "statistics", id: "numbers", itemIds: ["s"] }, { kind: "categories", id: "fields", itemIds: ["a"] }, { kind: "technologies", id: "tools", itemIds: ["t"] }, { kind: "quote", id: "quote" },
    ],
  },
};
const models = { portfolio: [validatePortfolioViewModelV1, portfolio], projects: [validateProjectsViewModelV1, projects], cv: [validateCVViewModelV1, cv], composed: [validateComposedPageViewModelV1, composed] };

const REMOVE = Symbol("remove");
function changed(model, path, value) {
  const copy = clone(model);
  const last = path.at(-1);
  const parent = path.slice(0, -1).reduce((at, key) => at[key], copy);
  if (value === REMOVE) delete parent[last]; else parent[last] = value;
  return copy;
}
// Each line breaks one thing in a valid model: where, the value put there, the code, and the reported path when it differs.
const required = "view.required_string", object = "view.expected_object", array = "view.expected_array", unknown = "view.unknown_field", badLink = "view.invalid_link", duplicate = "view.duplicate_id";
const s = (index, ...rest) => ["sections", index, ...rest];
const c = (...rest) => ["content", ...rest];
const l = (index, ...rest) => ["layout", "sections", index, ...rest];
const broken = {
  portfolio: [
    [["categories", 0, "iconKey"], "", required], [["categories", 0, "description"], 1, required], [["categories", 0, "link"], "x", object], [["categories", 0, "link", "href"], "//x", badLink], [["categories", 0, "colour"], 1, unknown], [["categories", 0, "count"], NaN, "view.non_finite_number"],
    [["technologies", 0, "categoryLabel"], "", required], [["technologies", 0, "subTechnologies"], "U", array], [["technologies", 0, "subTechnologies", 0], "", required], [["technologies", 0, "link", "href"], "x", badLink],
    [["recentProjects", 0, "subcategoryIds"], "a", array], [["recentProjects", 0, "subcategoryIds", 0], "", required], [["recentProjects", 0, "tagLinks"], {}, array], [["recentProjects", 0, "tagLinks", 0], "ui", object], [["recentProjects", 0, "tagLinks", 0, "label"], "other", "view.unknown_tag"], [["recentProjects", 0, "tagLinks", 1], link("ui"), "view.duplicate_tag_link", ["recentProjects", 0, "tagLinks", 1, "label"]],
    ...["2025-02-30", "2025-13-01", "31.01.2025", "2025-01-31T10:00:00", "2025-01-31T25:00:00Z", "", 5].map((date) => [["recentProjects", 0, "updatedAt"], date, "view.invalid_instant"]),
  ],
  projects: [
    [["subcategories"], {}, array, undefined, true], [["subcategories", 0], 1, object, undefined, true], [["subcategories", 0, "label"], "", required], [["subcategories", 0, "categoryId"], "z", "view.unknown_category"], [["subcategories", 0, "categoryId"], REMOVE, required], [["subcategories", 0, "more"], 1, unknown], [["subcategories", 1], { id: "a/x", label: "X", categoryId: "a" }, duplicate, ["subcategories", 1, "id"]],
    [["subcategories"], REMOVE, "view.unknown_subcategory", ["projects", 0, "subcategoryIds", 0]], [["projects", 0, "subcategoryIds", 0], "a/y", "view.unknown_subcategory"], [["projects", 0, "categoryIds", 0], "z", "view.unknown_category"],
    [["tagChoices"], "ui", array], [["tagChoices", 0, "label"], "", required], [["tagChoices", 0, "x"], 1, unknown], [["dateChoices"], {}, array], [["dateChoices", 0, "id"], "ever", "view.unknown_date_choice"], [["dateChoices", 0, "label"], "", required], [["dateChoices", 0, "x"], 1, unknown],
  ],
  cv: [
    [["header", "focus"], "F", array], [["header", "focus", 0], "", required], [["navigation"], "N", object], [["navigation", "label"], "", required], [["navigation", "x"], 1, unknown], [["navigation", "backToTop"], "top", object], [["navigation", "backToTop", "label"], "", required], [["navigation", "backToTop", "targetId"], REMOVE, required], [["navigation", "backToTop", "x"], 1, unknown],
    [s(0, "navigationLabel"), "", required], [s(8, "heading"), "H", unknown], [s(8, "navigationLabel"), "H", unknown], [s(8, "body"), "Q", "view.invalid_text"], [s(8, "kind"), "toString", "view.invalid_section", undefined, true],
    [s(1, "roles", 0, "location"), "", required], [s(1, "roles", 0, "website"), "x", object], [s(1, "roles", 0, "website", "href"), "x", badLink], [s(1, "roles", 0, "technologyLinks", 0, "label"), "Go", "view.unknown_tag"], [s(1, "roles", 0, "technologyLinks", 1), link("C#"), "view.duplicate_tag_link", s(1, "roles", 0, "technologyLinks", 1, "label")],
    [s(1, "roles", 0, "period"), { display: "" }, required, s(1, "roles", 0, "period", "display")], [s(1, "roles", 0, "period"), {}, required, s(1, "roles", 0, "period", "start"), true], [s(1, "roles", 0, "period"), "2020", object], [s(1, "roles", 0, "period", "ongoing"), true, "view.inconsistent_period", s(1, "roles", 0, "period", "end")], [s(1, "roles", 0, "period"), { display: "D", x: 1 }, unknown, s(1, "roles", 0, "period", "x"), true],
    [s(2, "projects", 0, "year"), "", required], [s(2, "projects", 0, "technologyLinks"), {}, array], [s(3, "items", 0, "details"), "", required], [s(3, "titleField"), "school", "view.unknown_choice"],
    [s(5, "badges"), {}, array], [s(5, "badges", 0, "label"), "", required], ...["javascript:x", "data:image/png;base64,x", "//x/y.svg", "b.svg", "", 1].map((url) => [s(5, "badges", 0, "imageUrl"), url, "view.invalid_image"]), [s(5, "badges", 0, "x"), 1, unknown], [s(5, "chips"), "C", array], [s(5, "chips", 0), "", required],
    [s(6, "items"), {}, array], [s(6, "items", 0, "title"), "", required], [s(6, "items", 0, "link", "href"), "x", badLink], [s(6, "items", 0, "description"), "D", "view.invalid_text"], [s(6, "items", 0, "impact"), "", required], [s(6, "items", 0, "technologies"), "C#", array, undefined, true], [s(6, "items", 0, "x"), 1, unknown],
    [s(7, "periods"), {}, array], [s(7, "periods", 0, "period"), {}, required, s(7, "periods", 0, "period", "start"), true], [s(7, "periods", 0, "label"), "", required], [s(7, "periods", 0, "focus"), "", required], [s(7, "periods", 0, "projects"), "One", array], [s(7, "periods", 0, "x"), 1, unknown], [s(7, "x"), 1, unknown],
  ],
  composed: [
    [["version"], 2, "view.unsupported_version"], [["x"], 1, unknown], [["content"], [], object], [["layout"], "x", object], [["layout", "version"], REMOVE, "view.unsupported_version"], [["layout", "version"], 2, "view.unsupported_version"], [["layout", "x"], 1, unknown], [["layout", "sections"], {}, array], [["layout", "sections"], [], "view.empty_selection"],
    [l(1), "about", object], [l(1, "id"), "", required], [l(1, "id"), "intro", duplicate], ...["About", "a b", "a_b", "é"].map((id) => [l(1, "id"), id, "view.invalid_section_id"]), [l(1, "kind"), "gallery", "view.unknown_section"], [l(1, "kind"), "toString", "view.unknown_section"], [l(1, "className"), "wide", unknown], [l(1, "heading"), "", required], [l(1, "itemIds"), ["s"], unknown], [l(0, "heading"), "H", unknown], [l(13, "heading"), "H", unknown],
    [l(1), { kind: "hero", id: "about" }, "view.duplicate_hero", l(1, "kind")], [l(0), { kind: "summary", id: "intro" }, "view.misplaced_hero", l(4, "kind"), "move"],
    [l(2, "itemIds"), "r", array], [l(2, "itemIds"), [], "view.empty_selection"], [l(2, "itemIds", 0), "", required], [l(2, "itemIds", 0), "none", "view.unknown_item"], [l(2, "itemIds", 1), "r2", "view.duplicate_item"], [l(4, "titleField"), "school", "view.unknown_choice"], [l(2, "titleField"), "institution", unknown],
    ...Object.entries({ hero: 0, summary: 1, education: 4, projects: 5, contributions: 6, careerPeriods: 7, achievements: 8, techOverview: 9, statistics: 10, categories: 11, technologies: 12, quote: 13 }).map(([field, index]) => [c(field), REMOVE, "view.missing_content", l(index, "kind")]),
    [c("hero"), "T", object], [c("hero", "title"), "", required], [c("hero", "summary"), "", required], [c("hero", "x"), 1, unknown], [c("x"), 1, unknown], [c("summary"), "S", "view.invalid_text"], [c("quote", "slotId"), "", required],
    [c("roles", 1, "id"), "r", duplicate, undefined, true], [c("roles", 0, "title"), "", required], [c("education", 0, "institution"), "", required], [c("projects", 0, "links", 0, "href"), "//x", badLink], [c("projects", 0, "categoryIds", 0), "z", "view.unknown_category"], [c("contributions", 0, "title"), "", required], [c("careerPeriods", 0, "focus"), "", required],
    [c("achievements", 0, "body"), "W", "view.invalid_text"], [c("achievements", 0, "x"), 1, unknown], [c("techOverview"), [], object, undefined, true], [c("techOverview", "badges", 0, "imageUrl"), "x", "view.invalid_image"], [c("techOverview", "chips", 0, "id"), "b", duplicate, undefined, true], [c("techOverview", "chips", 0, "x"), 1, unknown], [c("techOverview", "x"), 1, unknown],
    [c("statistics", 0, "value"), "", required], [c("categories", 0, "label"), "", required], [c("technologies", 0, "subTechnologies"), "U", array],
  ],
};

for (const [name, [validate, model]] of Object.entries(models)) {
  test(`${name}: every new field is accepted, and each of ${broken[name].length} single faults is rejected where it is`, () => {
    assert.deepEqual(validate(model), { ok: true, value: model });
    for (const [path, value, code, reported = path, cascades] of broken[name]) {
      let input = changed(model, path, value);
      if (cascades === "move") input = { ...input, layout: { version: 1, sections: [...composed.layout.sections.slice(1, 5), composed.layout.sections[0]] } };
      const result = validate(input);
      assert.equal(result.ok, false, `${path.join(".")} = ${JSON.stringify(value)} was accepted`);
      const found = result.issues.map((item) => [item.code, item.path]);
      if (cascades) assert.ok(found.some((item) => JSON.stringify(item) === JSON.stringify([code, reported])), `${path.join(".")}: ${JSON.stringify(found)}`);
      else assert.deepEqual(found, [[code, reported]], `${path.join(".")} = ${JSON.stringify(value)}`);
    }
  });
}

test("every rejection the validators can give has a case", async () => {
  const source = await readFile(new URL("../src/validation.js", import.meta.url), "utf8");
  const shared = source.slice(0, source.indexOf("export function validateSiteChromeViewModelV1"));
  const codes = new Set([...shared.matchAll(/"(view\.[a-z_]+)"/g)].map((match) => match[1]));
  codes.delete("view.validation_failed");
  const older = new Set(["view.expected_boolean", "view.invalid_link_target", "view.unknown_sort_choice"]);
  const covered = new Set(Object.values(broken).flat().map(([, , code]) => code));
  assert.deepEqual([...codes].filter((code) => !covered.has(code) && !older.has(code)), []);
});

test("composed page: optional pieces may be left out, content may go unlisted, and empty lists are valid", () => {
  const { content } = composed;
  const page = (part, sections) => validateComposedPageViewModelV1({ version: 1, content: part, layout: { version: 1, sections } });
  assert.equal(page(content, [{ kind: "roles", id: "work" }]).ok, true);
  assert.equal(page({ roles: [] }, [{ kind: "roles", id: "work", heading: "Work" }]).ok, true);
  assert.equal(page({ projects: [project] }, [{ kind: "projects", id: "p" }]).ok, true, "category ids are not checked without a category list");
  assert.equal(page({ hero: content.hero }, [{ kind: "hero", id: "0-a" }]).ok, true);
  assert.deepEqual([null, undefined, [], "x"].map((input) => validateComposedPageViewModelV1(input).issues[0].code), Array(4).fill("view.expected_object"));
});

test("S23.30 every recorded client payload gives the recorded verdict", async () => {
  const { pageModel } = await import("../fixtures/client-site/src/mapping.mjs");
  for (const run of (await recorded("expected/composition/M6.json")).runs) {
    const result = validateComposedPageViewModelV1(pageModel(await recorded(`client/payloads/${run.inputs[0].name}`), (tag) => `/work?tags=${tag}`));
    assert.deepEqual((result.issues ?? []).map(({ code, path }) => ({ code, path })), run.issues, run.id);
  }
});
