// The client's records in its own shape become the package's content. `layout` passes through unchanged.

export class ClientError extends Error {
  constructor(code, options) { super(code, options); this.code = code; }
}

const lists = { jobs: ['key', 'position', 'studio', 'from'], studies: ['key', 'school', 'award'], work: ['key', 'name', 'about', 'field'], fields: ['key', 'name'] };

/** The client's own check of its own records. It knows nothing about the page model or the layout. */
export function checkRecords(value) {
  const reject = (where) => { throw new ClientError('client.invalid_record', { cause: new Error(where) }); };
  if (typeof value?.owner?.name !== 'string') reject('owner.name');
  for (const [list, fields] of Object.entries(lists)) {
    if (!Array.isArray(value[list])) reject(list);
    value[list].forEach((record, index) => { for (const field of fields) if (typeof record?.[field] !== 'string' || record[field] === '') reject(`${list}[${index}].${field}`); });
  }
  return value;
}

const text = (value) => ({ kind: 'text', value });
const optional = (list, map) => (list === undefined ? undefined : list.map(map));

const role = (workLink) => (job) => ({
  id: job.key, title: job.position, organization: job.studio,
  period: job.current ? { start: job.from, ongoing: true } : { start: job.from, end: job.to, ongoing: false },
  ...(job.noteSlot ? { summary: { kind: 'rich-text-slot', slotId: job.noteSlot } } : {}),
  achievements: [],
  technologies: job.topics.map((topic) => topic.name),
  technologyLinks: job.topics.filter((topic) => topic.work).map((topic) => ({ label: topic.name, href: workLink(topic.name) })),
});

const card = (item) => ({
  id: item.key, title: item.name, summary: item.about, categoryIds: [item.field], tags: item.topics, technologies: [],
  ...(item.updated ? { updatedAt: item.updated } : {}),
  links: [{ label: item.urlLabel, href: item.url }],
});

export function pageModel(records, workLink) {
  const content = {
    hero: { title: records.owner.name, summary: records.owner.line },
    summary: records.bio && text(records.bio),
    quote: records.motto && text(records.motto),
    roles: records.jobs.map(role(workLink)),
    education: records.studies.map((item) => ({ id: item.key, institution: item.school, qualification: item.award, period: item.years })),
    projects: records.work.map(card),
    contributions: optional(records.helped, (item) => ({ id: item.key, title: item.name, description: text(item.about), impact: item.effect, technologies: item.topics })),
    careerPeriods: optional(records.eras, (item) => ({ id: item.key, period: { display: item.years }, label: item.name, focus: item.theme, projects: item.made })),
    achievements: optional(records.wins, (item) => ({ id: item.key, body: text(item.text) })),
    techOverview: records.badges && { badges: records.badges.map((item) => ({ id: item.key, label: item.name, imageUrl: item.image })), chips: records.chips.map((item) => ({ id: item.key, label: item.name })) },
    statistics: optional(records.numbers, (item) => ({ id: item.key, label: item.name, value: item.value })),
    categories: records.showFields ? records.fields.map((item) => ({ id: item.key, label: item.name })) : undefined,
    technologies: optional(records.tools, (item) => ({ id: item.key, label: item.name, categoryLabel: item.group })),
  };
  return { version: 1, content: Object.fromEntries(Object.entries(content).filter(([, value]) => value !== undefined)), layout: records.layout };
}

export function workModel(records) {
  return {
    version: 1, heading: 'Browse',
    categories: records.fields.map((item) => ({ id: item.key, label: item.name })),
    sortChoices: [{ id: 'title', label: 'Title' }],
    projects: records.work.map(card),
  };
}

export const workLabels = { search: 'Search work', emptyTitle: 'No Projects Found', emptyHint: 'Try another word.' };
/** The package's generic policy, with this site's own default order. */
export const workPolicy = (generic) => ({ ...generic, defaultSortId: 'title' });
