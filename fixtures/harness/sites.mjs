// Where the two package fixtures keep the things a checkpoint records, and how both are built from one archive.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { digest, readJson, root } from './lib.mjs';

const control = (label) => `label.szd-portfolio-filter:has(> span:text-is("${label}")) select`;
const packageHost = {
  projectsPath: '/projects',
  ready: '.szd-portfolio-results-header',
  controls: Object.fromEntries(['Updated', 'Categories', 'Technologies', 'Tags'].map((label) => [label, control(label)])),
  controlLabel: 'label.szd-portfolio-filter',
  search: '.szd-portfolio-search input',
  clearSearch: '.szd-portfolio-search-clear',
  clearAll: '.szd-portfolio-clear-all',
  mount: '.szd-portfolio-projects-view',
  filters: '.szd-portfolio-filter-bar',
  results: '.szd-portfolio-results-header',
  resultsText: '.szd-portfolio-results-count',
  grid: '.szd-portfolio-project-grid',
  card: '.szd-portfolio-project-grid .szd-portfolio-project',
  cardTitle: '.szd-portfolio-project-title',
  cardTag: 'button.szd-portfolio-tag',
  cardAge: '.szd-portfolio-project-age-label',
  cardBadge: '.szd-portfolio-project-recent',
  activeClass: 'none',
  viewMore: '.szd-portfolio-view-more',
  activeFilters: '.szd-portfolio-active-filters li',
  heading: '.szd-portfolio-project-header h1',
  summary: '.szd-portfolio-project-header .szd-portfolio-summary',
  statistic: '.szd-portfolio-project-stats .szd-portfolio-statistic', statisticValue: '.szd-portfolio-statistic-value', statisticLabel: '.szd-portfolio-statistic-label',
  backToFilters: '.szd-portfolio-back-to-filters',
};
export const portfolioHost = { ...packageHost, name: 'portfolio' };
export const clientHost = { ...packageHost, name: 'client', itemId: 'data-szd-portfolio-item' };

const run = promisify(execFile);
const npm = (cwd, args, env = {}) => run('npm', args, { cwd, env: { ...process.env, NO_UPDATE_NOTIFIER: '1', ...env }, maxBuffer: 1 << 26 });

export async function pack(folder) {
  await mkdir(folder, { recursive: true });
  const { stdout } = await npm(join(root, '..'), ['pack', '--json', '--pack-destination', folder]);
  return openArchive(join(folder, JSON.parse(stdout)[0].filename));
}

/** One archive: its checksums, and the files npm would publish from it. */
export async function openArchive(file) {
  const bytes = await readFile(file);
  const { stdout } = await run('tar', ['-tzf', file]);
  return { file, digest: digest(bytes), integrity: `sha512-${createHash('sha512').update(bytes).digest('base64')}`, files: stdout.trim().split('\n').map((path) => path.replace(/^package\//, '')) };
}

/** Copies a fixture, its lockfile and the archive to a folder outside the repository and installs them there. */
async function install(name, folder, archive) {
  await mkdir(folder, { recursive: true });
  await cp(join(root, name), folder, { recursive: true, filter: (path) => !/\/(node_modules|build|dist|\.docusaurus)(\/|$)/.test(path) });
  await copyFile(archive.file, join(folder, 'package.tgz'));
  const lock = JSON.parse(await readFile(join(folder, 'package-lock.json'), 'utf8'));
  const entry = lock.packages['node_modules/subzerodev-platform-ui-portfolio'];
  // The lockfile names the archive by content, so the install fails unless it is the recorded one.
  Object.assign(entry, { integrity: archive.integrity });
  await writeFile(join(folder, 'package-lock.json'), JSON.stringify(lock, null, 2));
  await npm(folder, ['ci', '--no-audit', '--no-fund']);
}

export async function buildPortfolio(folder, archive) {
  await install('portfolio', folder, archive);
  await npm(folder, ['run', 'build']);
  return { folder, site: join(folder, 'build'), base: '/' };
}

export async function buildClient(folder, archive) {
  await install('client-site', folder, archive);
  await mkdir(join(folder, 'payloads'), { recursive: true });
  for (const file of await readdir(join(root, 'client/payloads'))) if (file.endsWith('.json')) await copyFile(join(root, 'client/payloads', file), join(folder, 'payloads', file));
  // C12 changes this site's own base path and work route. Everything else is the same.
  const variants = { demo: { CLIENT_BASE: '/client-demo/', CLIENT_WORK_PATH: '/work' }, studio: { CLIENT_BASE: '/studio-demo/', CLIENT_WORK_PATH: '/case-studies' } };
  await Promise.all(Object.entries(variants).map(([name, env]) => npm(folder, ['run', 'build', '--', '--outDir', name], env)));
  return Object.fromEntries(Object.entries(variants).map(([name, env]) => [name, { folder, site: join(folder, name), base: env.CLIENT_BASE }]));
}

/** What the client's Projects cases read: its catalog in its own shape, and the settings that choose its bundled file. */
export async function clientInput(name, base) {
  const { work } = await readJson(`client/payloads/${name}.json`);
  return {
    id: `client:${name}`,
    catalog: work.map((item) => ({ id: item.key, title: item.name, modified: item.updated, tags: item.topics })),
    served: { [`${base}settings.json`]: { body: JSON.stringify({ source: 'bundled', bundled: name, fallback: 'client-site' }) } },
  };
}
