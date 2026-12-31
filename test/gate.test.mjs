// The gate itself needs a browser (fixtures/harness/gate.mjs). These tests show that it cannot pass by accident.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import test from "node:test";
import { compareCanonical, compareOutline, gateFailures, gateItems } from "../fixtures/harness/compare.mjs";
import { compareRun } from "../fixtures/harness/composition.mjs";
import { graphProblems } from "../fixtures/harness/import-graph.mjs";
import { clone, recorded } from "./composable.mjs";
import { recordPath } from "../fixtures/harness/baseline.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const entries = { ".": "src/index.js", "./blocks": "src/blocks.js", "./browser": "src/browser.js", "./styles.css": "src/styles.css" };

test("S23.22 the stored gate record passes, and a missing, skipped or inconclusive item fails it", async () => {
  const record = await recorded(recordPath("evidence/gate-record.json"));
  assert.deepEqual(gateFailures(record), []);
  assert.match(record.tarballDigest, /^sha256:[0-9a-f]{64}$/);
  assert.equal(record.importGraphEvidence.length, 4);
  for (const item of record.items) for (const field of ["id", "expected", "actual"]) assert.equal(typeof item[field] === "string" && item[field] !== "", true, `${item.id} ${field}`);
  for (const id of gateItems) assert.deepEqual(gateFailures({ ...record, items: record.items.filter((item) => item.id !== id) }), [`${id}: missing`]);
  for (const result of ["skipped", "inconclusive", "fail"]) assert.equal(gateFailures({ ...record, items: record.items.map((item) => (item.id === "U2" ? { ...item, result } : item)) }).length, 1);
});

test("a change to any field an expectation states fails its case by name", async () => {
  const cases = (await Promise.all(["U", "D", "C", "H", "G"].map((name) => recorded(`expected/canonical/${name}.json`)))).flat();
  const wrong = { projectIds: ["other"], visibleCount: 99, totalCount: 99, url: "/elsewhere", writes: [{ method: "push", atMs: 7 }], choiceCounts: { other: 1 }, emptyState: "?", gridVisible: "?", resultsText: "?", disabledControls: ["Other"] };
  for (const expected of cases) {
    const same = { ...clone(expected), contract: "canonical" };
    assert.deepEqual(compareCanonical(expected, same), [], expected.id);
    for (const [field, value] of Object.entries(wrong)) {
      if (expected.checkpoints[0][field] === undefined) continue;
      const observed = clone(same);
      observed.checkpoints[0][field] = value;
      assert.ok(compareCanonical(expected, observed).some((line) => line.startsWith(`${expected.id}: checkpoint 1`) && line.includes(field)), `${expected.id} ${field}`);
    }
    const short = clone(same);
    short.checkpoints.pop();
    assert.notDeepEqual(compareCanonical(expected, short), []);
  }
});

test("S23.31 an entry wrapped in a one-item list, and a wrong import, fail M7", async () => {
  const [run] = (await recorded("expected/composition/M7.json")).runs;
  assert.deepEqual(compareRun("M7", run, clone(run), compareOutline), []);
  const wrapped = clone(run);
  const section = wrapped.outline.find((node) => node.children.some((child) => child.kind === "entry"));
  section.children = section.children.map((child) => (child.kind === "entry" ? { kind: "list", children: [child] } : child));
  assert.notDeepEqual(compareRun("M7", run, wrapped, compareOutline), []);
  assert.equal(compareRun("M7", run, { ...clone(run), packageImports: ["ComposedPage"] }, compareOutline).length, 1);
});

test("S23.3 P36: the package reaches nothing of a site, and the trace finds it when it does", async (t) => {
  assert.deepEqual((await graphProblems(root, entries)).problems, []);
  const copy = await mkdtemp(join(tmpdir(), "szd-portfolio-graph-"));
  t.after(() => rm(copy, { recursive: true, force: true }));
  const added = { "src/blocks.js": "export const lazy = () => import('@docusaurus/Link');\n", "src/links.js": "import './builder.js';\n", "src/browser.js": "export * from \"masthead\";\n", "src/engine.js": "export const old = 'category-frontend';\n", "src/styles.css": "@import url(\"docusaurus-theme.css\");\n" };
  for (const [file, line] of Object.entries(added)) {
    await cp(join(root, "src"), join(copy, "src"), { recursive: true });
    await writeFile(join(copy, file), line + await readFile(join(root, file), "utf8"));
    assert.notDeepEqual((await graphProblems(copy, entries)).problems, [], file);
  }
});

test("S23.2 the archive holds the package only", async () => {
  const { stdout } = await promisify(execFile)("npm", ["pack", "--dry-run", "--json"], { cwd: root, ...(process.platform === "win32" ? { shell: true } : {}) });
  const files = JSON.parse(stdout)[0].files.map((file) => file.path);
  assert.deepEqual(files.filter((file) => !/^(src\/|package\.json$|README\.md$|LICENSE$)/.test(file)), []);
  for (const file of ["src/blocks.js", "src/blocks.d.ts", "src/engine.js", "src/validation.js"]) assert.ok(files.includes(file), file);
});
