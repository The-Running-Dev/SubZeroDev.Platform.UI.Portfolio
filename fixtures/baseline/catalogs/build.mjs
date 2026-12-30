// Writes the synthetic catalogs in the reference's own record shape (projects.json).
// The package fixture reads the same bytes, so both hosts consume one input.
import { writeFile } from 'node:fs/promises';

const at = (iso) => (iso === undefined ? {} : { lastModified: iso });
const project = (title, { modified, tags, summary = `${title} summary.` } = {}) =>
  ({ title, ...at(modified), summary, ...(tags ? { tags } : {}) });
const sub = (name, ...projects) => ({ name, projects });
const category = (name, ...subCategories) => ({ category: name, subCategories });

const NOW = Date.parse('2025-08-15T12:00:00.000Z');
const DAY = 86400000;
const iso = (ms) => new Date(ms).toISOString();
const around = (instant) => {
  const t = Date.parse(instant);
  return { before: iso(t - 1), exact: iso(t), after: iso(t + 1) };
};
const trio = (instant) => {
  const t = around(instant);
  return [category('Frontend', sub('React',
    project('Before', { modified: t.before }), project('Exact', { modified: t.exact }), project('After', { modified: t.after })))];
};
const four = [
  category('Frontend',
    sub('React', project('Z Canvas', { modified: '2025-07-20T00:00:00.000Z', tags: ['ui'] })),
    sub('Vue', project('M Charts', { modified: '2025-07-15T00:00:00.000Z', tags: ['data'] }))),
  category('Backend',
    sub('Tools', project('B Plain', { modified: '2025-07-10T00:00:00.000Z' })),
    sub('API', project('A Portal', { modified: '2025-07-05T00:00:00.000Z', tags: ['data', 'ui'] }))),
];
const averageAge = (younger, older) => [category('Frontend', sub('React',
  project('Younger', { modified: iso(younger) }), project('Older', { modified: iso(older) }), project('Undated')))];

export const catalogs = {
  four,
  // U14: one more project with a tag no earlier catalog has; then the same project without it.
  'four-new-tag': [...four, category('Research', sub('Field', project('Field Notes', { modified: '2025-07-01T00:00:00.000Z', tags: ['Long Form Essay'] })))],
  'four-new-tag-removed': [...four, category('Research', sub('Field', project('Field Notes', { modified: '2025-07-01T00:00:00.000Z' })))],
  // L1: labels that must be percent-encoded in a link.
  encoded: [
    category('R&D Labs', sub('Node.js', project('Lab Server', { modified: '2025-07-20T00:00:00.000Z', tags: ['C#', 'Unit Tests'] }))),
    category('Tooling', sub('CLI', project('Lab Tool', { modified: '2025-07-15T00:00:00.000Z' })))],
  dates: [category('Frontend', sub('React',
    project('Current', { modified: '2025-07-01T00:00:00.000Z' }), project('Older', { modified: '2024-12-01T00:00:00.000Z' })))],
  g1: [
    category('Frontend', sub('React', project('FE React', { modified: '2025-07-20T00:00:00.000Z' }))),
    category('Tooling', sub('React', project('Tools React', { modified: '2025-07-15T00:00:00.000Z' })))],
  g2: [category('Delivery', sub('Pipelines',
    project('Recent', { modified: '2025-07-01T00:00:00.000Z', tags: ['CI CD'] }), project('Older', { modified: '2024-12-01T00:00:00.000Z', tags: ['CI-CD'] })))],
  b1: trio('2025-02-15T00:00:00.000Z'),
  b2: trio('2025-02-16T12:00:00.000Z'),
  b3: trio('2025-02-15T12:00:00.000Z'),
  b4: [category('Frontend', sub('React',
    project('Six Days', { modified: iso(NOW - (6 * DAY + 86399000)) }), project('Seven Days', { modified: iso(NOW - 7 * DAY) })))],
  b5: [category('Frontend', sub('React',
    project('Undated'), project('Ancient', { modified: '2023-01-01T00:00:00.000Z' })))],
  b6: [
    category('Frontend',
      sub('React', project('One', { modified: '2025-07-20T00:00:00.000Z', tags: ['shared'] }), project('Two', { modified: '2025-07-19T00:00:00.000Z', tags: ['shared'] })),
      sub('Vue', project('Three', { modified: '2025-07-18T00:00:00.000Z', tags: ['shared'] }))),
    category('Backend', sub('API', project('Four', { modified: '2025-07-17T00:00:00.000Z', tags: ['shared'] })))],
  // 182 and 183 days average exactly 182.5 days, half of a 365-day year.
  'b7-half': averageAge(NOW - 182 * DAY, NOW - 183 * DAY),
  'b7-below': averageAge(NOW - 182 * DAY, NOW - 183 * DAY + 1),
  'b7-undated': [category('Frontend', sub('React', project('First'), project('Second')))],
};

if (process.argv[1] === new URL(import.meta.url).pathname) {
  for (const [name, value] of Object.entries(catalogs))
    await writeFile(new URL(`./${name}.json`, import.meta.url), `${JSON.stringify(value, null, 2)}\n`);
}
