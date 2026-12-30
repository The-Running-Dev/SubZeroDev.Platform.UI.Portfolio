// S24.5: installs the packed package on Node 18.15 in an empty project, with engine checks on, and runs the package's tests there.
// Usage: node fixtures/harness/node18.mjs [--archive <release file>] [--react <version>]
import { execFile } from 'node:child_process';
import { cp, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { root } from './lib.mjs';
import { openArchive, pack } from './sites.mjs';

const { values: options } = parseArgs({ options: { archive: { type: 'string' }, react: { type: 'string', default: '18.3.1' } } });
const run = promisify(execFile);
const work = await mkdtemp(join(tmpdir(), 'portfolio-node18-'));
const problems = [];
// The versions that shipped together.
await run('npm', ['install', '--prefix', join(work, 'tools'), '--no-audit', '--no-fund', 'node@18.15.0', 'npm@9.5.0']);
const node = join(work, 'tools/node_modules/node/bin');
const env = { ...process.env, PATH: `${node}${delimiter}${process.env.PATH}`, NO_UPDATE_NOTIFIER: '1', npm_config_engine_strict: 'true' };
const old = (args, cwd) => run(join(node, 'node'), args, { cwd, env, maxBuffer: 1 << 26 }).catch((error) => error);
const version = (await old(['--version'])).stdout.trim();

const archive = options.archive ? await openArchive(options.archive) : await pack(join(work, 'archive'));
const app = join(work, 'app');
await mkdir(app);
await writeFile(join(app, 'package.json'), '{ "name": "app", "private": true, "type": "module" }');
const installed = await old([join(work, 'tools/node_modules/npm/bin/npm-cli.js'), 'install', '--no-audit', '--no-fund', archive.file, `react@${options.react}`, `react-dom@${options.react}`], app);
if (installed.code) problems.push(`the install failed: ${installed.stderr}`);
const names = (await readdir(join(app, 'node_modules'))).filter((name) => !name.startsWith('.'));
if (names.some((name) => /masthead|docusaurus/.test(name))) problems.push(`installed ${names.join(', ')}`);

// The tests run beside the installed copy, not the repository's source.
await cp(join(app, 'node_modules/subzerodev-platform-ui-portfolio/src'), join(app, 'src'), { recursive: true });
await cp(join(root, '../test'), join(app, 'test'), { recursive: true });
await cp(root, join(app, 'fixtures'), { recursive: true, filter: (path) => !/node_modules|screenshots/.test(path) });
await cp(join(root, '../README.md'), join(app, 'README.md'));
const tested = await old(['--test', ...['portfolio', 'browser', 'projects', 'blocks', 'links', 'engine', 'location', 'composable-validators'].map((name) => `test/${name}.test.mjs`)], app);
const total = Number(/# pass (\d+)/.exec(tested.stdout)?.[1] ?? 0);
const failed = Number(/# fail (\d+)/.exec(tested.stdout)?.[1] ?? -1);
if (failed !== 0 || total === 0) problems.push(`tests: ${total} passed, ${failed} failed\n${[...tested.stdout.matchAll(/^not ok.*$/gm)].join('\n')}\n${tested.stdout.slice(-3000)}`);
await rm(work, { recursive: true, force: true });
console.log(problems.length ? problems.join('\n') : `Node ${version}, React ${options.react}: installed ${names.join(', ')}; ${total} tests pass.`);
process.exitCode = problems.length ? 1 : 0;
