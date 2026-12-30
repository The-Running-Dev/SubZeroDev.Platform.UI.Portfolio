// Display blocks. They show values and report actions: no filter, date, URL or loading logic lives here (P39).
import React from "react";
import { ReaderModeControl, TextSizeControl, ThemeToggle } from "./controls.js";
import { BackToFilters, CVText, EntryList, LabelList, ProjectCardView, Section, Title, entryLevel, itemId, labelsWith, linkElement, names, nothing, paragraph, periodText, slotMap } from "./elements.js";
import { dateRangeLabels } from "./engine.js";
import { selectLinkDestination } from "./links.js";

const h = React.createElement;

// --- CV ---------------------------------------------------------------------

/** `children` is internal: the CV page places its section navigation inside the header. */
export function CVHeader({ id, className, headingLevel = 1, renderLink, header, children }) {
  return h("header", { id, className: names("szd-portfolio-cv-header", className) },
    h(Title, { level: headingLevel }, header.name),
    paragraph("szd-portfolio-cv-headline", header.headline),
    header.focus === undefined || header.focus.length === 0 ? null : paragraph("szd-portfolio-cv-focus", header.focus.join(" · ")),
    header.contact.length === 0 ? null : h("ul", { className: "szd-portfolio-cv-contact" }, header.contact.map((link, index) => h("li", { key: index }, linkElement(link, link.label, renderLink)))),
    children);
}

export function SectionNav({ id, className, renderLink, label, items }) {
  if (items.length === 0) return nothing();
  return h("nav", { id, className: names("szd-portfolio-section-nav", className), "aria-label": label },
    items.map((item) => linkElement({ label: item.label, href: `#${item.targetId}` }, item.label, renderLink, item.targetId)));
}

export function TechOverview({ badges, chips, ...block }) {
  if (badges.length === 0 && chips.length === 0) return nothing();
  return h(Section, { ...block, name: "szd-portfolio-tech-overview" },
    badges.length === 0 ? null : h("ul", { className: "szd-portfolio-badges" }, badges.map((badge) => h("li", { key: badge.id }, h("img", { className: "szd-portfolio-badge", src: badge.imageUrl, alt: badge.label })))),
    h(LabelList, { labels: chips, className: "szd-portfolio-chips" }));
}

export function RoleEntry({ id, className, headingLevel = 3, renderLink, richTextSlots, role }) {
  return h("article", { id, className: names("szd-portfolio-entry szd-portfolio-cv-role", className), ...itemId(role.id) },
    h(Title, { level: headingLevel }, role.title),
    paragraph("szd-portfolio-cv-organization", role.organization),
    role.website === undefined ? null : h("p", { className: "szd-portfolio-cv-website" }, linkElement(role.website, role.website.label, renderLink)),
    paragraph("szd-portfolio-cv-period", periodText(role.period)),
    paragraph("szd-portfolio-cv-location", role.location),
    role.summary === undefined ? null : h(CVText, { text: role.summary, slots: richTextSlots, className: "szd-portfolio-cv-summary" }),
    achievementItems(role.achievements, richTextSlots),
    h(LabelList, { labels: role.technologies, links: role.technologyLinks, renderLink, className: "szd-portfolio-cv-technologies" }));
}

export function RoleTimeline({ roles, richTextSlots, ...block }) {
  return h(EntryList, { block, name: "szd-portfolio-role-timeline", items: roles, render: (role) => h(RoleEntry, { role, richTextSlots, renderLink: block.renderLink, headingLevel: entryLevel(block) }) });
}

export function EducationEntry({ id, className, headingLevel = 3, item, titleField = "institution" }) {
  const other = titleField === "institution" ? "qualification" : "institution";
  return h("article", { id, className: names("szd-portfolio-entry szd-portfolio-cv-education", className), ...itemId(item.id) },
    h(Title, { level: headingLevel }, item[titleField]),
    paragraph(`szd-portfolio-cv-${other}`, item[other]),
    paragraph("szd-portfolio-cv-period", item.period),
    paragraph("szd-portfolio-cv-details", item.details));
}

export function EducationList({ items, titleField, ...block }) {
  return h(EntryList, { block, name: "szd-portfolio-education-list", items, render: (item) => h(EducationEntry, { item, titleField, headingLevel: entryLevel(block) }) });
}

export function CVSummary({ body, richTextSlots, ...block }) {
  return h(Section, { ...block, name: "szd-portfolio-cv-about" }, h(CVText, { text: body, slots: richTextSlots, className: "szd-portfolio-body" }));
}

function achievementItems(items, slots) {
  return items.length === 0 ? null : h("ul", { className: "szd-portfolio-cv-achievements" }, items.map((item, index) =>
    h("li", { key: index }, item.kind === "text" ? item.value : slotMap(slots).get(item.slotId) ?? null)));
}

export function AchievementList({ items, richTextSlots, ...block }) {
  return items.length === 0 ? nothing() : h(Section, { ...block, name: "szd-portfolio-achievement-list" }, achievementItems(items, richTextSlots));
}

const linkedTitle = (text, link, renderLink) => (link === undefined ? text : linkElement(link, text, renderLink));

export function ContributionList({ items, richTextSlots, ...block }) {
  return h(EntryList, { block, name: "szd-portfolio-contribution-list", items, render: (item) =>
    h("article", { className: "szd-portfolio-entry szd-portfolio-cv-contribution", ...itemId(item.id) },
      h(Title, { level: entryLevel(block) }, linkedTitle(item.title, item.link, block.renderLink)),
      h(CVText, { text: item.description, slots: richTextSlots, className: "szd-portfolio-cv-description" }),
      paragraph("szd-portfolio-cv-impact", item.impact),
      h(LabelList, { labels: item.technologies, links: item.technologyLinks, renderLink: block.renderLink, className: "szd-portfolio-cv-technologies" })) });
}

export function CareerTimeline({ periods, ...block }) {
  return h(EntryList, { block, name: "szd-portfolio-career-timeline", items: periods, render: (item) =>
    h("article", { className: "szd-portfolio-entry szd-portfolio-cv-career-period", ...itemId(item.id) },
      item.label === undefined ? null : h(Title, { level: entryLevel(block), className: "szd-portfolio-cv-career-label" }, item.label),
      paragraph("szd-portfolio-cv-period", periodText(item.period)),
      paragraph("szd-portfolio-cv-career-focus", item.focus),
      h(LabelList, { labels: item.projects, className: "szd-portfolio-cv-career-projects" })) });
}

export function ProjectList({ projects, richTextSlots, ...block }) {
  return h(EntryList, { block, name: "szd-portfolio-cv-project-list", items: projects, render: (project) =>
    h("article", { className: "szd-portfolio-entry szd-portfolio-cv-project", ...itemId(project.id) },
      h(Title, { level: entryLevel(block) }, linkedTitle(project.name, project.link, block.renderLink)),
      paragraph("szd-portfolio-cv-year", project.year),
      project.summary === undefined ? null : h(CVText, { text: project.summary, slots: richTextSlots, className: "szd-portfolio-cv-summary" }),
      h(LabelList, { labels: project.technologies, links: project.technologyLinks, renderLink: block.renderLink, className: "szd-portfolio-cv-technologies" })) });
}

export function Quote({ body, richTextSlots, ...block }) {
  return h(Section, { ...block, name: "szd-portfolio-quote" }, h("blockquote", null, h(CVText, { text: body, slots: richTextSlots, className: "szd-portfolio-body" })));
}

// --- Projects ----------------------------------------------------------------

export function SearchBox({ id, className, value, label, clearLabel, onChange }) {
  // The button goes away with the text, so the reader's place moves to the box.
  const clear = (event) => { event.currentTarget.parentElement.querySelector("input").focus(); onChange(""); };
  return h("div", { id, className: names("szd-portfolio-search", className) },
    h("label", null, h("span", null, label), h("input", { type: "search", value, onChange: (event) => onChange(event.target.value) })),
    value === "" ? null : h("button", { type: "button", className: "szd-portfolio-search-clear", onClick: clear }, clearLabel));
}

const several = "several";
function FilterSelect({ name, label, value, options, groups = [], disabled, onChange }) {
  const show = (option) => h("option", { key: option.value, value: option.value, disabled: option.unavailable, hidden: option.unavailable }, option.text);
  return h("label", { className: names("szd-portfolio-filter", `szd-portfolio-filter-${name}`) }, h("span", null, label),
    h("select", { value, disabled, onChange: (event) => onChange(event.target.value) }, options.map(show), groups.filter((group) => group.options.length > 0).map((group) => h("optgroup", { key: group.label, label: group.label }, group.options.map(show)))));
}

/** A range without projects is not offered. When an address asks for one, the control still names it and not another. */
function dateOptions({ choices, displayed }) {
  const offered = choices.map((choice) => ({ value: choice.id, text: `${choice.label} (${choice.count})` }));
  return choices.some((choice) => choice.id === displayed) ? offered : [{ value: displayed, text: `${dateRangeLabels[displayed]} (0)`, unavailable: true }, ...offered];
}

export function FilterBar({ id, className, results, onAction, controls = ["category", "subcategory", "tag", "updated", "sort", "clear-all"], sort, labels: given }) {
  const labels = labelsWith(given);
  // Values are prefixed, so no catalog id can be mistaken for "all" or "several".
  const facet = (name, label, choices, allCount, allFound, disabled, choose, groupNames) => {
    const selected = choices.filter((choice) => choice.selected);
    const text = (title, count, found) => `${title} (${found === undefined ? count : `${found} of ${count}`})`;
    const option = (choice) => ({ value: `id:${choice.id}`, text: text(choice.label, choice.count, choice.searchCount) });
    return h(FilterSelect, {
      key: name, name, label, disabled,
      value: selected.length === 0 ? "all" : selected.length === 1 ? `id:${selected[0].id}` : several,
      options: [{ value: "all", text: text(labels.all, allCount, allFound) }, ...(selected.length > 1 ? [{ value: several, text: labels.multiple, unavailable: true }] : []), ...(groupNames ? [] : choices.map(option))],
      groups: groupNames?.map((group) => ({ label: labels[group], options: choices.filter((choice) => choice.frequency === group).map(option) })),
      onChange: (value) => onAction(value === "all" ? { kind: "clear-facet", facet: name } : choose(value.slice(3))),
    });
  };
  // A search that disables a control covers the whole catalog, so what is visible is what All would find.
  const found = (disabled) => (disabled ? results.visibleCount : undefined);
  const render = {
    category: () => results.categories.length === 0 ? null : facet("category", labels.categories, results.categories, results.totalCount, found(results.disabled.category), results.disabled.category, (choice) => ({ kind: "select-category", id: choice })),
    subcategory: () => results.subcategories.length === 0 ? null : facet("subcategory", labels.technologies, results.subcategories, results.totalCount, found(results.disabled.subcategory), results.disabled.subcategory, (choice) => ({ kind: "select-subcategory", id: choice })),
    tag: () => facet("tag", labels.tags, results.tags, results.tagged.count, undefined, false, (choice) => ({ kind: "select-tag", id: choice, from: "control" }), ["popular", "common", "rare"]),
    updated: () => results.dates === undefined ? null : h(FilterSelect, { key: "updated", name: "updated", label: labels.updated, disabled: results.disabled.updated, value: results.dates.displayed, options: dateOptions(results.dates), onChange: (range) => onAction({ kind: "set-updated", range }) }),
    sort: () => sort === undefined || sort.choices.length === 0 ? null : h(FilterSelect, { key: "sort", name: "sort", label: labels.sort, value: sort.value, options: sort.choices.map((choice) => ({ value: choice.id, text: choice.label })), onChange: (choice) => onAction({ kind: "set-sort", id: choice }) }),
    "clear-all": () => h("button", { key: "clear-all", type: "button", className: "szd-portfolio-clear-all", onClick: () => onAction({ kind: "clear-all" }) }, labels.clearAll),
  };
  return h("div", { id, className: names("szd-portfolio-filter-bar", className) },
    controls.map((control) => render[control]()),
    results.activeFilters.length === 0 ? null : h("div", { className: "szd-portfolio-active-filters" }, h("span", null, labels.activeFilters), h("ul", null, results.activeFilters.map((filter) => h("li", { key: `${filter.facet}-${filter.id}` }, filter.label)))));
}

export function ResultsHeader({ id, className, headingLevel = 3, visibleCount, search = "", labels: given, unmatchedFacet, backToFilters }) {
  const labels = labelsWith(given);
  const empty = visibleCount === 0 && unmatchedFacet !== "subcategory";
  const count = `${visibleCount === 1 ? labels.result : labels.results}: ${visibleCount}`;
  return h("div", { id, className: names("szd-portfolio-results-header", className), role: "status" },
    h(`h${headingLevel}`, { className: "szd-portfolio-results-count" }, empty ? labels.emptyTitle : search === "" ? count : `"${search}" ${count}`),
    empty ? paragraph("szd-portfolio-results-hint", labels.emptyHint) : null,
    backToFilters === undefined ? null : h(BackToFilters, backToFilters));
}

export function ProjectHeader({ id, className, headingLevel = 1, title, subtitle }) {
  return h("header", { id, className: names("szd-portfolio-project-header", className) }, h(Title, { level: headingLevel, className: "szd-portfolio-title" }, title), paragraph("szd-portfolio-summary", subtitle));
}

/** One project. A tag is a button when it can be selected, a link when it has one, and text otherwise. */
export function ProjectCard({ element, order, classes, ...props }) {
  return h(ProjectCardView, props);
}

// --- Home --------------------------------------------------------------------

export function Hero({ id, className, headingLevel = 1, title, summary }) {
  return h("header", { id, className: names("szd-portfolio-hero", className) }, h(Title, { level: headingLevel, className: "szd-portfolio-title" }, title), paragraph("szd-portfolio-summary", summary));
}

const statistics = (name) => ({ items, ...block }) => {
  if (items.length === 0) return nothing();
  return h(Section, { ...block, name }, h("ul", { className: "szd-portfolio-statistics" }, items.map((item) => h("li", { className: "szd-portfolio-statistic", key: item.id, ...itemId(item.id) },
    h("p", { className: "szd-portfolio-statistic-value" }, item.value), h("p", { className: "szd-portfolio-statistic-label" }, item.label)))));
};
export const StatGrid = statistics("szd-portfolio-stat-grid");
export const ProjectStats = statistics("szd-portfolio-project-stats");

export function CategoryGrid({ categories, renderIcon, ...block }) {
  if (categories.length === 0) return nothing();
  return h(Section, { ...block, name: "szd-portfolio-category-grid" }, h("ul", { className: "szd-portfolio-categories" }, categories.map((category) => {
    const content = h(React.Fragment, null,
      // A category's icon is host content and stays exposed; the host's renderer hides a decorative one.
      category.iconKey === undefined || renderIcon === undefined ? null : h("span", { className: "szd-portfolio-category-icon" }, renderIcon(category.iconKey)),
      h(Title, { level: entryLevel(block), className: "szd-portfolio-category-title" }, category.count === undefined ? category.label : `${category.label} (${category.count})`),
      paragraph("szd-portfolio-category-description", category.description));
    return h("li", { className: "szd-portfolio-category", key: category.id, ...itemId(category.id) }, category.link === undefined ? content : linkElement(category.link, content, block.renderLink));
  })));
}

export function TechStack({ technologies, renderIcon, ...block }) {
  if (technologies.length === 0) return nothing();
  return h(Section, { ...block, name: "szd-portfolio-tech-stack" }, h("ul", { className: "szd-portfolio-technologies" }, technologies.map((technology) => {
    const more = technology.subTechnologies ?? [];
    const content = h(React.Fragment, null,
      technology.iconKey === undefined || renderIcon === undefined ? null : h("span", { className: "szd-portfolio-icon", "aria-hidden": "true" }, renderIcon(technology.iconKey)),
      h("span", { className: "szd-portfolio-technology-label" }, technology.label),
      more.length === 0 ? null : h("span", { className: "szd-portfolio-technology-indicator" }, "▼"),
      technology.categoryLabel === undefined ? null : h("span", { className: "szd-portfolio-technology-category" }, technology.categoryLabel));
    const linked = technology.link !== undefined && selectLinkDestination(technology.link) !== undefined;
    // The names show on hover and focus, and always where the device cannot hover (see the stylesheet).
    return h("li", { className: "szd-portfolio-technology", key: technology.id, ...itemId(technology.id), tabIndex: more.length > 0 && !linked ? 0 : undefined },
      linkElement(technology.link ?? { label: technology.label }, content, block.renderLink),
      more.length === 0 ? null : h("div", { className: "szd-portfolio-technology-more" },
        // The box repeats the name for the eye only.
        h("p", { className: "szd-portfolio-technology-more-title", "aria-hidden": "true" }, technology.label),
        h("ul", { className: "szd-portfolio-technology-names" }, more.map((name, index) => h("li", { key: `${index}-${name}` }, name)))));
  })));
}

export function RecentProjects({ projects, collapsedTagCount, ...block }) {
  return h(EntryList, { block, name: "szd-portfolio-recent-projects", listName: "szd-portfolio-project-grid", items: projects, render: (project) => h(ProjectCard, { project, collapsedTagCount, renderLink: block.renderLink, headingLevel: entryLevel(block) }) });
}

export { ReaderModeControl, TextSizeControl, ThemeToggle };
