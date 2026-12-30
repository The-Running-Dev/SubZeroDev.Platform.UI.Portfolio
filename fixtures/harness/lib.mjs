// Browser harness shared by the reference and, from S23, the package fixtures.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const digest = (bytes) => `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
export const readJson = async (path) => JSON.parse(await readFile(join(root, path), 'utf8'));

export const START = { now: '2025-08-15T12:00:00.000Z', timeZone: 'UTC', locale: 'en-US', viewport: '1440x900', session: 'fresh' };
export const SOURCES = {
  'projects.json': 'https://the-running-dev.github.io/Data/portfolio/projects.json',
  'portfolioData.json': 'https://the-running-dev.github.io/Data/portfolio/portfolioData.json',
  'cvData.json': 'https://the-running-dev.github.io/Data/portfolio/cvData.json',
};

export const chromium = () => createRequire(import.meta.url)('playwright').chromium;

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webp': 'image/webp' };

/** Serves a built site under its base path with the lookup order of the deployed nginx.conf. */
export async function serve(siteDir, { base = '/', spa = false } = {}) {
  const server = createServer(async (request, response) => {
    const asked = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    if (!asked.startsWith(base)) return response.writeHead(404).end();
    const path = asked.slice(base.length - 1);
    // A single-page site answers every address without a file extension with its one page.
    for (const candidate of [path, `${path}.html`, join(path, 'index.html'), ...(spa && !extname(path) ? ['index.html'] : [])]) {
      try {
        const body = await readFile(join(siteDir, candidate));
        return response.writeHead(200, { 'content-type': types[extname(candidate)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
      } catch { /* next candidate */ }
    }
    return response.writeHead(404).end();
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((done) => server.close(done)) };
}

/** Input bytes with their identity. `kind` is "snapshot" for public data and "catalog" for synthetic data. */
export async function inputs(snapshotId, projectsCatalog) {
  const files = {};
  for (const name of Object.keys(SOURCES)) {
    const path = name === 'projects.json' && projectsCatalog ? `baseline/catalogs/${projectsCatalog}.json` : `baseline/snapshots/${snapshotId}/${name}`;
    const bytes = await readFile(join(root, path));
    files[name] = { bytes, digest: digest(bytes), snapshotId: name === 'projects.json' && projectsCatalog ? `catalog:${projectsCatalog}` : snapshotId };
  }
  return files;
}

/**
 * Opens a page in a fresh context. Public data comes only from `files`; any other
 * off-origin request is refused and recorded, so nothing can fall through to live data.
 */
export async function openPage(browser, { origin, files, now = START.now, frozen = true, served = {}, viewport = { width: 1440, height: 900 }, colorScheme = 'light', scale = 1, touch = false, timeZone = START.timeZone }) {
  const context = await browser.newContext({ viewport, timezoneId: timeZone, locale: START.locale, colorScheme, deviceScaleFactor: scale, ...(touch ? { hasTouch: true, isMobile: true } : {}), serviceWorkers: 'block' });
  const observed = [];
  const refused = [];
  const problems = [];
  await context.route('**/*', async (route) => {
    const url = route.request().url();
    // `served` stands for files on the site's own server that a case replaces; `served[path]` with no body never answers.
    const path = url.startsWith(origin) ? new URL(url).pathname : url.split('?')[0];
    if (served[path]) return served[path].body === undefined ? undefined : route.fulfill({ status: 200, contentType: 'application/json', ...served[path] });
    if (url.startsWith(origin)) return route.continue();
    const name = Object.keys(SOURCES).find((key) => SOURCES[key] === url.split('?')[0]);
    if (!name || !files?.[name]) { refused.push(url); return route.abort(); }
    return route.fulfill({ status: 200, body: files[name].bytes, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => problems.push(error.message));
  const pending = [];
  page.on('response', (response) => {
    const name = Object.keys(SOURCES).find((key) => SOURCES[key] === response.url().split('?')[0]);
    if (name && files?.[name]) pending.push(response.body().then((body) => observed.push({ inputName: name, snapshotId: files[name].snapshotId, observedDigest: digest(body), matches: digest(body) === files[name].digest }), (error) => { if (!page.isClosed()) throw error; }));
  });
  if (frozen) await page.clock.setFixedTime(new Date(now));
  else { await page.clock.install({ time: new Date(Date.parse(now) - 60000) }); await page.clock.pauseAt(new Date(now)); }
  // Records every history call the page makes. `setup` marks calls the harness makes itself.
  await page.addInitScript(() => {
    const recorder = { token: Math.random().toString(36).slice(2), writes: [], timers: [], setup: false };
    window.__recorder = recorder;
    for (const method of ['pushState', 'replaceState']) {
      const original = history[method];
      history[method] = function (state, title, url) {
        const before = location.pathname + location.search + location.hash;
        const result = original.call(this, state, title, url);
        const after = location.pathname + location.search + location.hash;
        recorder.writes.push({ method: method === 'pushState' ? 'push' : 'replace', atMs: Date.now(), from: before, to: after, setup: recorder.setup });
        return result;
      };
    }
    // Pending debounced writes: both hosts delay facet and search writes by 200 ms.
    const { setTimeout: schedule, clearTimeout: cancel } = window;
    window.setTimeout = function (callback, delay, ...rest) {
      if (delay !== 200 || typeof callback !== 'function') return schedule.call(window, callback, delay, ...rest);
      const timer = { due: Date.now() + delay, open: true };
      timer.id = schedule.call(window, (...args) => { timer.open = false; callback(...args); }, delay, ...rest);
      recorder.timers.push(timer);
      return timer.id;
    };
    window.clearTimeout = function (id) {
      for (const timer of recorder.timers) if (timer.id === id) timer.open = false;
      return cancel.call(window, id);
    };
  });
  return { context, page, observed, refused, problems, settle: () => Promise.all(pending) };
}

export async function fromPool(items, size, worker) {
  const results = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) { const index = next++; results[index] = await worker(items[index]); }
  }));
  return results;
}

export const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const shortIds = { 'Z Canvas': 'canvas', 'M Charts': 'charts', 'B Plain': 'plain', 'A Portal': 'portal' };
export const projectId = (title) => shortIds[title] ?? slug(title);

/** Flattens the reference's projects.json shape. */
export const flatten = (bytes) => JSON.parse(bytes).flatMap((category) => category.subCategories.flatMap((sub) =>
  sub.projects.map((project) => ({ id: projectId(project.title), title: project.title.trim(), modified: project.lastModified, tags: project.tags ?? [] }))));

const DAY = 86400000;
const monthsBefore = (now, months) => { const d = new Date(now); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - months, d.getUTCDate()); };
/** Whether a date belongs to a displayed range, at the UTC test clock. */
export function inRange(range, modified, now) {
  if (range === 'All Time') return true;
  const year = monthsBefore(now, 12);
  if (range === 'Older than 1 Year') return !modified || Date.parse(modified) < year;
  const months = { 'Most Recent': 6, 'Last 6 Months': 6, 'Last Month': 1, 'Last 3 Months': 3, 'Last Year': 12 }[range];
  if (months === undefined) throw new Error(`Unknown range ${range}`);
  return Boolean(modified) && Date.parse(modified) >= monthsBefore(now, months);
}
export { DAY };
