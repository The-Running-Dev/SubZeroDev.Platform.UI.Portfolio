import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import { checkInputs, compareCase, compareCases, compareOutline, compareReferenceOutline } from "../fixtures/harness/compare.mjs";
import { catalogs } from "../fixtures/baseline/catalogs/build.mjs";
import { inputs as clientInputs, text as clientText } from "../fixtures/client/build.mjs";

const at = (path) => new URL(`../fixtures/${path}`, import.meta.url);
const bytes = (path) => readFile(at(path));
const json = async (path) => JSON.parse(await bytes(path));
const digest = (value) => `sha256:${createHash("sha256").update(value).digest("hex")}`;
const group = async (folder) => (await Promise.all((await readdir(at(folder))).filter((name) => /^[A-Z]\d?\.json$/.test(name)).map((name) => json(`${folder}/${name}`)))).flat();

const manifest = await json("evidence/reference-manifest.json");
const snapshot = await json("evidence/snapshot-portfolio-2026-12-29.json");
const legacy = await group("expected/legacy");
const canonical = await group("expected/canonical");
const m1 = await json("expected/composition/M1.json");
const legacyCase = (id) => legacy.find((item) => item.id === id);
const canonicalCase = (id) => canonical.find((item) => item.id === id);
const last = (item) => item.checkpoints.at(-1);
const clone = (value) => structuredClone(value);

test("S22.1 the manifest pins every part of the reference and names its gap", () => {
  assert.match(manifest.revision, /^[0-9a-f]{40}$/);
  assert.match(manifest.templateCommit, /^[0-9a-f]{40}$/);
  for (const field of ["imageDigest", "buildImageDigest", "overlayDigest"]) assert.match(manifest[field], /^sha256:[0-9a-f]{64}$/);
  assert.ok(manifest.workflowRun.id && manifest.workflowRun.attempt >= 1);
  assert.equal(manifest.label, "deployed-site parity");
  assert.equal(manifest.gaps.length, 1);
});

test("S22.2 every stored input has the recorded checksum", async () => {
  assert.deepEqual(snapshot.inputs.map((input) => input.name), ["projects.json", "portfolioData.json", "cvData.json"]);
  for (const input of snapshot.inputs) {
    assert.equal(digest(await bytes(`baseline/snapshots/${snapshot.id}/${input.name}`)), input.digest, input.name);
    assert.match(input.sourceUrl, /^https:/);
    assert.ok(!Number.isNaN(Date.parse(input.capturedAt)));
  }
  for (const badge of await json(`baseline/snapshots/${snapshot.id}/badges/index.json`)) assert.equal(digest(await bytes(`baseline/snapshots/${snapshot.id}/badges/${badge.file}`)), badge.digest, badge.file);
});

test("S22.3 every reference run consumed the named bytes", async () => {
  const uses = await json("evidence/reference-snapshot-uses.json");
  const known = new Map(snapshot.inputs.map((input) => [`${snapshot.id} ${input.name}`, input.digest]));
  for (const name of Object.keys(catalogs)) known.set(`catalog:${name} projects.json`, digest(await bytes(`baseline/catalogs/${name}.json`)));
  for (const use of uses) assert.equal(use.observedDigest, known.get(`${use.snapshotId} ${use.inputName}`), `${use.caseId} ${use.inputName}`);
  for (const id of [...legacy.map((item) => item.id), "M1"]) assert.ok(uses.some((use) => use.caseId === id && use.inputName === "projects.json"), id);
});

test("S22.4 missing evidence, stale bytes and live data each fail and name the host and input", () => {
  const base = { caseId: "L1/all", host: "reference", required: ["projects.json"], snapshot: { "projects.json": "sha256:a" } };
  const good = [{ inputName: "projects.json", observedDigest: "sha256:a" }];
  assert.deepEqual(checkInputs({ ...base, observed: good }), []);
  for (const failure of [
    checkInputs({ ...base, observed: [] }),
    checkInputs({ ...base, observed: [{ inputName: "projects.json", observedDigest: "sha256:b" }] }),
    checkInputs({ ...base, observed: [...good, { inputName: "projects.json", observedDigest: "sha256:b" }] }),
    checkInputs({ ...base, observed: good, refused: ["https://the-running-dev.github.io/Data/portfolio/projects.json"] }),
  ]) {
    assert.equal(failure.length, 1);
    assert.match(failure[0], /L1\/all: reference: .*projects\.json/);
  }
});

test("S22.5 screenshots cover every page, state, size and theme", async () => {
  const folder = `evidence/screenshots/${manifest.id}`;
  const shots = await json(`${folder}/index.json`);
  for (const shot of shots) {
    assert.equal(digest(await bytes(`${folder}/${shot.file}`)), shot.digest, shot.file);
    assert.equal(shot.referenceId, manifest.id);
    assert.equal(shot.snapshotId, snapshot.id);
  }
  const states = ["home-default", "home-category-cards", "home-technology-cards", "cv-section-navigation", "cv-side-dates", "projects-default", "projects-selected", "projects-empty", "projects-expanded"];
  const names = new Set(shots.map((shot) => shot.file));
  for (const theme of ["light", "dark"]) {
    for (const size of ["1440x900", "390x844"]) for (const state of states) assert.ok(names.has(`${state}-${size}-${theme}.png`), `${state} ${size} ${theme}`);
    for (const page of ["home", "cv", "projects"]) assert.ok(names.has(`${page}-header-open-390x844-${theme}.png`), `${page} open header ${theme}`);
  }
});

test("S22.7 and S22.8 the reference shows what the contract expects of it", () => {
  const ids = (id, index = 0) => legacyCase(id).checkpoints[index].projectIds;
  const shown = (id, index, key) => legacyCase(id).checkpoints[index].displayed[key];

  assert.deepEqual(ids("B1"), ["after", "exact"]);
  assert.deepEqual(["before", "exact", "after"].map((name) => shown("B2", 1, `${name}:badge`)), ["", "", "Recent"]);
  assert.ok(ids("B2", 2).includes("exact"));
  assert.equal(shown("B2", 2, "exact:badge"), "");
  assert.deepEqual([0, 1, 2].map((index) => shown("B3", index, "Statistic:Recent")), ["2", "2", "2"]);
  assert.equal(ids("B3").length, 3);
  assert.equal(ids("B3", 2).includes("exact"), false);
  assert.deepEqual([shown("B4", 1, "six-days:age"), shown("B4", 1, "seven-days:age")], ["6 days ago", "1 week ago"]);
  assert.equal(shown("B5", 0, "Updated"), "All Time");
  assert.deepEqual(ids("B5", 1), ["ancient", "undated"]);
  assert.equal(legacyCase("B5").checkpoints[1].choiceCounts["Updated:Older than 1 Year"], 1);
  assert.deepEqual([0, 1].map((index) => [shown("B6", index, "Statistic:Total"), shown("B6", index, "Statistic:Technologies")]), [["4", "3"], ["4", "3"]]);
  assert.deepEqual([0, 2].map((index) => shown("B7/half", index, "Statistic:Average Age")), ["1y", "1y"]);
  assert.equal(shown("B7/below-half", 0, "Statistic:Average Age"), "0y");
  assert.equal(shown("B7/undated", 0, "Statistic:Average Age"), "0y");

  assert.deepEqual(ids("G1/frontend-child"), ["fe-react"]);
  assert.deepEqual(ids("G1/tooling-child"), ["tools-react"]);
  assert.deepEqual(ids("G2", 1), ["recent", "older"]);
  assert.equal(shown("G2", 1, "Updated"), "Most Recent");
  assert.equal(legacyCase("G2").checkpoints[1].effective.Updated, "All Time");
  assert.deepEqual(legacyCase("G3").checkpoints.slice(1, 3).map((item) => [item.url, item.writes, item.pendingWriteAtMs]), [["/projects?filter=category-frontend", [], 200], ["/projects?filter=tag-data", [{ method: "replace", atMs: 200 }], undefined]]);
  assert.deepEqual([3, 4, 5].map((index) => ids("G3", index).length), [2, 2, 4]);
  assert.deepEqual(last(legacyCase("G3/search-disabled")).writes, []);
  assert.ok(last(legacyCase("G3/search-disabled")).disabledControls.includes("Card tags"));

  const unmatched = (id) => { const item = legacyCase(id).checkpoints[0]; return [item.resultsText, item.gridVisible, item.projectIds.length]; };
  assert.deepEqual(unmatched("L1/unknown-category"), ["No Projects Found", false, 0]);
  assert.deepEqual(unmatched("L1/unknown-parent"), ["No Projects Found", false, 0]);
  assert.deepEqual(unmatched("L1/unknown-child"), ["Projects: 0", true, 0]);
  for (const id of ["L1/no-filter", "L1/all-tags"]) assert.deepEqual([shown(id, 0, "Tags"), legacyCase(id).checkpoints[0].choiceCounts["Tags:All"]], ["All", 3]);

  for (const item of legacy.filter(({ id }) => id.startsWith("L2/"))) {
    const [click, direct, again] = item.checkpoints;
    assert.deepEqual([direct.url, again.url, direct.projectIds, again.projectIds], [click.url, click.url, click.projectIds, click.projectIds], item.id);
    assert.equal(click.url.match(/\/projects/g).length, 1, item.id);
  }
});

test("N1-N3 results navigation starts off screen, scrolls into view and writes nothing of its own", () => {
  for (const item of legacy.filter(({ id }) => /^N[23]\//.test(id))) {
    const [, before, after] = item.checkpoints;
    assert.equal(before.scroll.targetInViewport, false, item.id);
    if (item.id.endsWith("-again")) { assert.deepEqual([after.scroll.offsetPx, after.writes], [before.scroll.offsetPx, []], item.id); continue; }
    assert.notEqual(after.scroll.offsetPx, before.scroll.offsetPx, item.id);
    assert.equal(after.scroll.targetInViewport, true, item.id);
    assert.equal(after.documentToken, before.documentToken, item.id);
    assert.equal(after.writes.length, /categories|technologies|tags/.test(item.id) ? 1 : 0, item.id);
    assert.ok(after.focusedElement && after.focusedElement !== "body", item.id);
  }
  for (const name of ["default", "frontend"]) assert.ok(legacyCase(`N1/${name}`).checkpoints[0].categorySummary);
});

test("G4 a pending write is proved before Back and does not survive it, in one document and one mounted page", () => {
  for (const item of [legacyCase("G4/traversal"), canonicalCase("H3"), canonicalCase("H7")]) {
    const back = item.checkpoints.findIndex((step) => step.action.startsWith("Back"));
    assert.equal(item.checkpoints[back - 1].pendingWriteAtMs, 200, item.id);
    assert.deepEqual(item.checkpoints.slice(back).flatMap((step) => step.writes), [], item.id);
    assert.equal(new Set(item.checkpoints.map((step) => step.documentToken)).size, 1, item.id);
    assert.equal(new Set(item.checkpoints.map((step) => step.integrationMountToken)).size, 1, item.id);
  }
});

test("S22.9 an independent expectation exists for every canonical case", async () => {
  const bases = new Set(canonical.map((item) => item.id.split("/")[0]));
  const range = (letter, count) => Array.from({ length: count }, (_, index) => `${letter}${index + 1}`);
  const links = await json("expected/canonical/C13-C14-links.json");
  for (const id of [...range("U", 16), ...range("D", 5), ...range("C", 13), ...range("H", 8), "G1", "G2", "G3"]) assert.ok(bases.has(id), id);
  assert.ok(links.C13 && links.C14.length === 2);
  const scripts = await json("expected/canonical/scripts.json");
  for (const item of canonical) {
    assert.equal(scripts[item.id].steps.length, item.checkpoints.length, item.id);
    for (const step of item.checkpoints) {
      assert.equal(step.visibleCount, step.projectIds.length, `${item.id} ${step.action}`);
      if (/^(Load|Reload|Back|Forward|Setup)/.test(step.action)) assert.deepEqual(step.writes, [], `${item.id} ${step.action}`);
    }
  }
  const runtimes = await json("evidence/supported-runtimes.json");
  const manifestJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  assert.equal(runtimes.node, manifestJson.engines.node);
  assert.equal(runtimes.react, manifestJson.peerDependencies.react);
});

test("S22.10 every checkpoint names its comparison and every difference is resolved", async () => {
  const comparisons = await json("expected/comparisons.json");
  const names = new Set(["legacy-visible", "carried-history", "canonical-history", "canonical", "harness-setup"]);
  const all = [...legacy.map((item) => [`legacy:${item.id}`, item]), ...canonical.map((item) => [`canonical:${item.id}`, item])];
  assert.equal(Object.keys(comparisons).length, all.length);
  for (const [key, item] of all) {
    assert.equal(comparisons[key]?.length, item.checkpoints.length, key);
    for (const list of comparisons[key]) assert.ok(list.length > 0 && list.every((name) => names.has(name)), key);
  }
  for (const difference of await json("expected/legacy-differences.json")) {
    assert.ok(difference.resolution, difference.id);
    for (const id of difference.legacyCases) assert.ok(legacyCase(id), `${difference.id} ${id}`);
    for (const id of difference.canonicalCases) assert.ok(canonicalCase(id), `${difference.id} ${id}`);
  }
});

test("S22.11 a removed checkpoint, a changed id and a missing case each fail and name the case", () => {
  assert.deepEqual(compareCases(legacy, clone(legacy)), []);
  for (const item of [...legacy, ...canonical]) {
    const shorter = clone(item); shorter.checkpoints.splice(shorter.checkpoints.length >> 1, 1);
    const found = compareCase(item, shorter);
    assert.ok(found.length > 0 && found.every((line) => line.startsWith(`${item.id}:`)), item.id);
    const target = item.checkpoints.findIndex((step) => step.projectIds.length > 0);
    if (target < 0) continue;
    const changed = clone(item); changed.checkpoints[target].projectIds[0] = "another";
    assert.match(compareCase(item, changed).join("\n"), new RegExp(`^${item.id.replace("/", "\\/")}: checkpoint ${target + 1} .*projectIds`), item.id);
  }
  assert.match(compareCases(legacy, legacy.slice(1)).join(), new RegExp(`^${legacy[0].id}: was not observed`));
  assert.match(compareCases(legacy.slice(1), legacy).join(), new RegExp(`^${legacy[0].id}: has no expected record`));
});

test("S22.12 the client payload, every served input and every M2-M11 run are recorded", async () => {
  const payloads = await json("client/payloads.json");
  for (const item of payloads) assert.equal(digest(await bytes(item.file)), item.digest, item.name);
  for (const [name, value] of Object.entries(clientInputs)) assert.equal(String(await bytes(`client/payloads/${name}.json`)), clientText(value), name);
  for (const [name, value] of Object.entries(catalogs)) assert.deepEqual(await json(`baseline/catalogs/${name}.json`), JSON.parse(JSON.stringify(value)), name);
  const known = new Set(payloads.map((item) => item.digest));
  const runs = { M2: 2, M3: 2, M4: 3, M5: 2, M6: 14, M7: 2, M8: 7, M9: 10, M10: 3, M11: 1 };
  const used = new Set();
  for (const [id, count] of Object.entries(runs)) {
    const record = await json(`expected/composition/${id}.json`);
    assert.equal(record.runs.length, count, id);
    for (const run of record.runs) for (const input of run.inputs) { assert.ok(known.has(input.digest), `${id} ${run.id}`); used.add(input.digest); }
  }
  for (const item of payloads) if (item.name !== "renamed-tag") assert.ok(used.has(item.digest), `${item.name} belongs to a run`);
  assert.deepEqual(m1.runs.map((run) => run.id), ["home", "cv"]);
  assert.deepEqual(m1.runs.map((run) => run.outline.map((node) => node.id)), [["hero", "statistics", "categories", "recent-projects", "technologies"], ["top", "about", "tech", "experience", "projects", "opensource", "timeline-projects", "education", "quote", "back-to-top"]]);
});

/** The page the package should render: the reference with each approved order applied by hand. */
function approvedPage(outline) {
  const orders = Object.fromEntries(m1.approvedOrders.map((order) => [order.entryKind, order.packageParts]));
  const visit = (node) => { node.children?.forEach(visit); if (node.kind === "entry" && orders[node.part]) node.children = orders[node.part].flatMap((part) => node.children.filter((child) => child.part === part)); return node; };
  return clone(outline).map(visit);
}
const inside = (nodes) => nodes.flatMap((node) => [node, ...inside(node.children ?? [])]);

test("S22.13 M1 accepts only the approved orders and names the case for every other change", async () => {
  assert.deepEqual(m1.approvedOrders, await json("expected/approved-orders.json"));
  for (const run of m1.runs) {
    const id = `M1/${run.id}`;
    const compare = (page) => compareReferenceOutline(id, run.outline, page, m1.approvedOrders);
    assert.deepEqual(compare(approvedPage(run.outline)), []);
    const fails = (label, edit) => { const page = approvedPage(run.outline); edit(page); const found = compare(page); assert.ok(found.length > 0 && found.every((line) => line.startsWith(`${id}:`)), `${id} ${label}`); };
    const entries = (page) => inside(page).filter((node) => node.kind === "section").map((section) => ({ section, holder: [section, ...section.children].find((node) => node.children?.some((child) => child.kind === "entry")) })).filter(({ holder }) => holder);

    fails("one text removed", (page) => { const entry = entries(page)[0].holder.children.find((node) => node.kind === "entry"); entry.children.pop(); });
    fails("one entry removed", (page) => { const { holder } = entries(page)[0]; holder.children.splice(holder.children.findIndex((node) => node.kind === "entry"), 1); });
    fails("two entries swapped", (page) => { const { children } = entries(page)[0].holder; const first = children.findIndex((node) => node.kind === "entry"); [children[first], children[first + 1]] = [children[first + 1], children[first]]; });
    fails("an entry in another section", (page) => { const [one, two] = entries(page); two.holder.children.push(one.holder.children.pop()); });
    fails("an empty section for an omitted one", (page) => { page[1].children = []; });
    fails("an added empty section", (page) => { page.push({ kind: "section", id: "extra", children: [] }); });
    fails("an added empty list", (page) => { page[1].children.push({ kind: "list", children: [] }); });
    fails("a changed heading level", (page) => { inside(page).find((node) => node.kind === "heading" && node.level > 1).level += 1; });
    fails("a changed link", (page) => { inside(page).find((node) => node.kind === "link").href = "/elsewhere"; });
  }
  const [home, cv] = m1.runs;
  // The reference order itself is not the package's order, and an order never applies to another kind of entry.
  assert.ok(compareReferenceOutline("M1/cv", cv.outline, clone(cv.outline), m1.approvedOrders).length > 0);
  assert.deepEqual(compareReferenceOutline("M1/cv", cv.outline, clone(cv.outline), []), []);
  const education = approvedPage(cv.outline);
  inside(education).find((node) => node.part === "education").children.reverse();
  assert.match(compareReferenceOutline("M1/cv", cv.outline, education, m1.approvedOrders).join("\n"), /^M1\/cv: \/education/);
  const category = approvedPage(home.outline);
  inside(category).find((node) => node.part === "category").children[0].children.reverse();
  assert.match(compareReferenceOutline("M1/home", home.outline, category, m1.approvedOrders).join("\n"), /^M1\/home: \/categories/);
});

test("M2-M11 trees are compared with their lists", async () => {
  const [run] = (await json("expected/composition/M2.json")).runs;
  assert.deepEqual(compareOutline("M2", run.outline, clone(run.outline)), []);
  const [code] = (await json("expected/composition/M7.json")).runs;
  assert.match(compareOutline("M7", code.outline, run.outline).join("\n"), /^M7: \/now/);
});

test("P49 the corrected reference and its data are a second baseline with their own identities", async () => {
  const folder = "baselines/portfolio-05e8a69-exact-tags";
  const [next, data, uses, shots] = await Promise.all(["reference-manifest", "snapshot-portfolio-2026-12-31", "reference-snapshot-uses", "screenshots/portfolio-05e8a69-exact-tags/index"].map((name) => json(`${folder}/evidence/${name}.json`)));
  assert.equal(next.label, "pinned reference parity");
  assert.notEqual(next.id, manifest.id);
  assert.notEqual(data.id, snapshot.id);
  assert.equal(next.gaps.length, 1);
  const known = new Map(data.inputs.map((input) => [`${data.id} ${input.name}`, input.digest]));
  for (const input of data.inputs) assert.equal(digest(await bytes(`baseline/snapshots/${data.id}/${input.name}`)), input.digest, input.name);
  for (const name of Object.keys(catalogs)) known.set(`catalog:${name} projects.json`, digest(await bytes(`baseline/catalogs/${name}.json`)));
  for (const use of uses) assert.equal(use.observedDigest, known.get(`${use.snapshotId} ${use.inputName}`), `${use.caseId} ${use.inputName}`);
  for (const shot of shots) {
    assert.equal(digest(await bytes(`${folder}/evidence/screenshots/${next.id}/${shot.file}`)), shot.digest, shot.file);
    assert.deepEqual([shot.referenceId, shot.snapshotId], [next.id, data.id]);
  }
  for (const record of ["cv", "home", "projects"]) {
    const one = await json(`${folder}/evidence/${record}-record.json`);
    assert.deepEqual([one.referenceId, one.snapshotId], [next.id, data.id], record);
  }
});
