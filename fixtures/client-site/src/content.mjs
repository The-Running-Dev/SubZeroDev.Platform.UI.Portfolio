import { pageModel } from './mapping.mjs';
import { workLink } from './routes.mjs';
import { bundledRecords } from './source.mjs';

/** The content of the pages this site arranges in code. */
export const homeContent = (settings) => pageModel(bundledRecords(settings.bundled), workLink).content;
