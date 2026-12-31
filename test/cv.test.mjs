import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { recorded } from "./composable.mjs";
import { recordPath } from "../fixtures/harness/baseline.mjs";

const record = await recorded(recordPath("evidence/cv-record.json"));
const folder = new URL(`../fixtures/${recordPath("evidence/screenshots/s25-cv")}/`, import.meta.url);

test("S25.1 to S25.6 the stored CV record passes and covers every part, link, size and theme", () => {
  assert.deepEqual(record.items.filter((item) => item.result !== "pass"), []);
  const has = (id) => record.items.some((item) => item.id === id);
  const views = ["section-navigation", "side-dates"].flatMap((view) => ["1440x900", "390x844"].flatMap((size) => ["light", "dark"].map((theme) => `portfolio/screenshot/portfolio-cv-${view}-${size}-${theme}.png`)));
  const pages = ["1440", "390"].flatMap((width) => ["light", "dark"].map((theme) => `portfolio/whole-page/${width}-${theme}`));
  const links = ["tech", "experience", "projects", "opensource", "timeline-projects", "education", "top"].map((id) => `portfolio/links/${id}`);
  const wanted = [...views, ...pages, ...links, "portfolio/parts/count", ...["linked-only-with-the-exact-tag", "ops-is-text", "as-reference", "keyboard", "destinations", "same-1440-light", "same-1440-dark", "same-390-light", "same-390-dark"].map((part) => `portfolio/tags/${part}`), "portfolio/parts/dates-as-given", "portfolio/rich-text/named-slot", "client/about/order", "client/about/links", "client/about/nothing-left-behind", "client/blocks-without-a-cv-model"];
  assert.deepEqual(wanted.filter((id) => !has(id)), []);
});

test("S25.6 only the named differences from the live page are accepted", () => {
  assert.deepEqual(Object.keys(record.exceptions), ["phone-location", "impact-label"]);
  const differing = record.items.filter((item) => /differs? /.test(item.detail ?? "") && !/no pixel differs/.test(item.detail)).map((item) => item.id);
  assert.deepEqual(differing.filter((id) => !/390/.test(id)), []);
  for (const item of record.items.filter((one) => differing.includes(one.id))) assert.match(item.detail, /\(phone-location\)(; \d{1,3} pixels differ, at the arrows after links)?$/);
});

test("S25.6 every CV screenshot is the recorded one", async () => {
  assert.deepEqual((await readdir(folder)).sort(), record.screenshots.map((shot) => shot.file).sort());
  for (const shot of record.screenshots) assert.equal(`sha256:${createHash("sha256").update(await readFile(new URL(shot.file, folder))).digest("hex")}`, shot.digest, shot.file);
});
