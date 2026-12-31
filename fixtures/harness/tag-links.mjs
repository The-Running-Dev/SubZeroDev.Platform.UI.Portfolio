// What a generated tag link has to open, worked out from the catalogue alone. Neither the adapter nor the
// package is used here, so a mistake in their matching cannot also be made by the check.
import { portfolioHost } from './sites.mjs';
import { referenceHost } from './reference-host.mjs';

export const hosts = { portfolio: portfolioHost, reference: referenceHost };
const keyOf = (tag) => tag.toLowerCase().replace(/\s+/g, '-');
export const projectsOf = (catalogBytes) => JSON.parse(catalogBytes).flatMap((category) => category.subCategories.flatMap((sub) => sub.projects));
export const isTagLink = (href) => href?.startsWith('/projects?filter=tag-') ?? false;
const keyIn = (href) => new URL(href, 'http://site.test').searchParams.get('filter').slice('tag-'.length);

/** What Projects shows: the selected controls and every listed title. */
export const viewOf = (page, host) => page.evaluate((names) => ({
  address: location.pathname + location.search,
  results: document.querySelector(names.resultsText)?.textContent.replace(/\s+/g, ' ').trim(),
  chosen: [...document.querySelectorAll(names.controlLabel)].map((label) => `${label.querySelector('span').textContent}: ${label.querySelector('select').selectedOptions[0].textContent}`).join(', '),
  projects: [...document.querySelectorAll(`${names.card} ${names.cardTitle}`)].map((title) => title.textContent.trim()),
}), host);

/** Why the view a tag link opened is not the one it should be. No reason means it is. */
export function wrongView(view, href, catalog) {
  const key = keyIn(href);
  const wanted = catalog.filter((project) => project.tags?.some((tag) => keyOf(tag) === key)).map((project) => project.title.trim()).sort();
  const all = `All (${catalog.length})`;
  const tags = /Tags: (.*)$/.exec(view.chosen)?.[1];
  // Labels that share one link, such as Node.JS and Node.js, read "Multiple" here (legacy difference colliding-tags).
  const labels = new Set(catalog.flatMap((project) => project.tags ?? []).filter((tag) => keyOf(tag) === key));
  const named = /^(.*) \((\d+)\)$/.exec(tags);
  const rightTag = labels.size > 1 ? tags === 'Multiple' : Boolean(named) && keyOf(named[1]) === key && Number(named[2]) === wanted.length;
  return [
    ...(wanted.length === 0 ? ['no project carries the tag'] : []),
    ...(JSON.stringify([...view.projects].sort()) === JSON.stringify(wanted) ? [] : [`shows ${view.projects.join()}, not ${wanted.join()}`]),
    ...(rightTag ? [] : [`the tag control reads "${tags}"`]),
    ...(view.chosen.startsWith(`Updated: All Time (${catalog.length}), Categories: ${all}, Technologies: ${all}, `) ? [] : [`other controls read "${view.chosen}"`]),
  ].map((reason) => `${href}: ${reason}`);
}

/** Opens each address as a new visit, as a saved link does. Returns every reason one is wrong. */
export async function wrongDirectViews(page, host, origin, hrefs, catalog) {
  const wrong = [];
  for (const href of hrefs) {
    await page.goto(origin + href);
    await page.locator(host.ready).first().waitFor();
    await page.waitForTimeout(400);
    const view = await viewOf(page, host);
    wrong.push(...wrongView(view, href, catalog), ...(view.address === href ? [] : [`${href}: the address became ${view.address}`]));
  }
  return wrong;
}

/** Follows the link with the keyboard, then goes back and forward. Returns every reason this is wrong. */
export async function wrongByKeyboard(page, host, link, catalog) {
  const from = new URL(page.url()).pathname;
  const href = await link.getAttribute('href');
  const settle = async () => { await page.locator(host.ready).first().waitFor(); await page.waitForTimeout(500); };
  await link.focus();
  await page.keyboard.press('Enter');
  await settle();
  const first = await viewOf(page, host);
  const wrong = [...wrongView(first, href, catalog), ...(first.address === href ? [] : [`${href}: the address became ${first.address}`])];
  await page.goBack();
  await page.waitForURL((url) => url.pathname === from && url.search === '');
  await page.goForward();
  await settle();
  const again = await viewOf(page, host);
  return [...wrong, ...(JSON.stringify(again) === JSON.stringify(first) ? [] : [`${href}: Forward shows ${again.address} ${again.chosen}`])];
}
