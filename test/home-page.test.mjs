import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { homeModel } from "../fixtures/portfolio/src/adapter.mjs";
import { recorded } from "./composable.mjs";
import { recordPath, snapshotPath } from "../fixtures/harness/baseline.mjs";

const record = await recorded(recordPath("evidence/home-record.json"));
const live = await recorded(recordPath("expected/home-links.json"));
const folder = new URL(`../fixtures/${recordPath("evidence/screenshots/s27-home")}/`, import.meta.url);
const passed = (items, id) => items.some((item) => item.id === id && item.result === "pass");
const each = (sizes, make) => sizes.flatMap((size) => ["light", "dark"].map((theme) => make(size, theme)));

test("S27.1 to S27.6 the stored Home record passes and covers every part, link, size and theme", () => {
  assert.deepEqual(record.items.filter((item) => item.result !== "pass"), []);
  const states = [...each(["1440", "390"], (size, theme) => `themed/${size}-${theme}`), "plain/1440-light", "plain/390-light"];
  const wanted = [
    ...["introduction", "statistics", "categories", "technologies", "recent-projects", "round-links-inside-their-cards"].map((part) => `portfolio/parts/${part}`),
    "portfolio/links/destinations", ...["none-empty", "destinations", "keyboard-recent-tag", "keyboard-technology", "direct", ...each(["1440", "390"], (size, theme) => `links-${size}-${theme}`)].map((part) => `portfolio/tags/${part}`), ...Object.keys(live).map((href) => `portfolio/links${href.replace("/projects", "")}`),
    ...["pointer-1440", "pointer-390", "keyboard-1440", "keyboard-390", "closed-1440", "closed-390", "touch", "box-as-live-light", "box-as-live-dark"].map((way) => `portfolio/names/${way}`),
    ...["default", "category-cards", "technology-cards"].flatMap((view) => each(["1440x900", "390x844"], (size, theme) => `portfolio/screenshot/home-${view}-${size}-${theme}.png`)),
    ...each(["1440", "390"], (size, theme) => `portfolio/whole-page/${size}-${theme}`),
    ...states.flatMap((state) => ["order", "grid", "accessible", "layout", "stylesheets"].map((part) => `client/${state}/${part}`)), "client/theme",
    ...["portfolio", "client"].flatMap((name) => [320, 390, 768, 1440].map((width) => `${name}/fits/${width}`)),
  ];
  assert.deepEqual(wanted.filter((id) => !passed(record.items, id)), []);
});

test("S27.2 the recorded views cover every link the live Home and the fixture's own data have", async () => {
  const links = (await recorded(recordPath("evidence/reference-links.json"))).filter((link) => link.from === "/" && link.href.startsWith("/"));
  const { id, inputs } = await recorded(snapshotPath);
  const [portfolio, catalog] = await Promise.all(["portfolioData", "projects"].map((name) => recorded(`baseline/snapshots/${id}/${name}.json`)));
  const model = homeModel(portfolio, catalog, inputs[0].capturedAt);
  const own = [...model.categories.map((item) => item.link), ...model.technologies.map((item) => item.link), ...model.recentProjects.flatMap((item) => item.tagLinks)].filter(Boolean).map((link) => link.href);
  assert.deepEqual([...new Set(own)].sort(), Object.keys(live).sort());
  assert.deepEqual([...new Set(links.map((link) => link.href))].sort(), Object.keys(live).sort());
  assert.deepEqual(Object.entries(live).filter(([, view]) => !(view.projects.length > 0)).map(([href]) => href), [], "no generated link opens an empty page");
});

test("the first record of the live page keeps its one empty link, as observed on its own data", async () => {
  const historical = await recorded("expected/home-links.json");
  assert.deepEqual(Object.entries(historical).filter(([, view]) => view.projects.length === 0).map(([href]) => href), ["/projects?filter=tag-sql"]);
});

test("S27.5 only the named differences from the live page are accepted", () => {
  assert.deepEqual(Object.keys(record.exceptions), ["long-title", "touch-names"]);
  for (const item of record.items) {
    if (/long-title/.test(item.detail ?? "")) assert.match(item.id, /^portfolio\/(screenshot\/home-technology-cards-390|whole-page\/)/);
    if (/touch-names/.test(item.detail ?? "")) assert.equal(item.id, "portfolio/names/touch");
    assert.doesNotMatch(item.detail ?? "", /pixels differ/);
  }
});

test("S27.6 the plain Home had one stylesheet, the package's", () => {
  for (const width of [1440, 390]) assert.match(record.items.find((item) => item.id === `client/plain/${width}-light/stylesheets`).detail, /^[^;]+: \d+ selectors, 0 of the site's own$/);
});

test("S27.5 and S27.6 every Home screenshot is the recorded one", async () => {
  assert.deepEqual((await readdir(folder)).sort(), record.screenshots.map((shot) => shot.file).sort());
  for (const shot of record.screenshots) assert.equal(`sha256:${createHash("sha256").update(await readFile(new URL(shot.file, folder))).digest("hex")}`, shot.digest, shot.file);
});

test("S27.7 composed statistics, categories and technologies ran in the gate, with M2 to M11", async () => {
  const { items } = await recorded(recordPath("evidence/gate-record.json"));
  const runs = (await Promise.all([2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => recorded(`expected/composition/M${n}.json`)))).flatMap((one) => one.runs.map((run) => `${one.id}/${run.id}`));
  assert.ok(items.filter((item) => /^M\d+/.test(item.id)).every((item) => item.result === "pass"));
  assert.ok(runs.includes("M9/every-kind"));
  assert.deepEqual(["M2", "M3", "M4", "M5", "M6", "M7", "M8", "M9", "M10", "M11"].filter((id) => !items.some((item) => item.id.startsWith(id))), []);
});
