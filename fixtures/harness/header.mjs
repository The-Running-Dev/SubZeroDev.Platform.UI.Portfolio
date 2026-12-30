// S24: each site's header. Runs the settings and the phone menu in both sites, takes the header screenshots and compares Portfolio's with the live site's.
// Usage: node fixtures/harness/header.mjs [--work <folder of a gate build>] [--check]
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, digest, fromPool, inputs, openPage, readJson, root, serve } from './lib.mjs';
import { buildClient, buildPortfolio, clientInput, pack } from './sites.mjs';

const { values: options } = parseArgs({ options: { work: { type: 'string' }, check: { type: 'boolean', default: false } } });
const manifest = await readJson('evidence/reference-manifest.json');
const snapshot = await readJson('evidence/snapshot-portfolio-2026-12-29.json');
const now = snapshot.inputs[0].capturedAt;
const work = options.work ?? await mkdtemp(join(tmpdir(), 'portfolio-header-'));
const sites = options.work
  ? { portfolio: join(work, 'portfolio/build'), client: join(work, 'client/demo') }
  : await pack(join(work, 'archive')).then((archive) => Promise.all([buildPortfolio(join(work, 'portfolio'), archive), buildClient(join(work, 'client'), archive)])).then(([portfolio, client]) => ({ portfolio: portfolio.site, client: client.demo.site }));
const servers = { portfolio: await serve(sites.portfolio), client: await serve(sites.client, { base: '/client-demo/', spa: true }) };
const browser = await chromium().launch();
const wide = { width: 1440, height: 900 };
const narrow = { width: 390, height: 844 };

const hosts = {
  portfolio: {
    pages: { home: '/', projects: '/projects', cv: '/cv' }, ready: '.fixture-content .szd-portfolio-entry', defaultTheme: 'dark', themeKey: 'theme', sizeKey: 'portfolio-text-size', readerKey: 'portfolio-reader-mode',
    size: 'Standard', other: 'Large', reader: 'Reader mode', brand: 'SubZeroDev Portfolio', current: ['Portfolio', 'Projects', 'CV/Resume'],
    open: 'Toggle navigation bar', menu: '.navbar-sidebar', links: ['Portfolio', 'Projects', 'CV/Resume'],
  },
  client: {
    pages: { home: '/client-demo/', work: '/client-demo/work', profile: '/client-demo/profile' }, ready: 'main .szd-portfolio-entry', defaultTheme: 'light', themeKey: 'mira-theme', sizeKey: 'mira-letters', readerKey: 'mira-plain',
    size: 'Regular', other: 'Big', reader: 'Plain reading', brand: 'Mira Vale', current: ['Studio', 'Work', 'Profile'],
    open: 'Menu', menu: '#pages', links: ['Studio', 'Work', 'Profile', 'About'],
  },
};

const items = [];
const problems = [];
const check = (id, ok, detail = '') => { items.push({ id, result: ok ? 'pass' : 'fail', ...(detail ? { detail } : {}) }); if (!ok) problems.push(`${id}: ${detail}`); };

async function open(host, path, { viewport = wide, theme } = {}) {
  const served = host === 'client' ? (await clientInput('client-site', '/client-demo/')).served : {};
  const session = await openPage(browser, { origin: servers[host].origin, files: await inputs(snapshot.id), served, now, viewport });
  if (theme) await session.context.addInitScript(([key, value]) => { if (!sessionStorage.getItem('set')) { localStorage.setItem(key, value); sessionStorage.setItem('set', '1'); } }, [hosts[host].themeKey, theme]);
  await session.page.goto(servers[host].origin + path);
  await session.page.locator(hosts[host].ready).first().waitFor();
  return session;
}
const state = (page) => page.evaluate(() => {
  const root = document.documentElement;
  return { size: root.getAttribute('data-szd-portfolio-text-size'), reader: root.getAttribute('data-szd-portfolio-reader-mode') ?? 'off', theme: root.dataset.theme ?? 'light', fontSize: getComputedStyle(root).fontSize, background: getComputedStyle(root).backgroundColor, family: getComputedStyle(document.querySelector('.fixture-content, main')).maxWidth };
});

// --- Settings (S24.2) -------------------------------------------------------------

/** Portfolio has one text-size button that moves to the next size. The client has one for each size. */
const sizeControl = (page, name, label) => (name === 'portfolio' ? page.getByRole('button', { name: /^Text size: / }) : page.getByRole('radio', { name: label, exact: true }));

async function settings(name) {
  const host = hosts[name];
  const { page, context, problems: thrown } = await open(name, host.pages.home);
  const sizeButton = (label) => sizeControl(page, name, label);
  const sizeShown = async (label) => (name === 'portfolio' ? await page.locator('.szd-portfolio-text-size-cycle').textContent() === `Text size: ${label}` : await sizeButton(label).getAttribute('aria-checked') === 'true');
  const reader = page.getByRole('checkbox', { name: host.reader });
  const theme = page.locator('.szd-portfolio-theme-toggle');
  const before = await state(page);
  check(`${name}/settings/defaults`, before.theme === host.defaultTheme && await sizeShown(host.size) && !await reader.isChecked(), JSON.stringify(before));

  await sizeButton(host.other).focus();
  await page.keyboard.press('Enter');
  await reader.focus();
  await page.keyboard.press('Space');
  await theme.focus();
  await page.keyboard.press('Enter');
  const after = await state(page);
  const changed = async () => ({ size: await sizeShown(host.other), reader: await reader.isChecked(), theme: await theme.getAttribute('data-szd-portfolio-theme') });
  const opposite = host.defaultTheme === 'dark' ? 'light' : 'dark';
  const good = (seen, shown) => seen.theme === opposite && seen.reader === 'true' && seen.fontSize !== before.fontSize && seen.background !== before.background && seen.family !== before.family && shown.size && shown.reader && shown.theme === opposite;
  check(`${name}/settings/keyboard`, good(after, await changed()), JSON.stringify(after));

  const saved = await page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), [host.sizeKey, host.readerKey, host.themeKey]);
  check(`${name}/settings/saved`, saved[0] === after.size && saved[1] === 'true' && saved[2] === opposite, saved.join(', '));

  // The page changes before its scripts run, so the saved size and theme never flash.
  await page.reload();
  await page.locator(host.ready).first().waitFor();
  const reloaded = await state(page);
  check(`${name}/settings/reload`, JSON.stringify(reloaded) === JSON.stringify(after) && good(reloaded, await changed()), JSON.stringify(reloaded));
  await page.goto(servers[name].origin + Object.values(host.pages)[2]);
  await page.locator('.szd-portfolio-entry').first().waitFor();
  check(`${name}/settings/other-page`, good(await state(page), await changed()));
  if (name === 'portfolio') {
    const seen = [];
    for (let press = 0; press < 3; press += 1) { await sizeButton().click(); const { size, fontSize } = await state(page); seen.push(`${await sizeButton().textContent()} ${size} ${fontSize}`); }
    check(`${name}/settings/sizes-in-turn`, seen.join() === 'Text size: Small small 16px,Text size: Standard standard 18px,Text size: Large large 20px', seen.join());
  }
  check(`${name}/settings/errors`, thrown.length === 0, thrown.join('; '));
  await context.close();

  // A browser that refuses storage still changes the page, for this visit only.
  const blocked = await openPage(browser, { origin: servers[name].origin, files: await inputs(snapshot.id), served: name === 'client' ? (await clientInput('client-site', '/client-demo/')).served : {}, now });
  await blocked.page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('refused', 'SecurityError'); } }); });
  await blocked.page.goto(servers[name].origin + host.pages.home);
  await blocked.page.locator(host.ready).first().waitFor();
  await sizeControl(blocked.page, name, host.other).click();
  await blocked.page.getByRole('checkbox', { name: host.reader }).click();
  await blocked.page.locator('.szd-portfolio-theme-toggle').click();
  const without = await state(blocked.page);
  check(`${name}/settings/no-storage`, without.size === after.size && without.reader === 'true' && without.theme === opposite && blocked.problems.length === 0, `${JSON.stringify(without)} ${blocked.problems.join('; ')}`);
  await blocked.context.close();
}

// --- Identity, navigation and the phone menu (S24.1, S24.3) ----------------------------

async function navigation(name) {
  const host = hosts[name];
  for (const [index, path] of Object.values(host.pages).entries()) {
    const { page, context } = await open(name, path);
    const found = await page.evaluate(() => ({ brand: document.querySelector('.mh-brand')?.textContent, mastheads: document.querySelectorAll('.mh-masthead').length, current: [...document.querySelectorAll('.mh-nav-slot [aria-current=page]')].filter((link) => link.getClientRects().length).map((link) => link.textContent), inPackage: document.querySelectorAll('[class*=szd-portfolio] .mh-masthead').length }));
    check(`${name}/identity/${path}`, found.brand === host.brand && found.mastheads === 1 && found.inPackage === 0 && found.current.join() === host.current[index], JSON.stringify(found));
    await context.close();
  }

  const { page, context, problems: thrown } = await open(name, host.pages.home, { viewport: narrow });
  const button = page.getByRole('button', { name: host.open, exact: true });
  const menu = page.locator(host.menu);
  const focused = () => page.evaluate(() => { const at = document.activeElement; return at.getAttribute('aria-label') ?? at.textContent; });
  const shown = async () => (await Promise.all(host.links.map((label) => menu.getByRole('link', { name: label, exact: true }).isVisible().catch(() => false)))).every(Boolean);
  const settled = () => page.waitForTimeout(400);
  const closed = async (how) => { await settled(); check(`${name}/menu/${how}`, !await shown() && await button.getAttribute('aria-expanded') === 'false' && await focused() === host.open, `focus on ${await focused()}, links shown: ${await shown()}`); };

  check(`${name}/menu/starts-closed`, !await shown() && await button.getAttribute('aria-expanded') === 'false');
  await button.focus();
  await page.keyboard.press('Enter');
  await settled();
  // A trial click fails when the link is cut off, off screen or covered.
  let reachable = '';
  for (const label of host.links) await menu.getByRole('link', { name: label, exact: true }).click({ trial: true, timeout: 2000 }).catch((error) => { reachable += `${label}: ${error.message.split('\n')[0]} `; });
  check(`${name}/menu/opens-by-keyboard`, await shown() && reachable === '' && await button.getAttribute('aria-expanded') === 'true', reachable);
  const visited = [];
  for (let step = 0; step < host.links.length + 2; step += 1) { visited.push(await focused()); await page.keyboard.press('Tab'); }
  check(`${name}/menu/tab-order`, host.links.every((label, index) => visited.indexOf(label) === visited.indexOf(host.links[0]) + index && visited.includes(label)), visited.join(', '));
  if (name === 'portfolio') {
    check(`${name}/menu/keeps-focus`, await menu.evaluate((element) => element.contains(document.activeElement)), await focused());
    await page.getByRole('button', { name: 'Close navigation bar' }).focus();
    await page.keyboard.press('Shift+Tab');
    check(`${name}/menu/keeps-focus-backwards`, await focused() === host.links.at(-1), await focused());
  }
  await page.keyboard.press('Escape');
  await closed('escape-closes');
  await button.click();
  await settled();
  await (name === 'portfolio' ? page.getByRole('button', { name: 'Close navigation bar' }) : button).click();
  await closed('button-closes');
  if (name === 'portfolio') {
    await button.click();
    await settled();
    await page.mouse.click(narrow.width - 10, 600);
    await closed('outside-closes');
  }
  await button.click();
  await settled();
  await menu.getByRole('link', { name: host.links[1], exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.waitForURL(`**${Object.values(host.pages)[1]}`);
  await page.locator('.szd-portfolio-results-header').waitFor();
  await settled();
  check(`${name}/menu/link-goes-to-page`, !await shown() && await button.getAttribute('aria-expanded') === 'false', page.url());
  check(`${name}/menu/errors`, thrown.length === 0, thrown.join('; '));
  await context.close();

  for (const width of [320, 390, 768, 1440]) {
    const { page: sized, context: own } = await open(name, host.pages.home, { viewport: { width, height: 844 } });
    const overflow = await sized.evaluate(() => { const header = document.querySelector('.mh-masthead'); return [...header.querySelectorAll('*')].filter((element) => { const box = element.getBoundingClientRect(); return box.width > 0 && box.right > innerWidth + 0.5 && !element.closest('.navbar-sidebar'); }).map((element) => element.className || element.tagName); });
    check(`${name}/fits/${width}`, overflow.length === 0, overflow.join(', '));
    await own.close();
  }
}

// --- Screenshots (S24.4) ---------------------------------------------------------------

/** Compares the top left part of two screenshots, and returns the box around the pixels that differ. */
const compare = (page, reference, actual, width, height) => page.evaluate(async ([a, b, columns, rows]) => {
  const pixels = async (data) => { const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode(); const canvas = new OffscreenCanvas(columns, rows); const context = canvas.getContext('2d'); context.drawImage(image, 0, 0); return context.getImageData(0, 0, columns, rows).data; };
  const [one, two] = [await pixels(a), await pixels(b)];
  const found = [];
  for (let at = 0; at < one.length; at += 4) if (Math.max(...[0, 1, 2].map((channel) => Math.abs(one[at + channel] - two[at + channel]))) > 8) found.push([(at / 4) % columns, Math.floor(at / 4 / columns)]);
  if (!found.length) return { pixels: 0 };
  const xs = found.map(([x]) => x); const ys = found.map(([, y]) => y);
  const span = (list) => list.reduce(([low, high], value) => [Math.min(low, value), Math.max(high, value)], [Infinity, -Infinity]);
  const [[left, right], [top, bottom]] = [span(xs), span(ys)];
  return { pixels: found.length, box: [left, top, right, bottom] };
}, [reference.toString('base64'), actual.toString('base64'), width, height]);

const folder = 'evidence/screenshots/s24-headers';
if (!options.check) { await rm(join(root, folder), { recursive: true, force: true }); await mkdir(join(root, folder), { recursive: true }); }
const views = Object.entries(hosts).flatMap(([name, host]) => Object.keys(host.pages).flatMap((page) => [wide, narrow].flatMap((viewport) => ['light', 'dark'].flatMap((theme) => [false, ...(viewport === narrow ? [true] : [])].map((menuOpen) => ({ name, page, viewport, theme, menuOpen }))))));
const shots = await fromPool(views, 4, async ({ name, page: id, viewport, theme, menuOpen }) => {
  const host = hosts[name];
  const { page, context } = await open(name, host.pages[id], { viewport, theme });
  if (menuOpen) await page.getByRole('button', { name: host.open, exact: true }).click();
  await page.waitForTimeout(500);
  await page.evaluate(() => { document.activeElement?.blur(); document.fonts.ready; });
  const height = await page.evaluate(() => Math.ceil(document.querySelector('.mh-masthead .mh-rule').getBoundingClientRect().bottom));
  const bytes = await page.screenshot({ caret: 'hide', animations: 'disabled', ...(menuOpen ? {} : { clip: { x: 0, y: 0, width: viewport.width, height } }) });
  const file = `${name}-${id}-${menuOpen ? 'menu-open' : 'header'}-${viewport.width}x${viewport.height}-${theme}.png`;
  if (!options.check) await writeFile(join(root, folder, file), bytes);
  if (name === 'portfolio') {
    const shot = `${viewport.width}x${viewport.height}-${theme}.png`;
    const reference = await readFile(join(root, 'evidence/screenshots', menuOpen ? `${manifest.id}-menu-fix/${id}-header-open-${shot}` : `${manifest.id}/${id === 'cv' ? 'cv-section-navigation' : `${id}-default`}-${shot}`));
    // Beside the open menu lies the page itself, which later slices style.
    const columns = menuOpen ? await page.locator(host.menu).evaluate((menu) => Math.floor(menu.getBoundingClientRect().right)) : viewport.width;
    const match = await compare(page, reference, bytes, columns, menuOpen ? viewport.height : height);
    check(`portfolio/screenshot/${file}`, match.pixels === 0, match.pixels === 0 ? 'no pixel differs' : `${match.pixels} pixels differ in ${match.box}`);
  }
  await context.close();
  return { file, digest: digest(bytes) };
});

await Promise.all(['portfolio', 'client'].flatMap((name) => [settings(name), navigation(name)]).map((run) => run.catch((error) => check('stopped', false, error.message))));
await browser.close();
await Promise.all(Object.values(servers).map((server) => server.close()));
if (!options.work) await rm(work, { recursive: true, force: true });
items.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
if (!options.check) await writeFile(join(root, 'evidence/header-record.json'), `${JSON.stringify({ version: 1, referenceId: manifest.id, items, screenshots: shots }, null, 1)}\n`);
console.log(problems.length ? problems.join('\n') : `Header checks pass: ${items.length} items.`);
process.exitCode = problems.length ? 1 : 0;
