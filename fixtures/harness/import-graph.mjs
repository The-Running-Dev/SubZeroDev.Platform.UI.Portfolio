// Lists every source an installed entry point reaches, including lazy imports and CSS assets.
import { readFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { digest } from './lib.mjs';

const scripts = /(?:^|[\s;}])(?:import|export)\s*(?:[^'"();]*?\sfrom\s*)?['"]([^'"]+)['"]|\bimport\(\s*(['"]([^'"]+)['"]|[^)]*)\s*\)/g;
const styles = /@import\s+(?:url\()?['"]?([^'")\s;]+)|url\(\s*['"]?([^'")]+)/g;

/** Returns the package files and the outside modules reached from one entry of an installed package. */
export async function reach(packageFolder, entry) {
  const files = new Map();
  const outside = new Set();
  const visit = async (file) => {
    const name = relative(packageFolder, file);
    if (files.has(name)) return;
    const source = await readFile(file, 'utf8');
    files.set(name, digest(source));
    const found = file.endsWith('.css') ? [...source.matchAll(styles)].map((match) => match[1] ?? match[2]) : [...source.matchAll(scripts)].map((match) => match[1] ?? match[3] ?? `computed: ${match[2]}`);
    for (const target of found) if (target.startsWith('.')) await visit(join(dirname(file), target)); else outside.add(target);
  };
  await visit(join(packageFolder, entry));
  return { files: [...files].map(([name, checksum]) => ({ name, checksum })).sort((a, b) => a.name.localeCompare(b.name)), outside: [...outside].sort() };
}

// What must never appear in the source a site loads: the reference's framework, its header package, its data and its old links.
const foreign = [/docusaurus/i, /masthead/i, /subzerodev\.com/i, /the-running-dev/i, /boyan/i, /derivco/i, /fixtures?\//i, /['"`]category-|all-tags|__portfolio_missing/, /['"`]\/(projects|cv)\b/, /portfolioData|cvData|projects\.json/];

export async function graphProblems(packageFolder, entries) {
  const problems = [];
  const evidence = [];
  for (const [id, entry] of Object.entries(entries)) {
    const { files, outside } = await reach(packageFolder, entry);
    evidence.push(`${id} reaches ${files.map((file) => `${file.name} ${file.checksum}`).join(', ')}; outside the package: ${outside.join(', ') || 'nothing'}`);
    const allowed = new Set(['react', ...(id === './browser' ? ['react-dom/client'] : [])]);
    for (const name of outside) if (!allowed.has(name)) problems.push(`${id} reaches ${name}`);
    for (const { name } of files) {
      if (id !== './browser' && /builder|browser|data-json|cli|command/.test(name)) problems.push(`${id} reaches ${name}`);
      const source = await readFile(join(packageFolder, name), 'utf8');
      for (const pattern of foreign) { const match = pattern.exec(source); if (match) problems.push(`${id}: ${name} contains ${match[0]}`); }
    }
  }
  return { problems, evidence };
}
