// The Portfolio host's own mapping: its public JSON becomes the package's view models, and its old links
// become selections. Nothing here is packed, and the package knows none of these names.

export const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const tagKey = (tag) => tag.toLowerCase().replace(/\s+/g, '-');
const filterLink = (filter) => `/projects?filter=${encodeURIComponent(filter)}`;
const list = (value) => value.split(',').map((item) => item.trim()).filter(Boolean);
const external = (label, href) => ({ label, href, target: 'new-context' });

/** Adds an id to each item, from its name, with a number for a repeated name. */
function withIds(items, nameOf) {
  const seen = new Map();
  return items.map((item) => {
    const base = slug(nameOf(item)) || 'item';
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return [count === 1 ? base : `${base}-${count}`, item];
  });
}

const flatten = (catalog) => catalog.flatMap((category) => category.subCategories.flatMap((sub) => sub.projects.map((project) => ({ ...project, categoryId: category.category.toLowerCase(), subcategoryId: `${category.category}/${sub.name}`.toLowerCase() }))));

function card([id, project]) {
  return {
    id, title: project.title, summary: project.summary,
    categoryIds: [project.categoryId], subcategoryIds: [project.subcategoryId],
    tags: project.tags ?? [], technologies: [],
    ...(project.lastModified ? { updatedAt: project.lastModified } : {}),
    links: project.link ? [external('View Project', project.link)] : [],
  };
}

/** The site links a name to Projects only when something there matches it. A tag link needs that exact tag, compared as the `tag-` filter compares it. */
function linkRules(catalog) {
  const tags = new Set(flatten(catalog).flatMap((project) => project.tags ?? []).map(tagKey));
  const byTag = (name) => { const key = tagKey(name); return tags.has(key) ? filterLink(`tag-${key}`) : undefined; };
  const variants = (name) => { const text = name.toLowerCase().trim(); return [text, text.replace(/node\.?js/g, 'nodejs'), text.replace(/^\.?net$/, 'net').replace(/dotnet/g, 'net')]; };
  const byTechnology = (name, categoryName) => {
    const category = catalog.find((item) => item.category.toLowerCase() === categoryName.toLowerCase());
    const wanted = variants(name);
    const sub = category?.subCategories.find((item) => variants(item.name).some((text, index) => text === wanted[index]));
    return sub ? filterLink(`${category.category}-${sub.name}`) : byTag(name);
  };
  const labelled = (names) => names.flatMap((name) => { const href = byTag(name); return href ? [{ label: name, href }] : []; });
  return { byTechnology, labelled };
}

// --- Projects ---------------------------------------------------------------

const dateChoices = [['most-recent', 'Most Recent'], ['last-month', 'Last Month'], ['last-3-months', 'Last 3 Months'], ['last-6-months', 'Last 6 Months'], ['last-year', 'Last Year'], ['older', 'Older than 1 Year'], ['all-dates', 'All Time']].map(([id, label]) => ({ id, label }));

/** The live page lists the largest category or technology first. */
const bySize = (items, sizeOf) => [...items].sort((a, b) => sizeOf(b) - sizeOf(a));
const sizeOfCategory = (item) => item.subCategories.reduce((sum, sub) => sum + sub.projects.length, 0);
const arranged = (catalog) => bySize(catalog, sizeOfCategory).map((item) => ({ ...item, subCategories: bySize(item.subCategories, (sub) => sub.projects.length) }));

/** The live page's introduction, which names every category. */
export function projectsSubtitle(catalog) {
  const names = arranged(catalog).map((item) => item.category.toLowerCase());
  const all = names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names.at(-1)}` : names.join('');
  return `Explore my comprehensive ${all} development portfolio showcasing projects built with diverse technologies and frameworks`;
}

export function projectsModel(data) {
  const catalog = arranged(data);
  return {
    version: 1, heading: 'Projects',
    categories: catalog.map((item) => ({ id: item.category.toLowerCase(), label: item.category })),
    subcategories: bySize(catalog.flatMap((item) => item.subCategories.map((sub) => ({ item, sub }))), ({ sub }) => sub.projects.length).map(({ item, sub }) => ({ id: `${item.category}/${sub.name}`.toLowerCase(), label: sub.name, categoryId: item.category.toLowerCase() })),
    dateChoices,
    sortChoices: [{ id: 'newest', label: 'Newest' }, { id: 'title', label: 'Title' }],
    projects: withIds(flatten(catalog), (project) => project.title).map(card),
  };
}

const missingCategoryId = '__portfolio_missing_category__';
const missingSubcategoryId = '__portfolio_missing_subcategory__';

/** What each old `filter` value means today. */
export function resolveFilter(pairs, model) {
  const filter = pairs.find(([key]) => key === 'filter')?.[1] ?? '';
  if (filter === '' || filter === 'most-recent') return {};
  if (filter.toLowerCase() === 'all') return { allCategories: true };
  if (filter === 'all-tags') return { tagged: true };
  if (filter.startsWith('tag-')) {
    const key = filter.slice('tag-'.length).toLowerCase();
    const tags = [...new Set(model.projects.flatMap((project) => project.tags))].filter((tag) => tagKey(tag) === key);
    return { tags: tags.length > 0 ? tags : [filter.slice('tag-'.length)] };
  }
  const category = (name) => model.categories.find((item) => item.id === name.toLowerCase());
  if (filter.startsWith('category-')) return { categoryIds: [category(filter.slice('category-'.length))?.id ?? missingCategoryId] };
  if (category(filter)) return { categoryIds: [category(filter).id] };
  const [parentName, ...rest] = filter.split('-');
  const parent = category(parentName);
  if (!parent || rest.length === 0) return { categoryIds: [missingCategoryId] };
  const child = model.subcategories.find((item) => item.id === `${parent.id}/${rest.join('-').toLowerCase()}`);
  return { subcategoryIds: [child?.id ?? missingSubcategoryId] };
}

const soon = { method: 'replace', delayMs: 200 };
const atOnce = { method: 'replace', delayMs: 0 };
export const portfolioPolicy = {
  defaultSortId: 'newest',
  search: { scope: 'catalog', match: 'per-field', disables: ['category', 'subcategory', 'card-tag', 'updated'] },
  selection: 'exclusive',
  keepExplicitAll: true,
  dates: { cleanDefault: 'most-recent', narrowedDefault: 'all-dates', namedTagsIgnoreCutoff: true },
  legacy: { keys: ['filter'], resolve: resolveFilter, missingCategoryId, missingSubcategoryId },
  writes: { facet: soon, search: soon, updated: atOnce, sort: atOnce, clear: soon },
};

export const projectsLabels = { search: 'Search projects...', rare: 'Less common', recentlyUpdated: 'Recent', averageAge: 'Average Age', emptyTitle: 'No Projects Found', emptyHint: 'Try adjusting your search terms or filters.' };

// --- Home -------------------------------------------------------------------

export function homeModel(portfolio, catalog, now) {
  const links = linkRules(catalog);
  const cutoff = new Date(now);
  cutoff.setMonth(cutoff.getMonth() - 6);
  const recent = flatten(catalog).filter((project) => project.lastModified && new Date(project.lastModified) > cutoff)
    .sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified)).slice(0, 3);
  const technologies = portfolio.technologies.flatMap((group) => (group.subCategories?.length ? group.subCategories : [group]).map((item) => ({ ...item, group: group.name })));
  return {
    version: 1,
    header: { title: portfolio.header.title, summary: portfolio.header.subtitle },
    statistics: withIds(portfolio.stats, (item) => item.label).map(([id, item]) => ({ id, label: item.label, value: String(item.number) })),
    categories: withIds(portfolio.projects, (item) => item.category).map(([id, item]) => {
      const known = catalog.find((category) => category.category.toLowerCase() === item.category.toLowerCase());
      const linked = known?.subCategories.some((sub) => sub.projects.length > 0);
      return { id, label: item.category, iconKey: item.icon, description: item.description, ...(linked ? { link: { label: item.category, href: filterLink(`category-${item.category.toLowerCase()}`) } } : {}) };
    }),
    technologies: withIds(technologies, (item) => item.name).map(([id, item]) => {
      const href = item.link ?? links.byTechnology(item.name, item.group);
      return { id, label: item.name, categoryLabel: item.group, ...(item.subCategories?.length && item.name !== item.group ? { subTechnologies: item.subCategories } : {}), ...(href ? { link: { label: item.name, href } } : {}) };
    }),
    recentProjects: withIds(recent, (project) => project.title).map(([id, project]) => {
      const { subcategoryIds, categoryIds, ...rest } = card([id, project]);
      const tags = rest.tags.slice(0, 3);
      return { ...rest, categoryIds: [], tags, tagLinks: links.labelled(tags) };
    }),
  };
}

// --- CV ---------------------------------------------------------------------

const text = (value) => ({ kind: 'text', value: value.trim() });

/** "2019 – 2022 (Derivco Sports Era)" and "Throwback Thursdays (2015 - 2025)" hold dates and a name. */
function splitPeriod(period) {
  const match = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(period);
  if (!match) return { dates: period };
  return /^\d{4}/.test(match[2]) ? { dates: match[2], label: match[1] } : { dates: match[1], label: match[2] };
}

function years(period, now) {
  const found = period.match(/\d{4}/g)?.map(Number) ?? [0];
  return { start: found[0], end: /present|now/i.test(period) ? new Date(now).getFullYear() : found[1] ?? found[0] };
}

/** Roles from the most recent one, each with its id. */
function datedRoles(cv, now) {
  return withIds([...cv.roles].sort((a, b) => { const [left, right] = [years(a.period, now), years(b.period, now)]; return right.end - left.end || right.start - left.start; }), (item) => item.title);
}

/** The achievements with a heading of their own. The page draws them, because the package takes no markup in text. */
export const headedAchievements = (cv, now) => datedRoles(cv, now).flatMap(([id, role]) => (role.achievements ?? []).flatMap((entry, index) => (typeof entry === 'string' ? [] : [{ id: `${id}-${index + 1}`, parts: Object.entries(entry) }])));

export function cvModel(cv, catalog, now) {
  const links = linkRules(catalog);
  const technologies = (value) => { const names = value ? list(value) : []; return { technologies: names, technologyLinks: links.labelled([...new Set(names)]) }; };
  const [name, ...focus] = cv.header.title.split('|').map((part) => part.trim());
  const linked = (item) => (item.link ? { link: external(item.title, item.link) } : {});
  return {
    version: 1,
    header: {
      name, focus: focus.filter(Boolean),
      contact: [{ label: cv.header.email, href: `mailto:${cv.header.email}` }, { label: cv.header.phone }, ...cv.header.links.map((link) => external(link.label, link.href))],
    },
    navigation: { label: 'CV sections', backToTop: { label: '↑ Back to top', targetId: 'top' } },
    sections: [
      { kind: 'summary', id: 'about', heading: cv.about.title, body: text(cv.about.body) },
      { kind: 'tech-overview', id: 'tech', heading: '🛠️ Tech at a Glance', navigationLabel: '🛠️ Tech Stack', badges: withIds(cv.badges, (item) => item.alt).map(([id, item]) => ({ id, label: item.alt, imageUrl: item.src })), chips: cv.chips },
      { kind: 'roles', id: 'experience', heading: cv.timelineTitle, navigationLabel: '💼 Experience', roles: datedRoles(cv, now).map(([id, item]) => ({
        id, title: item.title, organization: item.company, period: { display: item.period },
        ...(item.location ? { location: item.location } : {}), ...(item.website ? { website: external('🔗 Visit Site', item.website) } : {}), ...(item.summary ? { summary: text(item.summary) } : {}),
        achievements: (item.achievements ?? []).map((entry, index) => (typeof entry === 'string' ? text(entry) : { kind: 'rich-text-slot', slotId: `${id}-${index + 1}` })),
        ...technologies(item.tech),
      })) },
      { kind: 'projects', id: 'projects', heading: cv.projectsTitle, navigationLabel: '🚀 Projects', projects: withIds(cv.projects, (item) => item.title).map(([id, item]) => ({ id, name: item.title, ...(item.year ? { year: String(item.year) } : {}), summary: text(item.description), ...technologies(item.tech), ...linked(item) })) },
      { kind: 'contributions', id: 'opensource', heading: cv.openSourceTitle, navigationLabel: '🌟 Open Source', items: withIds(cv.openSource, (item) => item.title).map(([id, item]) => ({ id, title: item.title, description: text(item.description), impact: `Impact: ${item.impact}`, ...technologies(item.tech), ...linked(item) })) },
      { kind: 'career-timeline', id: 'timeline-projects', heading: cv.timelineProjectsTitle, navigationLabel: '📈 Timeline', periods: withIds(cv.timelineProjects, (item) => splitPeriod(item.period).label ?? item.period).map(([id, item]) => { const { dates, label } = splitPeriod(item.period); return { id, period: { display: dates }, ...(label ? { label } : {}), focus: item.focus, projects: item.projects }; }) },
      { kind: 'education', id: 'education', heading: cv.educationTitle, navigationLabel: '🎓 Education', titleField: 'qualification', items: withIds(cv.education, (item) => item.degree).map(([id, item]) => ({ id, institution: item.school, qualification: item.degree, ...(item.details ? { details: item.details } : {}) })) },
      { kind: 'quote', id: 'quote', body: text(cv.quote) },
    ],
  };
}
