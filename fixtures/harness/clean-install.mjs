// S28.9: installs one exact version in an empty folder and renders one block and one page from it.
// Usage: node fixtures/harness/clean-install.mjs --package <release file or name@version> [--integrity <sha512-...>]
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs, promisify } from 'node:util';

const { values: options } = parseArgs({ options: { package: { type: 'string' }, integrity: { type: 'string' } } });
if (!options.package) throw new Error('Name the release file or version with --package.');
const run = promisify(execFile);
const folder = await mkdtemp(join(tmpdir(), 'portfolio-clean-'));
await writeFile(join(folder, 'package.json'), '{ "name": "clean", "private": true, "type": "module" }');
// An own cache, so that nothing comes from an earlier install.
await run('npm', ['install', '--no-audit', '--no-fund', '--cache', join(folder, '.cache'), options.package, 'react', 'react-dom'], { cwd: folder });
const { packages } = JSON.parse(await readFile(join(folder, 'package-lock.json'), 'utf8'));
const { version, integrity } = packages['node_modules/subzerodev-platform-ui-portfolio'];
await writeFile(join(folder, 'render.mjs'), `
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ComposedPage, validateComposedPageViewModelV1 } from 'subzerodev-platform-ui-portfolio';
import { ProjectCard } from 'subzerodev-platform-ui-portfolio/blocks';
const project = { id: 'one', title: 'One project', summary: 'A summary.', categoryIds: [], tags: ['tag'], technologies: [], links: [] };
const page = validateComposedPageViewModelV1({ version: 1, content: { hero: { title: 'A page' }, projects: [project] }, layout: { version: 1, sections: [{ kind: 'hero', id: 'intro' }, { kind: 'projects', id: 'work', heading: 'Work' }] } });
const block = renderToStaticMarkup(React.createElement(ProjectCard, { project }));
const whole = renderToStaticMarkup(React.createElement(ComposedPage, { model: page.value }));
if (!/<article[^>]*>.*One project.*<\\/article>/.test(block)) throw new Error('the block did not render');
if (!/<h1[^>]*>A page<\\/h1>.*Work.*One project/.test(whole)) throw new Error('the page did not render');
console.log('React ' + React.version);
`);
const { stdout } = await run('node', ['render.mjs'], { cwd: folder });
await rm(folder, { recursive: true, force: true });
if (options.integrity && options.integrity !== integrity) throw new Error(`the installed archive is ${integrity}, not ${options.integrity}`);
console.log(`${version} installs in an empty folder and renders one block and one page with ${stdout.trim()}. ${integrity}`);
