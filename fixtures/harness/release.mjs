// S28: packs one release file, runs every release check on that file, and writes the release record. It never publishes.
// Usage: node fixtures/harness/release.mjs --site <built reference> [--archive <release file>]
// It takes about four minutes. Without --archive it packs a new file into release/, which git ignores.
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { recordPath } from './baseline.mjs';
import { digest, readJson, root } from './lib.mjs';
import { openArchive, pack } from './sites.mjs';

const { values: options } = parseArgs({ options: { site: { type: 'string' }, archive: { type: 'string' } } });
if (!options.site) throw new Error('The visual checks need --site <built reference>.');
const run = promisify(execFile);
const repository = join(root, '..');
const manifest = await readJson(recordPath('evidence/reference-manifest.json'));
const archive = options.archive ? await openArchive(resolve(options.archive)) : await pack(join(repository, 'release'));
const work = await mkdtemp(join(tmpdir(), 'portfolio-release-'));
console.log(`Checking ${archive.file}\n${archive.digest}`);

const results = [];
/** Runs one check. Its last line is the summary it prints on success. */
async function check(id, criteria, args, env = {}) {
  const outcome = await run('node', args, { cwd: repository, env: { ...process.env, ...env }, maxBuffer: 1 << 28 }).then(({ stdout }) => ({ result: 'pass', stdout }), (error) => ({ result: 'fail', stdout: `${error.stdout ?? ''}\n${error.stderr ?? ''}` }));
  const tap = /^# pass (\d+)$/m.exec(outcome.stdout);
  const detail = tap ? `${tap[1]} tests pass, ${/^# fail (\d+)$/m.exec(outcome.stdout)[1]} fail` : outcome.stdout.trim().split('\n').at(-1);
  results.push({ id, criteria, tarballDigest: archive.digest, result: outcome.result, detail });
  console.log(`${outcome.result} ${id}: ${detail}`);
  if (outcome.result === 'fail') console.log(outcome.stdout.slice(-3000));
  return outcome.result === 'pass';
}
const harness = (name) => `fixtures/harness/${name}.mjs`;

// The unit tests read the repository's source, so they speak for the file only while both are the same.
await run('tar', ['-xzf', archive.file, '-C', work]);
const different = [];
for (const path of archive.files) if (digest(await readFile(join(work, 'package', path))) !== digest(await readFile(join(repository, path)))) different.push(path);
results.push({ id: 'same-as-source', criteria: ['S28.1'], tarballDigest: archive.digest, result: different.length ? 'fail' : 'pass', detail: different.length ? `different: ${different.join(', ')}` : `${archive.files.length} files are the repository's` });

const sites = join(work, 'sites');
if (await check('gate', ['S28.1'], [harness('gate'), '--archive', archive.file, '--work', sites, '--keep'])) {
  const built = ['--work', sites, '--site', resolve(options.site)];
  await Promise.all([
    check('visual/projects', ['S28.1', 'S28.4'], [harness('projects'), ...built]),
    (async () => {
      await check('visual/cv', ['S28.1', 'S28.4'], [harness('cv'), ...built]);
      await check('visual/home', ['S28.1', 'S28.4'], [harness('home'), ...built]);
      await check('visual/header', ['S28.1', 'S28.4'], [harness('header'), '--work', sites]);
    })(),
  ]);
}
const old = (react) => check(`package/node-18.15-react-${react.split('.')[0]}`, ['S28.2'], [harness('node18'), '--archive', archive.file, '--react', react]);
await Promise.all([old('18.3.1'), old('19.2.8')]);
await check('package/react-18-and-19', ['S28.2'], ['--test', 'test/packed.test.mjs'], { PORTFOLIO_ARCHIVE: archive.file });
await check('builder/P47', ['S28.3'], ['--test', '--test-name-pattern', 'S15.1, S15.4, and S15.5 build a multi-route', 'test/builder.test.mjs']);
await check('documentation', ['S28.5'], ['--test', 'test/readme.test.mjs']);
await check('clean-install', ['S28.9'], [harness('clean-install'), '--package', archive.file, '--integrity', archive.integrity]);
// npm takes the tag of a release file from the command only, so the tag is part of what is rehearsed.
const { name, version, license, publishConfig } = JSON.parse(await readFile(join(work, 'package/package.json'), 'utf8'));
const { stdout: dryOutput, stderr: dryNotice } = await run('npm', ['publish', archive.file, '--tag', publishConfig.tag, '--access', publishConfig.access, '--dry-run', '--json'], { cwd: work });
const dry = JSON.parse(dryOutput);
const listed = (dry.files ?? Object.values(dry)[0].files).map((file) => file.path).sort();
const same = JSON.stringify(listed) === JSON.stringify([...archive.files].sort()) && (dry.integrity ?? Object.values(dry)[0].integrity) === archive.integrity && dryNotice.includes(`with tag ${publishConfig.tag} and public access`);
results.push({ id: 'dry-run', criteria: ['S28.7'], tarballDigest: archive.digest, result: same ? 'pass' : 'fail', detail: `${listed.length} files, tag ${publishConfig.tag}, public access` });

await rm(work, { recursive: true, force: true });
const failed = results.filter((one) => one.result !== 'pass').map((one) => one.id);
const evidence = await Promise.all((await readdir(join(root, recordPath('evidence')))).filter((file) => /^(gate|cv|header|home|projects)-record\.json$/.test(file)).sort().map(async (file) => ({ file, digest: digest(await readFile(join(root, recordPath('evidence'), file))) })));
await mkdir(join(root, recordPath('evidence')), { recursive: true });
await writeFile(join(root, recordPath('evidence/release-record.json')), `${JSON.stringify({ version: 1, package: { name, version, license, distTag: publishConfig.tag }, archive: { file: basename(archive.file), digest: archive.digest, integrity: archive.integrity, files: listed }, reference: { id: manifest.id, label: manifest.label }, results: results.sort((a, b) => a.id.localeCompare(b.id)), evidence, published: false }, null, 1)}\n`);
console.log(failed.length ? `Not ready: ${failed.join(', ')}` : `Ready: ${results.length} checks pass on ${archive.digest} (${manifest.label}).`);
process.exitCode = failed.length ? 1 : 0;
