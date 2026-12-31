import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { recorded } from "./composable.mjs";
import { recordPath } from "../fixtures/harness/baseline.mjs";

const record = await recorded(recordPath("evidence/header-record.json"));
const folder = new URL(`../fixtures/${recordPath("evidence/screenshots/s24-headers")}/`, import.meta.url);

test("S24.2 to S24.4 the stored header record passes and covers both sites, sizes and themes", () => {
  assert.deepEqual(record.items.filter((item) => item.result !== "pass"), []);
  const has = (id) => record.items.some((item) => item.id === id);
  for (const host of ["portfolio", "client"]) for (const id of ["settings/keyboard", "settings/reload", "settings/no-storage", "menu/opens-by-keyboard", "menu/escape-closes", "menu/button-closes"]) assert.ok(has(`${host}/${id}`), `${host}/${id}`);
  const views = ["home", "projects", "cv"].flatMap((page) => ["light", "dark"].flatMap((theme) => [`${page}-header-1440x900-${theme}`, `${page}-header-390x844-${theme}`, `${page}-menu-open-390x844-${theme}`]));
  assert.deepEqual(views.filter((view) => !has(`portfolio/screenshot/portfolio-${view}.png`)), []);
});

test("S24.4 every header screenshot is the recorded one", async () => {
  assert.deepEqual((await readdir(folder)).sort(), record.screenshots.map((shot) => shot.file).sort());
  for (const shot of record.screenshots) assert.equal(`sha256:${createHash("sha256").update(await readFile(new URL(shot.file, folder))).digest("hex")}`, shot.digest, shot.file);
});
