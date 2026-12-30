// Where this site's records come from: the copy built into the site, or the same file over HTTP.
import { validateComposedPageViewModelV1, ValidationError } from 'subzerodev-platform-ui-portfolio';
import { ClientError, checkRecords, pageModel } from './mapping.mjs';
import { url, workLink } from './routes.mjs';

const files = import.meta.glob('../payloads/*.json', { eager: true, query: '?raw', import: 'default' });
export const bundledText = (name) => files[`../payloads/${name}.json`];
export const bundledRecords = (name) => checkRecords(JSON.parse(bundledText(name)));

export const readSettings = async () => (await fetch(url('/settings.json'), { cache: 'no-store' })).json();

/** Fetches and parses the payload. Nothing here knows the page model. */
export async function fetchRecords() {
  let response;
  try { response = await fetch(url('/data/profile.json'), { cache: 'no-store', signal: AbortSignal.timeout(1500) }); }
  catch (cause) { throw new ClientError(cause.name === 'TimeoutError' ? 'client.timeout' : 'client.network', { cause }); }
  if (!response.ok) throw new ClientError(`client.http_${response.status}`);
  try { return await response.json(); } catch (cause) { throw new ClientError('client.invalid_json', { cause }); }
}

export function validPage(records) {
  const result = validateComposedPageViewModelV1(pageModel(checkRecords(records), workLink));
  if (!result.ok) throw new ValidationError('view.validation_failed', 'The page is not valid.', { modelKind: 'composed-page', issues: result.issues });
  return result.value;
}

/** The page to show, and why. A failed load shows the bundled page and keeps the first error. */
export async function loadPage(settings) {
  if (settings.source === 'bundled') return { state: 'page', model: validPage(bundledRecords(settings.bundled)) };
  try { return { state: 'page', model: validPage(await fetchRecords()) }; }
  catch (error) {
    if (!settings.fallback) return { state: 'error', error };
    try { return { state: 'fallback', model: validPage(bundledRecords(settings.fallback)), error }; }
    catch { return { state: 'error', error }; }
  }
}
