import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";

const evidence = (file) => readFile(new URL(`../fixtures/evidence/${file}`, import.meta.url));
const record = JSON.parse(await evidence("release-record.json"));
const manifest = JSON.parse(await evidence("reference-manifest.json"));

test("S28.1 every release check passed on the one recorded file", () => {
  assert.match(record.archive.digest, /^sha256:[0-9a-f]{64}$/);
  for (const one of record.results) assert.deepEqual([one.result, one.tarballDigest], ["pass", record.archive.digest], one.id);
  const covered = new Set(record.results.flatMap((one) => one.criteria));
  assert.deepEqual(["S28.1", "S28.2", "S28.3", "S28.4", "S28.5", "S28.7", "S28.9"].filter((id) => !covered.has(id)), []);
  for (const id of ["gate", "visual/cv", "visual/header", "visual/home", "visual/projects", "builder/P47", "package/node-18.15-react-18", "package/node-18.15-react-19", "package/react-18-and-19", "same-as-source", "clean-install", "dry-run"]) assert.ok(record.results.some((one) => one.id === id), id);
});

test("S28.1 the detailed records are the ones that run wrote", async () => {
  assert.deepEqual(record.evidence.map((one) => one.file), ["cv-record.json", "gate-record.json", "header-record.json", "home-record.json", "projects-record.json"]);
  for (const one of record.evidence) assert.equal(`sha256:${createHash("sha256").update(await evidence(one.file)).digest("hex")}`, one.digest, one.file);
  assert.equal(JSON.parse(await evidence("gate-record.json")).tarballDigest, record.archive.digest);
});

test("S28.4 the record uses the manifest's label", () => {
  assert.deepEqual(record.reference, { id: manifest.id, label: manifest.label });
});
