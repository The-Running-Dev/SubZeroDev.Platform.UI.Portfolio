// Page templates: whole pages made from the same blocks a host can use one by one (P35).
import React from "react";
import { AchievementList, CareerTimeline, CategoryGrid, ContributionList, CVHeader, CVSummary, EducationList, FilterBar, Hero, ProjectCard, ProjectList, ProjectStats, Quote, RecentProjects, ResultsHeader, RoleTimeline, SearchBox, SectionNav, StatGrid, TechOverview, TechStack } from "./blocks.js";
import { BackToFilters, ProjectCardView, labelsWith, linkElement } from "./elements.js";
import { describeProjectAge, filterProjects, genericProjectsPolicyV1, selectProjects } from "./engine.js";
import { checked, checkedProjectsQuery, composedItems, composedKinds, validateComposedPageViewModelV1, validateCVViewModelV1, validatePortfolioViewModelV1, validateProjectsViewModelV1, validateSiteChromeViewModelV1, validateVersionDisplayViewModelV1 } from "./validation.js";
import { ValidationError } from "./errors.js";

const compareOrdinal = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function navigationItem(item, key) { if (item.kind === "link") return linkElement(item.link, item.link.label, undefined, key); if (item.kind === "text") return React.createElement("span", { className: "szd-portfolio-navigation-text", key }, item.label); return React.createElement("span", { className: "szd-portfolio-navigation-group", key }, [React.createElement("span", { key: "label" }, item.label), ...item.items.map((link, i) => linkElement(link, link.label, undefined, `${key}-${i}`))]); }
export function SiteChrome({ model, renderIcon }) { checked(model, "site-chrome", validateSiteChromeViewModelV1); return React.createElement("header", { className: "szd-portfolio-site-chrome" }, [React.createElement("div", { className: "szd-portfolio-identity", key: "identity" }, [model.identity.iconKey === undefined || renderIcon === undefined ? null : React.createElement("span", { className: "szd-portfolio-icon", "aria-hidden": "true", key: "icon" }, renderIcon(model.identity.iconKey)), React.createElement("span", { className: "szd-portfolio-identity-name", key: "name" }, model.identity.name), model.identity.subtitle && React.createElement("span", { className: "szd-portfolio-identity-subtitle", key: "subtitle" }, model.identity.subtitle)]), React.createElement("nav", { className: "szd-portfolio-primary-navigation", "aria-label": "Primary navigation", key: "primary" }, model.primaryNavigation.map((item) => navigationItem(item, item.id))), React.createElement("nav", { className: "szd-portfolio-secondary-navigation", "aria-label": "Secondary navigation", key: "secondary" }, model.secondaryNavigation.map((item) => navigationItem(item, item.id))), model.footer && React.createElement("footer", { className: "szd-portfolio-footer", key: "footer" }, [React.createElement("span", { key: "text" }, model.footer.text), ...model.footer.links.map((link, i) => linkElement(link, link.label, undefined, `footer-${i}`))])]); }
export function VersionDisplay({ model }) { checked(model, "version-display", validateVersionDisplayViewModelV1); const text = model.prefix === undefined ? model.text : `${model.prefix} ${model.text}`; return React.createElement("span", { className: "szd-portfolio-version" }, model.link === undefined ? text : linkElement(model.link, text)); }

export function Portfolio({ model, renderIcon, renderLink }) {
  checked(model, "portfolio", validatePortfolioViewModelV1);
  const shared = { renderIcon, renderLink };
  return React.createElement("main", { className: "szd-portfolio-overview" },
    React.createElement(Hero, model.header),
    React.createElement(StatGrid, { items: model.statistics }),
    React.createElement(CategoryGrid, { categories: model.categories, ...shared }),
    React.createElement(TechStack, { technologies: model.technologies, ...shared }),
    React.createElement(RecentProjects, { projects: model.recentProjects, ...shared }));
}

/** Each CV section kind: its block, the props it needs, and the lists that make it empty. */
const cvBlocks = {
  summary: [CVSummary, ({ body }) => ({ body })],
  roles: [RoleTimeline, ({ roles }) => ({ roles }), "roles"],
  projects: [ProjectList, ({ projects }) => ({ projects }), "projects"],
  education: [EducationList, ({ items, titleField }) => ({ items, titleField }), "items"],
  achievements: [AchievementList, ({ items }) => ({ items }), "items"],
  "tech-overview": [TechOverview, ({ badges, chips }) => ({ badges, chips }), "badges", "chips"],
  contributions: [ContributionList, ({ items }) => ({ items }), "items"],
  "career-timeline": [CareerTimeline, ({ periods }) => ({ periods }), "periods"],
  quote: [Quote, ({ body }) => ({ body })],
};

export function CV({ model, richTextSlots = [], renderLink }) {
  checked(model, "cv", validateCVViewModelV1);
  const { navigation } = model;
  const shown = model.sections.filter((section) => { const lists = cvBlocks[section.kind].slice(2); return lists.length === 0 || lists.some((field) => section[field].length > 0); });
  const listed = shown.filter((section) => section.navigationLabel !== undefined).map((section) => ({ targetId: section.id, label: section.navigationLabel }));
  const top = navigation?.backToTop;
  return React.createElement("main", { className: "szd-portfolio-cv" },
    React.createElement(CVHeader, { header: model.header, renderLink, id: top !== undefined && !shown.some((section) => section.id === top.targetId) ? top.targetId : undefined },
      navigation === undefined ? null : React.createElement(SectionNav, { label: navigation.label, items: listed, renderLink })),
    shown.map((section) => {
      const [Block, props] = cvBlocks[section.kind];
      // Anchors exist where the page links to them; a page without navigation keeps its markup free of ids.
      return React.createElement(Block, { key: section.id, id: navigation === undefined ? undefined : section.id, className: "szd-portfolio-cv-section", heading: section.heading, richTextSlots, renderLink, ...props(section) });
    }),
    top === undefined ? null : React.createElement("p", { className: "szd-portfolio-back-to-top" }, linkElement({ label: top.label, href: `#${top.targetId}` }, top.label, renderLink)));
}

function projectsFacetControl(key, className, legend, items, selectedIds, resolveId, resolveLabel) {
  if (items.length === 0) return null;
  return React.createElement("fieldset", { className, key }, [
    React.createElement("legend", { key: "legend" }, legend),
    ...items.map((item) => {
      const id = resolveId(item);
      const selected = selectedIds.includes(id);
      return React.createElement("label", { key: id, className: `${className}-choice`, "data-szd-portfolio-selected": selected ? "true" : undefined }, [
        React.createElement("input", { type: "checkbox", defaultChecked: selected, key: "input" }),
        React.createElement("span", { key: "label" }, resolveLabel(item)),
      ]);
    }),
  ]);
}

const catalogCardNames = { root: "szd-portfolio-projects-card", title: "szd-portfolio-projects-card-title", summary: "szd-portfolio-projects-card-summary", tags: "szd-portfolio-projects-card-tags", technologies: "szd-portfolio-projects-card-technologies", links: "szd-portfolio-projects-card-links" };

/** The page without actions: one state of the catalog, as rendered on a server. */
function ProjectsSnapshot({ model, query, renderLink }) {
  const results = filterProjects(model, query);
  const availableTags = [...new Set(model.projects.flatMap((project) => project.tags))].sort(compareOrdinal);
  const stateKey = JSON.stringify([query.search, [...query.categoryIds].sort(compareOrdinal), [...query.tags].sort(compareOrdinal), query.sortChoiceId]);

  const controls = React.createElement("div", { className: "szd-portfolio-projects-controls", key: stateKey }, [
    React.createElement("label", { className: "szd-portfolio-projects-search", key: "search" }, [
      React.createElement("span", { key: "label" }, "Search"),
      React.createElement("input", { type: "search", defaultValue: query.search, key: "input" }),
    ]),
    projectsFacetControl("categories", "szd-portfolio-projects-categories", "Categories", model.categories, query.categoryIds, (category) => category.id, (category) => category.label),
    projectsFacetControl("tags", "szd-portfolio-projects-tags", "Tags", availableTags.map((tag) => ({ id: tag, label: tag })), query.tags, (tag) => tag.id, (tag) => tag.label),
    model.sortChoices.length === 0 ? null : React.createElement("label", { className: "szd-portfolio-projects-sort", key: "sort" }, [
      React.createElement("span", { key: "label" }, "Sort"),
      React.createElement("select", { defaultValue: query.sortChoiceId, key: "select" }, model.sortChoices.map((choice) => React.createElement("option", { key: choice.id, value: choice.id }, choice.label))),
    ]),
  ]);

  const list = results.length === 0
    ? (model.emptyLabel === undefined ? null : React.createElement("p", { className: "szd-portfolio-projects-empty", key: "empty" }, model.emptyLabel))
    : React.createElement("ul", { className: "szd-portfolio-projects-results", key: "results" }, results.map((project) =>
      React.createElement(ProjectCardView, { key: project.id, project, renderLink, element: "li", order: ["title", "summary", "technologies", "tags", "links"], classes: catalogCardNames })));

  return React.createElement("section", { className: "szd-portfolio-projects-view", "aria-label": model.heading }, [
    React.createElement("h2", { className: "szd-portfolio-projects-heading", key: "heading" }, model.heading),
    controls,
    list,
  ]);
}

/** The catalog's figures. One is left out when the model or the clock it needs is missing. */
const statisticItems = ({ total, technologies, recentlyUpdated, averageAgeYears }, model, labels) => [
  { id: "total", label: labels.total, value: String(total) },
  recentlyUpdated === undefined ? undefined : { id: "recently-updated", label: labels.recentlyUpdated, value: String(recentlyUpdated) },
  model.subcategories === undefined ? undefined : { id: "technologies", label: technologies === 1 ? labels.technology : labels.technologies, value: String(technologies) },
  averageAgeYears === undefined ? undefined : { id: "average-age", label: labels.averageAge, value: `${averageAgeYears}y` },
].filter(Boolean);

/** The controlled page. The engine decides what is shown and the host owns the query. */
function ProjectsWorkspace({ model, query, policy = genericProjectsPolicyV1, clock, onAction, renderLink, labels: given, collapsedTagCount, showClearAll = true, showSort = true, resultsNavigation }) {
  const labels = labelsWith(given);
  // Held here and not in the cards, so a card stays open when filtering takes it away and brings it back.
  const [open, setOpen] = React.useState(() => new Set());
  const results = selectProjects(model, query, policy, clock);
  const tagLabels = Object.fromEntries((model.tagChoices ?? []).map((choice) => [choice.id, choice.label]));
  const act = (action) => {
    // Under an exclusive selection each control's All is its own selection, not the absence of one.
    if (policy.selection === "exclusive" && action.kind === "clear-facet") return onAction({ kind: action.facet === "tag" ? "select-tagged" : "select-all-categories" });
    return onAction(action);
  };
  const filter = (action) => { act(action); if (action.kind !== "clear-all") resultsNavigation?.onShowResults(); };
  const back = resultsNavigation && { label: resultsNavigation.backToFiltersLabel, onClick: resultsNavigation.onBackToFilters };
  const empty = results.visibleCount === 0 && results.unmatchedFacet !== "subcategory";
  const expand = (id, expanded) => setOpen((current) => { const next = new Set(current); if (expanded) next.add(id); else next.delete(id); return next; });
  const controls = ["updated", "category", "subcategory", "tag", ...(showSort ? ["sort"] : []), ...(showClearAll ? ["clear-all"] : [])];
  return React.createElement("section", { className: "szd-portfolio-projects-view", "aria-label": model.heading },
    React.createElement("h2", { className: "szd-portfolio-projects-heading" }, model.heading),
    React.createElement(ProjectStats, { items: statisticItems(results.statistics, model, labels) }),
    React.createElement(SearchBox, { value: query.search, label: labels.search, clearLabel: labels.clearSearch, onChange: (value) => onAction({ kind: "search", value }) }),
    React.createElement(FilterBar, { results, onAction: filter, controls, labels, sort: { value: query.sortChoiceId, choices: model.sortChoices } }),
    React.createElement(ResultsHeader, { visibleCount: results.visibleCount, totalCount: results.totalCount, search: query.search, labels, unmatchedFacet: results.unmatchedFacet, backToFilters: empty ? back : undefined }),
    empty ? null : React.createElement("ul", { className: "szd-portfolio-project-grid" }, results.projects.map((project) =>
      React.createElement("li", { className: "szd-portfolio-entries-item", key: project.id }, React.createElement(ProjectCard, {
        project, tagLabels, collapsedTagCount, renderLink, labels,
        expanded: open.has(project.id), onExpandedChange: (expanded) => expand(project.id, expanded),
        activeTags: query.tags, tagsDisabled: results.disabled.cardTag, onTagSelect: (id) => onAction({ kind: "select-tag", id, from: "card" }),
        age: clock === undefined || project.updatedAt === undefined ? undefined : describeProjectAge(project.updatedAt, clock),
      })))),
    empty || back === undefined ? null : React.createElement(BackToFilters, back));
}

export function Projects(props) {
  checked(props.model, "projects", validateProjectsViewModelV1);
  checkedProjectsQuery(props.query);
  return React.createElement(props.onAction === undefined ? ProjectsSnapshot : ProjectsWorkspace, props);
}

// --- Composed page ----------------------------------------------------------

const composedBlocks = {
  quote: (body) => [Quote, { body }],
  summary: (body) => [CVSummary, { body }],
  roles: (roles) => [RoleTimeline, { roles }],
  projects: (projects) => [RecentProjects, { projects }],
  contributions: (items) => [ContributionList, { items }],
  "career-timeline": (periods) => [CareerTimeline, { periods }],
  achievements: (items) => [AchievementList, { items: items.map((item) => item.body) }],
  "tech-overview": (items, content) => { const badges = new Set(content.techOverview.badges); return [TechOverview, { badges: items.filter((item) => badges.has(item)), chips: items.filter((item) => !badges.has(item)).map((item) => item.label) }]; },
  statistics: (items) => [StatGrid, { items }],
  categories: (categories) => [CategoryGrid, { categories }],
  technologies: (technologies) => [TechStack, { technologies }],
  education: (items, content, section) => [EducationList, { items, titleField: section.titleField }],
};

/** What a section shows: its text, or the items it selects in the order it names them. */
function selectedContent(section, content) {
  const kind = composedKinds[section.kind];
  if (!kind.items) return content[kind.content];
  const items = composedItems(section.kind, content);
  if (section.itemIds === undefined) return items;
  const byId = new Map(items.map((item) => [item.id, item]));
  return section.itemIds.map((id) => byId.get(id));
}

/** Rich text the layout renders but the host did not supply. The validator cannot see the slots. */
function missingSlots(model, slots) {
  const known = new Set(slots.map((slot) => slot.id));
  const issues = new Map();
  const visit = (value, path) => {
    if (value === null || typeof value !== "object") return;
    if (value.kind === "rich-text-slot") { if (!known.has(value.slotId)) issues.set(JSON.stringify(path), { code: "view.unknown_rich_text_slot", path: [...path, "slotId"], message: "The host supplies no rich text with this id." }); return; }
    for (const [key, child] of Object.entries(value)) visit(child, [...path, Array.isArray(value) ? Number(key) : key]);
  };
  for (const section of model.layout.sections) {
    const { content: field, items } = composedKinds[section.kind];
    const selected = selectedContent(section, model.content);
    if (!items) visit(selected, ["content", field]);
    else if (field !== "techOverview") for (const item of selected) visit(item, ["content", field, model.content[field].indexOf(item)]);
  }
  return [...issues.values()];
}

export function ComposedPage({ model, renderLink, renderIcon, richTextSlots = [], sectionIdPrefix = "" }) {
  checked(model, "composed-page", validateComposedPageViewModelV1);
  const issues = missingSlots(model, richTextSlots);
  if (issues.length > 0) throw new ValidationError("view.validation_failed", "composed-page view model is invalid.", { modelKind: "composed-page", issues });
  return React.createElement("div", { className: "szd-portfolio-composed-page" }, model.layout.sections.map((section) => {
    const id = `${sectionIdPrefix}${section.id}`;
    const selected = selectedContent(section, model.content);
    if (section.kind === "hero") return React.createElement("section", { className: "szd-portfolio-section", id, key: id }, React.createElement(Hero, selected));
    const [Block, props] = composedBlocks[section.kind](selected, model.content, section);
    return React.createElement(Block, { key: id, id, heading: section.heading, headingLevel: 2, richTextSlots, renderLink, renderIcon, ...props });
  }));
}
