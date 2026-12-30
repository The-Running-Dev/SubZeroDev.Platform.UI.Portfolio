import assert from "node:assert/strict";
import test from "node:test";
import { createProjectsLocationController } from "../src/browser.js";
import { genericProjectsPolicyV1, selectProjects } from "../src/index.js";
import { portfolioPolicy, projectsModel } from "../fixtures/portfolio/src/adapter.mjs";
import { workModel, workPolicy } from "../fixtures/client-site/src/mapping.mjs";
import { projectId } from "../fixtures/harness/lib.mjs";
import { clock, fakeBrowser, recorded } from "./composable.mjs";

const four = projectsModel(await recorded("baseline/catalogs/four.json"));
const start = (url, options = {}) => {
  const browser = fakeBrowser(url);
  const errors = [];
  const controller = createProjectsLocationController({ model: four, policy: portfolioPolicy, port: browser.port, scheduler: browser.scheduler, onError: (error) => errors.push(error), ...options });
  let published = 0;
  controller.subscribe(() => { published += 1; });
  return { browser, controller, errors, published: () => published };
};
const tag = (id) => ({ kind: "select-tag", id, from: "control" });

test("P40: loading an address and host navigation never write", () => {
  const { browser, controller, published } = start("/projects?filter=Frontend-React&sort=none");
  browser.visit("/projects?tags=ui");
  browser.go(-1);
  browser.advance(5000);
  assert.deepEqual([browser.writes, published(), controller.get().subcategoryIds], [[], 2, ["frontend/react"]]);
});

test("P41: one write is pending at a time and it holds the whole query", () => {
  const { browser, controller } = start("/projects?campaign=x#top");
  controller.dispatch(tag("data"));
  browser.advance(100);
  controller.dispatch({ kind: "search", value: "a" });
  assert.equal(browser.pending(), 1);
  browser.advance(199);
  assert.deepEqual(browser.writes, []);
  browser.advance(1);
  assert.deepEqual(browser.writes, [{ method: "replace", atMs: 300, url: "/projects?campaign=x&search=a&tags=data#top" }]);
  controller.dispatch(tag("ui"));
  controller.dispatch({ kind: "search", value: "" });
  controller.dispatch({ kind: "set-updated", range: "last-month" });
  browser.advance(1000);
  assert.deepEqual(browser.writes.slice(1).map((write) => [write.atMs, write.url]), [[300, "/projects?campaign=x&tags=ui&updated=last-month#top"]]);
});

test("P41: host navigation and disposal cancel a pending write", () => {
  const { browser, controller } = start("/projects");
  browser.visit("/projects?tags=ui");
  controller.dispatch(tag("data"));
  assert.equal(browser.pending(), 1);
  browser.go(-1);
  assert.equal(browser.pending(), 0);
  browser.advance(1000);
  browser.go(1);
  assert.deepEqual([browser.writes, controller.get().tags], [[], ["ui"]]);
  controller.dispatch(tag("data"));
  controller.dispose();
  controller.dispose();
  browser.advance(1000);
  controller.dispatch(tag("data"));
  assert.deepEqual([browser.writes, browser.listeners(), browser.pending()], [[], 0, 0]);
});

test("P43: an unchanged query publishes and writes nothing, and a write that is no longer needed is dropped", () => {
  const { browser, controller, published } = start("/projects?tags=ui");
  const before = controller.get();
  controller.dispatch(tag("ui"));
  controller.dispatch({ kind: "select-category", id: "none" });
  assert.deepEqual([controller.get() === before, published(), browser.pending()], [true, 0, 0]);
  controller.dispatch(tag("data"));
  assert.equal(controller.get(), controller.get());
  controller.dispatch(tag("ui"));
  browser.advance(1000);
  assert.deepEqual([browser.writes, published()], [[], 2]);
});

test("dispatch publishes before it writes", () => {
  const { browser, controller } = start("/projects");
  const order = [];
  controller.subscribe(() => order.push(["published", browser.writes.length]));
  controller.dispatch({ kind: "set-updated", range: "all-dates" });
  assert.deepEqual([order, browser.writes.length], [[["published", 0]], 1]);
});

test("S23.19 a failed write is reported once, keeps the selection, and the next action writes everything", () => {
  const { browser, controller, errors } = start("/projects?keep=1");
  const { write } = browser.port;
  browser.port.write = () => { throw new Error("blocked"); };
  controller.dispatch(tag("data"));
  browser.advance(1000);
  assert.deepEqual([errors.map((error) => [error.code, error.cause.message]), controller.get().tags], [[["location.port_failed", "blocked"]], ["data"]]);
  browser.port.write = write;
  controller.dispatch({ kind: "search", value: "a" });
  browser.advance(1000);
  assert.deepEqual([errors.length, browser.url()], [1, "/projects?keep=1&search=a&tags=data"]);
});

test("a port that cannot be read or watched is reported and leaves a working clean view", () => {
  const { port, scheduler } = fakeBrowser("/projects?tags=ui");
  const errors = [];
  const controller = createProjectsLocationController({ model: four, policy: portfolioPolicy, scheduler, onError: (error) => errors.push(error.code), port: { ...port, read: () => { throw new Error("no"); }, subscribe: () => { throw new Error("no"); } } });
  assert.deepEqual([errors, controller.get().tags], [["location.port_failed", "location.port_failed"], []]);
  controller.dispatch({ kind: "set-updated", range: "older" });
  assert.deepEqual([errors.length, controller.get().updated], [3, "older"]);
  controller.dispose();
});

test("a failing legacy resolver is reported once and then resolves to nothing", () => {
  const policy = { ...portfolioPolicy, legacy: { ...portfolioPolicy.legacy, resolve: () => { throw new Error("bad"); } } };
  const { browser, controller, errors } = start("/projects?filter=tag-ui", { policy });
  browser.visit("/projects?filter=tag-data");
  controller.dispatch(tag("ui"));
  browser.advance(1000);
  assert.deepEqual([errors.map((error) => error.code), browser.url()], [["location.legacy_failed"], "/projects?tags=ui"]);
});

test("the platform timer is used by default and is read when an action needs it", (t) => {
  const { browser, controller } = start("/projects", { scheduler: undefined });
  // Replaced by hand: Node 18.15 has no mock timers.
  const { setTimeout: platform } = globalThis;
  const asked = [];
  globalThis.setTimeout = (callback, delay) => { asked.push({ callback, delay }); return asked.length; };
  t.after(() => { globalThis.setTimeout = platform; });
  controller.dispatch(tag("data"));
  assert.deepEqual(asked.map(({ delay }) => delay), [200]);
  assert.equal(browser.writes.length, 0);
  asked[0].callback();
  assert.equal(browser.writes.length, 1);
});

// The recorded cases, driven through the engine and controller without a browser. The gate runs the same ones in both built sites.
const cases = (await Promise.all(["U", "D", "C", "H", "G"].map((name) => recorded(`expected/canonical/${name}.json`)))).flat();
const scripts = await recorded("expected/canonical/scripts.json");
const client = async (name) => { const { work, fields } = await recorded(`client/payloads/${name}.json`); return workModel({ work, fields }); };

async function drive(script) {
  const isClient = script.host === "client";
  const model = isClient ? await client(script.input) : projectsModel(await recorded(script.input ? `baseline/catalogs/${script.input}.json` : "baseline/snapshots/portfolio-2026-12-29/projects.json"));
  const policy = isClient ? workPolicy(genericProjectsPolicyV1) : portfolioPolicy;
  const exclusive = policy.selection === "exclusive";
  const browser = fakeBrowser("/");
  let controller;
  let followed;
  let startedAt = 0;
  let seen = 0;
  const open = (url) => { controller = undefined; browser.openDocument(url); controller = createProjectsLocationController({ model, policy, port: browser.port, scheduler: browser.scheduler }); };
  const byLabel = (list, label) => list.find((choice) => choice.label === label).id;
  const choose = { Updated: (option) => ({ kind: "set-updated", range: byLabel(model.dateChoices, option) }), Categories: (option) => ({ kind: "select-category", id: byLabel(model.categories, option) }), Technologies: (option) => ({ kind: "select-subcategory", id: byLabel(model.subcategories, option) }), Tags: (option) => tag(option) };
  const all = { Categories: exclusive ? { kind: "select-all-categories" } : { kind: "clear-facet", facet: "category" }, Tags: exclusive ? { kind: "select-tagged" } : { kind: "clear-facet", facet: "tag" } };
  const steps = {
    load: ({ url }) => open(url), reload: () => open(browser.url()), visit: ({ url }) => browser.visit(url), back: () => browser.go(-1), forward: () => browser.go(1),
    follow: () => { followed = "/client-demo/work?tags=branding"; open(followed); }, "load-destination": () => open(followed),
    select: ({ control, option }) => controller.dispatch(option === "All" ? all[control] : choose[control](option)),
    search: ({ text }) => controller.dispatch({ kind: "search", value: text }), "clear-search": () => controller.dispatch({ kind: "search", value: "" }), "clear-all": () => controller.dispatch({ kind: "clear-all" }),
    "card-tag": ({ tag: id }) => controller.dispatch({ kind: "select-tag", id, from: "card" }), wait: () => {},
  };
  const checkpoints = [];
  for (const step of script.steps) {
    if (step.do !== "wait") startedAt = browser.now();
    steps[step.do](step);
    browser.advance(step.settle ?? 1000);
    const writes = browser.writes.slice(seen).map(({ method, atMs }) => ({ method, atMs: atMs - startedAt }));
    seen = browser.writes.length;
    const results = selectProjects(model, controller.get(), policy, policy.dates ? clock : undefined);
    const named = (id) => (isClient ? id : projectId(model.projects.find((item) => item.id === id).title));
    if (!step.setup) checkpoints.push({ projectIds: results.projects.map((item) => named(item.id)), visibleCount: results.visibleCount, totalCount: results.totalCount, url: browser.url(), writes });
  }
  return checkpoints;
}

for (const [id, script] of Object.entries(scripts)) {
  test(`recorded case ${id}`, async () => {
    const expected = cases.find((item) => item.id === id).checkpoints.map(({ projectIds, visibleCount, totalCount, url, writes }) => ({ projectIds, visibleCount, totalCount, url, writes }));
    assert.deepEqual(await drive(script), expected);
  });
}
