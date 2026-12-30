import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { expectedLegacy, foundCounts, observedLegacy } from "../fixtures/harness/legacy-expected.mjs";
import { legacyCases } from "../fixtures/harness/legacy-cases.mjs";
import { recorded } from "./composable.mjs";

const record = await recorded("evidence/projects-record.json");
const folder = new URL("../fixtures/evidence/screenshots/s26-projects/", import.meta.url);
const passed = (items, id) => items.some((item) => item.id === id && item.result === "pass");

test("S26.1 to S26.8 and S26.10 to S26.13 the stored Projects record passes and covers every case, size and theme", () => {
  assert.deepEqual(record.items.filter((item) => item.result !== "pass"), []);
  const each = (sizes, make) => sizes.flatMap((size) => ["light", "dark"].map((theme) => make(size, theme)));
  const wanted = [
    ...legacyCases.map((item) => `recorded/${item.id}`),
    ...["default", "selected", "empty", "expanded"].flatMap((view) => each(["1440x900", "390x844"], (size, theme) => `portfolio/screenshot/projects-${view}-${size}-${theme}.png`)),
    ...["default", "category", "tag", "search", "unmatched-technology", "empty"].flatMap((state) => each(["1440", "390"], (size, theme) => `portfolio/whole-page/${state}-${size}-${theme}`)),
    ...["portfolio", "reference"].flatMap((name) => [`${name}/time-zone/date-filter`, `${name}/time-zone/badge`]),
    ...["portfolio", "client"].flatMap((name) => [320, 390, 768, 1440].map((width) => `${name}/fits/${width}`)),
    "portfolio/parts", "client/parts", "portfolio/tags/groups", "portfolio/cards/closed", "portfolio/cards/open", "portfolio/cards/stay-open", "portfolio/statistics/shown", "portfolio/clear-all/absent", "portfolio/several-values", "portfolio/search/docker/found-counts", "portfolio/search/docker/disabled", "portfolio/search/docker/statistics", "client/clear-all", "client/several-values", "client/search/nothing-disabled",
  ];
  assert.deepEqual(wanted.filter((id) => !passed(record.items, id)), []);
});

test("S26.9 every independent case passes in the gate", async () => {
  const gate = await recorded("evidence/gate-record.json");
  const ids = (await Promise.all(["U", "D", "C", "H", "G"].map((name) => recorded(`expected/canonical/${name}.json`)))).flat().map((item) => item.id);
  assert.ok(ids.length > 50);
  assert.deepEqual([...ids, "C14/external", "C14/fragment", "G4"].filter((id) => !passed(gate.items, id)), []);
});

test("S26.12 only the named differences from the live page are accepted", () => {
  assert.deepEqual(Object.keys(record.exceptions), ["dark-back-button", "view-more-line"]);
  for (const item of record.items.filter((one) => /pixels differ/.test(one.detail ?? ""))) { assert.match(item.id, /dark/); assert.match(item.detail, /\(dark-back-button\)/); }
  for (const item of record.items.filter((one) => /view-more-line/.test(one.detail ?? ""))) assert.match(item.id, /^portfolio\/whole-page\//);
});

test("S26.12 every Projects screenshot is the recorded one", async () => {
  assert.deepEqual((await readdir(folder)).sort(), record.screenshots.map((shot) => shot.file).sort());
  for (const shot of record.screenshots) assert.equal(`sha256:${createHash("sha256").update(await readFile(new URL(shot.file, folder))).digest("hex")}`, shot.digest, shot.file);
});

test("S26.8 a recorded case accepts a difference only where it is named", async () => {
  const [all, differences, comparisons, catalog] = await Promise.all([recorded("expected/legacy/L4.json"), recorded("expected/legacy-differences.json"), recorded("expected/comparisons.json"), recorded("baseline/catalogs/four.json")]);
  const live = all.find((item) => item.id === "L4/search-outside-category");
  const kinds = comparisons[`legacy:${live.id}`];
  const seen = (named) => expectedLegacy(live, kinds, { catalog, differences: named }).checkpoints[1].choiceFoundCounts;
  assert.equal(seen([])["Categories:Backend"], 0, "the live page's own count");
  assert.equal(seen(differences)["Categories:Backend"], 1);
  assert.deepEqual(foundCounts(catalog, "PLAIN SUMMARY"), { "Categories:All": 1, "Technologies:All": 1, "Categories:Frontend": 0, "Categories:Backend": 1, "Technologies:React": 0, "Technologies:Vue": 0, "Technologies:Tools": 1, "Technologies:API": 0 });
  // Without a named difference the comparison has the record itself on both sides, so any other view is a difference.
  assert.deepEqual(observedLegacy(live, live, kinds), expectedLegacy(live, kinds, { catalog, differences: [] }));
  const other = { ...live, checkpoints: live.checkpoints.map((item, index) => (index === 1 ? { ...item, backToFiltersVisible: false } : item)) };
  assert.notDeepEqual(observedLegacy(other, live, kinds), expectedLegacy(live, kinds, { catalog, differences: [] }));
});
