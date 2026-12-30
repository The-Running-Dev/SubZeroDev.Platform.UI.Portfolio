// Names the comparison each checkpoint uses, from "Evidence records" in design/20-contract.md.
//   legacy-visible     the fixture must show what the reference shows
//   carried-history    write method, delay, entry count and traversal must match the reference
//   canonical-history  the reference address or writes are evidence only; the fixture is scored on the independent cases
//   canonical          an independent expectation, scored on the fixture alone
//   harness-setup      arranges the page and is not scored
import { readdir, readFile, writeFile } from 'node:fs/promises';

const read = async (folder) => (await Promise.all((await readdir(new URL(folder, import.meta.url))).filter((name) => /^[A-Z]\d?\.json$/.test(name)).sort().map(async (name) => JSON.parse(await readFile(new URL(`${folder}${name}`, import.meta.url), 'utf8'))))).flat();
const CARRIED = /^(Choose (?!.* in Updated).*|Press the (?!disabled).*|Back|Forward|Wait .*)/;
const result = {};
for (const item of await read('./legacy/')) result[`legacy:${item.id}`] = item.checkpoints.map(({ action }) => action.startsWith('Setup:') ? ['harness-setup'] : ['legacy-visible', CARRIED.test(action) ? 'carried-history' : 'canonical-history']);
for (const item of await read('./canonical/')) result[`canonical:${item.id}`] = item.checkpoints.map(({ action }) => action.startsWith('Setup:') ? ['harness-setup', 'canonical'] : ['canonical']);
await writeFile(new URL('./comparisons.json', import.meta.url), `{\n${Object.entries(result).map(([id, list]) => `${JSON.stringify(id)}:${JSON.stringify(list)}`).join(',\n')}\n}\n`);
