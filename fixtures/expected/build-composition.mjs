// Writes the expected records for M2-M11. They are stated by hand from design/20-contract.md,
// "Composition and data-source cases", and never read from a rendered page or from package code.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const payloads = JSON.parse(await readFile(new URL('../client/payloads.json', import.meta.url), 'utf8'));
const digestOf = (name) => payloads.find((item) => item.name === name).digest;

const text = (part, value) => ({ kind: 'text', part, text: value });
const link = (part, value, href) => ({ kind: 'link', part, href, text: value });
const title = (level, value) => ({ kind: 'heading', part: 'title', level, text: value });
const heading = (value) => ({ kind: 'heading', part: 'heading', level: 2, text: value });
const list = (children, part) => ({ kind: 'list', ...(part ? { part } : {}), children });
const entry = (kind, id, ...children) => ({ kind: 'entry', id, part: kind, children });
const section = (id, name, ...children) => ({ kind: 'section', id, children: [...(name ? [heading(name)] : []), ...children] });

const hero = section('intro', undefined, title(1, 'Mira Vale'), text('summary', 'Identity and editorial design.'));
const lead = (level = 3, summary) => entry('role', 'lead', title(level, 'Lead Designer'), text('organization', 'Studio North'), text('period', '2021 – Present'), ...(summary ? [text('summary', summary)] : []), list([link('technologies', 'branding', '/client-demo/work?tags=branding'), text('technologies', 'research')], 'technologies'));
const independent = (level = 3) => entry('role', 'independent', title(level, 'Independent Designer'), text('organization', 'Self-employed'), text('period', '2018 – 2021'));
const card = (id, name, about, tags, linkText, level = 3) => entry('project-card', id, title(level, name), text('summary', about), list(tags.map((tag) => text('tags', tag)), 'tags'), link('link', linkText, `https://example.test/${id}`));
const exhibit = (name = 'Civic Exhibit') => card('exhibit', name, 'Wayfinding for a public gallery.', ['branding', 'editorial'], 'View exhibit');
const atlas = card('atlas', 'Atlas Identity', 'Identity system for a map publisher.', ['branding'], 'View identity');
const journal = card('journal', 'Book Journal', 'Layouts for a quarterly journal.', ['editorial'], 'View journal');
const mdes = (level = 3) => entry('education', 'mdes', title(level, 'Harbor School of Design'), text('qualification', 'MDes, Communication Design'), text('period', '2016–2018'));

const now = section('now', 'Now', list([lead()]));
const selected = section('selected', 'Selected work', list([exhibit(), atlas]));
const training = section('training', 'Training', list([mdes()]));
const earlier = section('earlier', 'Earlier', list([independent()]));
const also = section('also', 'Also', list([journal]));
const page = [hero, now, selected, training, earlier, also];
const inCode = page.map((item) => ({ ...item, children: item.children.flatMap((child) => child.kind === 'list' ? child.children : [child]) }));

const run = (id, source, input, outline, rest = {}) => ({ id, source, inputs: [{ name: `${input}.json`, digest: digestOf(input) }], payloadRequests: source === 'http' ? 1 : 0, state: 'page', noticeVisible: false, issues: [], outline, ...rest });
const fellBack = (errorCode, rest) => ({ state: 'fallback', noticeVisible: true, errorCode, ...rest });
const failed = (errorCode, rest) => ({ state: 'error', noticeVisible: false, errorCode, ...rest });
const invalid = (id, input, code, ...path) => run(id, 'http', input, page, fellBack('view.validation_failed', { issues: [{ code, path }] }));
const sections = (...path) => ['layout', 'sections', ...path];

const cases = {
  M2: [run('bundled', 'bundled', 'client-site', page), run('bundled-reload', 'bundled', 'client-site', page)],
  M3: [run('http', 'http', 'client-site', page), run('http-reload', 'http', 'client-site', page)],
  M4: [
    run('http', 'http', 'm4-title', page.map((item) => item === selected ? section('selected', 'Selected work', list([exhibit('Civic Exhibition'), atlas])) : item)),
    run('http-reload', 'http', 'm4-title', page.map((item) => item === selected ? section('selected', 'Selected work', list([exhibit('Civic Exhibition'), atlas])) : item)),
    run('bundled', 'bundled', 'client-site', page),
  ],
  M5: ['http', 'http-reload'].map((id) => run(id, 'http', 'm5-layout', [hero, now, training, section('selected', 'Selected work', list([atlas, exhibit()])), earlier])),
  M6: [
    invalid('version-missing', 'm6-version-missing', 'view.unsupported_version', 'layout', 'version'),
    invalid('version-2', 'm6-version-2', 'view.unsupported_version', 'layout', 'version'),
    invalid('gallery', 'm6-gallery', 'view.unknown_section', ...sections(2, 'kind')),
    invalid('unknown-item', 'm6-unknown-item', 'view.unknown_item', ...sections(2, 'itemIds', 1)),
    invalid('duplicate-item', 'm6-duplicate-item', 'view.duplicate_item', ...sections(2, 'itemIds', 1)),
    invalid('duplicate-section', 'm6-duplicate-section', 'view.duplicate_id', ...sections(4, 'id')),
    invalid('invalid-section-id', 'm6-invalid-section-id', 'view.invalid_section_id', ...sections(2, 'id')),
    invalid('missing-content', 'm6-missing-content', 'view.missing_content', ...sections(6, 'kind')),
    invalid('two-heroes', 'm6-two-heroes', 'view.duplicate_hero', ...sections(1, 'kind')),
    invalid('hero-second', 'm6-hero-second', 'view.misplaced_hero', ...sections(1, 'kind')),
    invalid('empty-items', 'm6-empty-items', 'view.empty_selection', ...sections(2, 'itemIds')),
    invalid('empty-sections', 'm6-empty-sections', 'view.empty_selection', ...sections()),
    invalid('class-name', 'm6-class-name', 'view.unknown_field', ...sections(2, 'className')),
    invalid('unknown-category', 'm6-unknown-category', 'view.unknown_category', 'content', 'projects', 2, 'categoryIds', 0),
  ],
  M7: ['code', 'code-reload'].map((id) => run(id, 'code', 'client-site', inCode, { packageImports: ['EducationEntry', 'Hero', 'ProjectCard', 'RoleEntry'] })),
  M8: [
    run('not-found', 'http', 'client-site', page, fellBack('client.http_404', { inputs: [] })),
    run('no-response', 'http', 'client-site', page, fellBack('client.timeout', { inputs: [] })),
    run('not-json', 'http', 'client-site', page, fellBack('client.invalid_json', { inputs: [{ name: 'm8-not-json.txt', digest: digestOf('m8-not-json') }] })),
    run('rejected-record', 'http', 'm8-rejected-record', page, fellBack('client.invalid_record')),
    run('unsafe-link', 'http', 'm8-unsafe-link', page, fellBack('view.validation_failed', { issues: [{ code: 'view.invalid_link', path: ['content', 'projects', 0, 'links', 0, 'href'] }] })),
    run('not-found-without-fallback', 'http', 'client-site', [], failed('client.http_404', { inputs: [] })),
    run('not-found-with-invalid-fallback', 'http', 'client-site', [], failed('client.http_404', { inputs: [] })),
  ],
  M9: [
    run('items-omitted', 'bundled', 'm9-items-omitted', [hero, section('roles', 'Roles', list([lead(), independent()])), section('work', 'Work', list([exhibit(), atlas, journal]))]),
    run('empty-roles', 'bundled', 'm9-empty-roles', [hero, training]),
    run('card-twice', 'bundled', 'm9-card-twice', [hero, selected, section('also', 'Also', list([exhibit()]))]),
    run('no-heading', 'bundled', 'm9-no-heading', [hero, section('training', undefined, list([mdes(2)])), section('earlier', undefined, list([independent(2)]))]),
    run('no-hero', 'bundled', 'm9-no-hero', [training]),
    run('selected-parts', 'bundled', 'm9-selected-parts', [hero,
      section('wins', 'Highlights', list([text('achievements', 'Spoke at a design school.'), text('achievements', 'Won a city design award.')])),
      section('tools', 'Tools', list([{ kind: 'image', part: 'badges', text: 'Print' }], 'badges'), list([text('chips', 'Signage'), text('chips', 'Identity')], 'chips'))]),
    run('qualification', 'bundled', 'm9-qualification', [hero, section('training', 'Training', list([entry('education', 'mdes', title(3, 'MDes, Communication Design'), text('institution', 'Harbor School of Design'), text('period', '2016–2018'))]))]),
    run('every-kind', 'bundled', 'm9-every-kind', [hero,
      section('about', 'About', text('body', 'Works between print and place.')),
      section('numbers', 'Numbers', list([entry('statistic', 'years', text('value', '8'), text('label', 'Years'))])),
      section('fields', 'Fields', list([entry('category', 'studio', title(3, 'Studio')), entry('category', 'publishing', title(3, 'Publishing'))])),
      section('tools', 'Tools', list([entry('technology', 'figma', text('label', 'Figma'), text('category', 'Design'))])),
      section('badges', 'Badges', list([{ kind: 'image', part: 'badges', text: 'Figma' }], 'badges'), list([text('chips', 'Identity')], 'chips')),
      now,
      section('selected', 'Selected work', list([atlas])),
      section('helped', 'Contributions', list([entry('contribution', 'type-guide', title(3, 'Open Type Guide'), text('description', 'Edited the spacing chapter.'), text('impact', 'Used in two schools.'), list([text('technologies', 'typography')], 'technologies'))])),
      section('eras', 'Eras', list([entry('career-period', 'north', { ...title(3, 'Studio North years'), part: 'label' }, text('period', '2021 – Present'), text('focus', 'Public signage'), list([text('projects', 'Civic Exhibit')], 'projects'))])),
      section('wins', 'Highlights', list([text('achievements', 'Won a city design award.')])),
      training,
      section('closing', undefined, text('body', 'Draw it twice.'))]),
    run('rich-text', 'bundled', 'm9-rich-text', [hero, section('now', 'Now', list([lead(3, 'Leads the identity team and still draws letters.')]))]),
    run('prefix', 'bundled', 'm9-prefix', [{ ...hero, id: 'client-intro' }, { ...training, id: 'client-training' }]),
  ],
  M10: [
    run('ready', 'http', 'client-site', page),
    run('not-found', 'http', 'client-site', page, fellBack('source.failed', { inputs: [], causeRetained: true })),
    run('gallery', 'http', 'm6-gallery', page, fellBack('source.failed', { issues: [{ code: 'view.unknown_section', path: sections(2, 'kind') }] })),
  ],
  M11: [run('missing-slot', 'http', 'm11-missing-slot', [], failed('view.validation_failed', { issues: [{ code: 'view.unknown_rich_text_slot', path: ['content', 'roles', 0, 'summary', 'slotId'] }] }))],
};

await mkdir(new URL('./composition/', import.meta.url), { recursive: true });
for (const [id, runs] of Object.entries(cases))
  await writeFile(new URL(`./composition/${id}.json`, import.meta.url), `${JSON.stringify({ version: 1, id, host: 'client', runs }, null, 1)}\n`);
