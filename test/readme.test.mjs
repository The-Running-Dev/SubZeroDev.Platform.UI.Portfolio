import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as blocks from "../src/blocks.js";
import { ComposedPage, validateComposedPageViewModelV1 } from "../src/index.js";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const [readme, blockTypes, types, styles] = await Promise.all(["README.md", "src/blocks.d.ts", "src/index.d.ts", "src/styles.css"].map(read));
const rows = new Map([...readme.matchAll(/^\| `(\w+)`[^|]*\| (.*) \|$/gm)].map(([, name, cells]) => [name, cells]));

test("S28.5 the README lists every block with its own props and marks the entry as prerelease", () => {
  assert.match(readme, /### `subzerodev-platform-ui-portfolio\/blocks` \(prerelease\)/);
  const shared = ["id", "className", "heading", "headingLevel", "renderLink", "renderIcon", "richTextSlots"];
  for (const name of shared) assert.ok(readme.includes(`\`${name}\``), name);
  const own = (name) => {
    const inline = new RegExp(`export function ${name}\\(props: ([\\s\\S]*?)\\): ReactElement;`).exec(blockTypes)?.[1];
    const declared = inline ?? new RegExp(`export interface ${name}Props \\{(.*)\\}`).exec(types)[1];
    // Only the outermost members are props; nested ones belong to a prop's type.
    let depth = 0;
    const outer = [...declared.slice(inline ? declared.indexOf("{") + 1 : 0)].filter((letter) => { if (letter === "{") depth += 1; const keep = depth === 0; if (letter === "}") depth -= 1; return keep; }).join("");
    return [...outer.matchAll(/readonly (\w+)(\??):/g)].map(([, prop, optional]) => (optional ? `*\`${prop}\`*` : `\`${prop}\``));
  };
  assert.ok(Object.keys(blocks).length > 25);
  for (const name of Object.keys(blocks)) assert.deepEqual(rows.get(name)?.split(", "), own(name), name);
  const slots = [...blockTypes.matchAll(/export function (\w+)\(props: (?:Omit<)?CVBlockProps/g)].map((match) => match[1]);
  assert.deepEqual([...readme.matchAll(/^\| `(\w+)` † \|/gm)].map((match) => match[1]).sort(), slots.sort());
});

test("S28.5 the README lists every style token", () => {
  const listed = [...readme.matchAll(/^\| `(--szd-portfolio-[a-z-]+)` \|/gm)].map((match) => match[1]).sort();
  assert.deepEqual(listed, [...new Set([...styles.matchAll(/var\((--szd-portfolio-[a-z-]+)/g)].map((match) => match[1]))].sort());
});

test("S28.5 the README's page from JSON is valid and renders, and its table has every section kind", () => {
  const example = JSON.parse(/```json\n([\s\S]*?)```/.exec(readme.slice(readme.indexOf("## One page from JSON")))[1]);
  const checked = validateComposedPageViewModelV1(example);
  assert.deepEqual(checked.issues ?? [], []);
  const markup = renderToStaticMarkup(React.createElement(ComposedPage, { model: checked.value }));
  let from = 0;
  for (const section of example.layout.sections) { const at = markup.indexOf(`id="${section.id}"`, from); assert.ok(at >= from, section.id); from = at; }
  const kinds = types.slice(types.indexOf("export type PageSectionV1"), types.indexOf("export interface PageLayoutV1"));
  const declared = [...kinds.matchAll(/"([a-z-]+)"/g)].map((match) => match[1]).sort();
  const table = readme.slice(readme.indexOf("| `kind` | Content |"), readme.indexOf("- A section shows all its items"));
  assert.deepEqual([...table.matchAll(/^\| `([a-z-]+)` \| `\w+` \|/gm)].map((match) => match[1]).sort(), declared);
});
