// Writes the client's one payload and every input the composition cases serve: the invalid
// layouts of M6, the failures of M8, the variations of M9 and the served changes of M4 and M5.
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';

export const payload = {
  owner: { name: 'Mira Vale', line: 'Identity and editorial design.' },
  jobs: [
    { key: 'lead', position: 'Lead Designer', studio: 'Studio North', from: '2021', current: true, topics: [{ name: 'branding', work: true }, { name: 'research' }] },
    { key: 'independent', position: 'Independent Designer', studio: 'Self-employed', from: '2018', to: '2021', topics: [] },
  ],
  studies: [{ key: 'mdes', school: 'Harbor School of Design', award: 'MDes, Communication Design', years: '2016–2018' }],
  work: [
    { key: 'exhibit', name: 'Civic Exhibit', about: 'Wayfinding for a public gallery.', field: 'studio', topics: ['branding', 'editorial'], url: 'https://example.test/exhibit', urlLabel: 'View exhibit' },
    { key: 'atlas', name: 'Atlas Identity', about: 'Identity system for a map publisher.', field: 'studio', topics: ['branding'], url: 'https://example.test/atlas', urlLabel: 'View identity' },
    { key: 'journal', name: 'Book Journal', about: 'Layouts for a quarterly journal.', field: 'publishing', topics: ['editorial'], updated: '2024-01-01', url: 'https://example.test/journal', urlLabel: 'View journal' },
  ],
  fields: [{ key: 'studio', name: 'Studio' }, { key: 'publishing', name: 'Publishing' }],
  layout: {
    version: 1,
    sections: [
      { kind: 'hero', id: 'intro' },
      { kind: 'roles', id: 'now', heading: 'Now', itemIds: ['lead'] },
      { kind: 'projects', id: 'selected', heading: 'Selected work', itemIds: ['exhibit', 'atlas'] },
      { kind: 'education', id: 'training', heading: 'Training', itemIds: ['mdes'] },
      { kind: 'roles', id: 'earlier', heading: 'Earlier', itemIds: ['independent'] },
      { kind: 'projects', id: 'also', heading: 'Also', itemIds: ['journal'] },
    ],
  },
};

const change = (edit) => { const copy = structuredClone(payload); edit(copy); return copy; };
const section = (copy, id) => copy.layout.sections.find((item) => item.id === id);
const only = (...ids) => (copy) => { copy.layout.sections = ids.map((id) => section(copy, id)); };

export const inputs = {
  'client-site': payload,
  'm4-title': change((c) => { c.work[0].name = 'Civic Exhibition'; }),
  'm5-layout': change((c) => { only('intro', 'now', 'training', 'selected', 'earlier')(c); section(c, 'selected').itemIds = ['atlas', 'exhibit']; }),

  'm6-version-missing': change((c) => { delete c.layout.version; }),
  'm6-version-2': change((c) => { c.layout.version = 2; }),
  'm6-gallery': change((c) => { section(c, 'selected').kind = 'gallery'; }),
  'm6-unknown-item': change((c) => { section(c, 'selected').itemIds = ['exhibit', 'missing']; }),
  'm6-duplicate-item': change((c) => { section(c, 'selected').itemIds = ['exhibit', 'exhibit']; }),
  'm6-duplicate-section': change((c) => { section(c, 'earlier').id = 'now'; }),
  'm6-invalid-section-id': change((c) => { section(c, 'selected').id = 'my section'; }),
  'm6-missing-content': change((c) => { c.layout.sections.push({ kind: 'quote', id: 'closing' }); }),
  'm6-two-heroes': change((c) => { c.layout.sections.splice(1, 0, { kind: 'hero', id: 'again' }); }),
  'm6-hero-second': change((c) => { c.layout.sections.splice(0, 2, c.layout.sections[1], c.layout.sections[0]); }),
  'm6-empty-items': change((c) => { section(c, 'selected').itemIds = []; }),
  'm6-empty-sections': change((c) => { c.layout.sections = []; }),
  'm6-class-name': change((c) => { section(c, 'selected').className = 'wide'; }),
  // The client publishes its fields only when `showFields` is set, so this is the only run that checks them.
  'm6-unknown-category': change((c) => { c.showFields = true; c.fields = [{ key: 'studio', name: 'Studio' }]; }),

  'm8-rejected-record': change((c) => { delete c.work[1].name; }),
  'm8-unsafe-link': change((c) => { c.work[0].url = '//example.test'; }),

  'm9-items-omitted': change((c) => { c.layout.sections = [section(c, 'intro'), { kind: 'roles', id: 'roles', heading: 'Roles' }, { kind: 'projects', id: 'work', heading: 'Work' }]; }),
  'm9-empty-roles': change((c) => { c.jobs = []; c.layout.sections = [section(c, 'intro'), { kind: 'roles', id: 'now', heading: 'Now' }, section(c, 'training')]; }),
  'm9-card-twice': change((c) => { only('intro', 'selected', 'also')(c); section(c, 'also').itemIds = ['exhibit']; }),
  'm9-no-heading': change((c) => { only('intro', 'training', 'earlier')(c); delete section(c, 'training').heading; delete section(c, 'earlier').heading; }),
  'm9-no-hero': change(only('training')),
  'm9-selected-parts': change((c) => {
    c.wins = [{ key: 'award', text: 'Won a city design award.' }, { key: 'book', text: 'Published a type specimen.' }, { key: 'talk', text: 'Spoke at a design school.' }];
    c.badges = [{ key: 'figma', name: 'Figma', image: '/client-demo/badge-figma.svg' }, { key: 'print', name: 'Print', image: '/client-demo/badge-print.svg' }];
    c.chips = [{ key: 'identity', name: 'Identity' }, { key: 'signage', name: 'Signage' }];
    c.layout.sections = [section(c, 'intro'), { kind: 'achievements', id: 'wins', heading: 'Highlights', itemIds: ['talk', 'award'] }, { kind: 'tech-overview', id: 'tools', heading: 'Tools', itemIds: ['signage', 'print', 'identity'] }];
  }),
  'm9-qualification': change((c) => { only('intro', 'training')(c); section(c, 'training').titleField = 'qualification'; }),
  'm9-every-kind': change((c) => {
    c.bio = 'Works between print and place.';
    c.motto = 'Draw it twice.';
    c.wins = [{ key: 'award', text: 'Won a city design award.' }];
    c.badges = [{ key: 'figma', name: 'Figma', image: '/client-demo/badge-figma.svg' }];
    c.chips = [{ key: 'identity', name: 'Identity' }];
    c.numbers = [{ key: 'years', name: 'Years', value: '8' }];
    c.showFields = true;
    c.tools = [{ key: 'figma', name: 'Figma', group: 'Design' }];
    c.helped = [{ key: 'type-guide', name: 'Open Type Guide', about: 'Edited the spacing chapter.', effect: 'Used in two schools.', topics: ['typography'] }];
    c.eras = [{ key: 'north', years: '2021 – Present', name: 'Studio North years', theme: 'Public signage', made: ['Civic Exhibit'] }];
    c.layout.sections = [
      { kind: 'hero', id: 'intro' }, { kind: 'summary', id: 'about', heading: 'About' }, { kind: 'statistics', id: 'numbers', heading: 'Numbers' },
      { kind: 'categories', id: 'fields', heading: 'Fields' }, { kind: 'technologies', id: 'tools', heading: 'Tools' }, { kind: 'tech-overview', id: 'badges', heading: 'Badges' },
      { kind: 'roles', id: 'now', heading: 'Now', itemIds: ['lead'] }, { kind: 'projects', id: 'selected', heading: 'Selected work', itemIds: ['atlas'] },
      { kind: 'contributions', id: 'helped', heading: 'Contributions' }, { kind: 'career-timeline', id: 'eras', heading: 'Eras' }, { kind: 'achievements', id: 'wins', heading: 'Highlights' },
      { kind: 'education', id: 'training', heading: 'Training' }, { kind: 'quote', id: 'closing' },
    ];
  }),
  'm9-rich-text': change((c) => { only('intro', 'now')(c); c.jobs[0].noteSlot = 'lead-bio'; }),
  'm9-prefix': change(only('intro', 'training')),
  'm11-missing-slot': change((c) => { c.jobs[0].noteSlot = 'missing-bio'; }),

  // C12: the same work under another tag name.
  'renamed-tag': change((c) => { for (const item of c.work) item.topics = item.topics.map((topic) => topic === 'branding' ? 'identity' : topic); }),
};

export const text = (value) => `${JSON.stringify(value, null, 2)}\n`;
export const digest = (bytes) => `sha256:${createHash('sha256').update(bytes).digest('hex')}`;

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const folder = new URL('./payloads/', import.meta.url);
  await mkdir(folder, { recursive: true });
  const index = [];
  for (const [name, value] of Object.entries(inputs)) {
    await writeFile(new URL(`${name}.json`, folder), text(value));
    index.push({ name, file: `client/payloads/${name}.json`, digest: digest(text(value)) });
  }
  await writeFile(new URL('m8-not-json.txt', folder), 'The site is being updated.\n');
  index.push({ name: 'm8-not-json', file: 'client/payloads/m8-not-json.txt', digest: digest('The site is being updated.\n') });
  await writeFile(new URL('./payloads.json', import.meta.url), `[\n${index.map((item) => JSON.stringify(item)).join(',\n')}\n]\n`);
}
