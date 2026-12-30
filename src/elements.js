// Shared parts of the public blocks and the page templates. Internal: "./blocks" is the public entry.
import React from "react";
import { selectLinkDestination } from "./links.js";

const h = React.createElement;
// Omitted optional content produces no element at all (P48).
export const nothing = () => h(React.Fragment);
export const names = (...list) => list.filter(Boolean).join(" ");
export const itemId = (id) => ({ "data-szd-portfolio-item": id });

/** One link: the host's renderer or an anchor for a safe destination, and plain text for anything else. */
export function linkElement(link, content, renderLink, key) {
  const className = "szd-portfolio-link";
  const href = selectLinkDestination(link);
  if (href === undefined) return h("span", { className, key }, content);
  const newContext = link.target === "new-context";
  if (renderLink) return h(React.Fragment, { key }, renderLink({ href, newContext, className, accessibleLabel: link.accessibleLabel, children: content }));
  return h("a", { className, key, href, "aria-label": link.accessibleLabel, target: newContext ? "_blank" : undefined, rel: newContext ? "noopener noreferrer" : undefined }, content);
}

export function Title({ level, className, children }) {
  return h(`h${Math.min(Math.max(level, 1), 6)}`, { className: names("szd-portfolio-entry-title", className) }, children);
}

export function Section({ id, className, name, heading, headingLevel = 2, children }) {
  return h("section", { id, className: names("szd-portfolio-section", name, className) },
    heading === undefined ? null : h(`h${headingLevel}`, { className: "szd-portfolio-section-heading" }, heading), children);
}

export const entryLevel = ({ heading, headingLevel = 2 }) => (heading === undefined ? headingLevel : headingLevel + 1);

/** A section holding one list element, with each entry rendered by its own public block. */
export function EntryList({ block, name, listName, items, idOf = (item) => item.id, render }) {
  if (items.length === 0) return nothing();
  return h(Section, { ...block, name }, h("ul", { className: names("szd-portfolio-entries", listName) },
    items.map((item) => h("li", { className: "szd-portfolio-entries-item", key: idOf(item) }, render(item)))));
}

export const slotMap = (slots = []) => new Map(slots.map((slot) => [slot.id, slot.content]));
export function CVText({ text, slots, className }) {
  return text.kind === "text" ? h("p", { className }, text.value) : h("div", { className }, slotMap(slots).get(text.slotId) ?? null);
}

export function LabelList({ labels, links = [], renderLink, className }) {
  if (labels.length === 0) return null;
  const linkFor = new Map(links.map((link) => [link.label, link]));
  return h("ul", { className: names("szd-portfolio-labels", className) }, labels.map((label, index) =>
    h("li", { className: "szd-portfolio-label", key: `${index}-${label}` }, linkFor.has(label) ? linkElement(linkFor.get(label), label, renderLink) : label)));
}

export const periodText = (period) => period.display ?? (period.ongoing ? `${period.start} – Present` : `${period.start} – ${period.end}`);
export const paragraph = (className, value) => (value === undefined ? null : h("p", { className }, value));

const defaultLabels = {
  search: "Search", clearSearch: "Clear search", clearAll: "Clear all", categories: "Categories", technologies: "Technologies", technology: "Technology", tags: "Tags",
  updated: "Updated", sort: "Sort", all: "All", multiple: "Multiple", activeFilters: "Active filters", recent: "Recent", viewMore: "View more", viewLess: "View less",
  anyTagged: "Any tag", popular: "Popular", common: "Common", rare: "Rare", total: "Total", recentlyUpdated: "Recently updated", averageAge: "Average age",
  result: "Project", results: "Projects", emptyTitle: "No projects found", emptyHint: "Try another search or filter.",
};
export const labelsWith = (labels) => ({ ...defaultLabels, ...labels });


const cardNames = { root: "szd-portfolio-entry szd-portfolio-project", title: "szd-portfolio-project-title", summary: "szd-portfolio-project-summary", tags: "szd-portfolio-labels szd-portfolio-project-tags", technologies: "szd-portfolio-labels szd-portfolio-project-technologies", links: "szd-portfolio-project-links" };
const cardOrder = ["title", "summary", "tags", "technologies", "links", "footer"];

/**
 * The one project card. `element`, `order` and `classes` are internal: they keep the markup of the
 * Projects page without actions, which lists technologies first and has its own class names.
 */
export function ProjectCardView({ id, className, headingLevel = 3, renderLink, project, tagLabels = {}, collapsedTagCount, expanded, onExpandedChange, activeTags = [], tagsDisabled = false, onTagSelect, age, labels: given, element = "article", order = cardOrder, classes = cardNames }) {
  const labels = labelsWith(given);
  const [ownExpanded, setOwnExpanded] = React.useState(false);
  const open = expanded ?? ownExpanded;
  const collapses = collapsedTagCount !== undefined;
  const tags = collapses && !open ? project.tags.slice(0, collapsedTagCount) : project.tags;
  const hidden = project.tags.length - tags.length;
  const linkFor = new Map((project.tagLinks ?? []).map((link) => [link.label, link]));
  const tagElement = (tag) => {
    const text = tagLabels[tag] ?? tag;
    if (onTagSelect) return h("button", { type: "button", className: "szd-portfolio-tag", "aria-pressed": activeTags.includes(tag), "data-szd-portfolio-active": activeTags.includes(tag) ? "" : undefined, disabled: tagsDisabled, onClick: () => onTagSelect(tag) }, text);
    return linkFor.has(tag) ? linkElement(linkFor.get(tag), text, renderLink) : text;
  };
  const list = (name, items, content, more) => (items.length === 0 ? null : h("ul", { className: classes[name], key: name }, items.map((item, index) => h("li", { key: `${index}-${item}` }, content(item))), more));
  const parts = {
    title: () => h(`h${headingLevel}`, { className: classes.title, key: "title" }, project.title),
    summary: () => h("p", { className: classes.summary, key: "summary" }, project.summary),
    tags: () => list("tags", tags, tagElement, hidden === 0 ? null : h("li", { className: "szd-portfolio-more-tags" }, `+${hidden}`)),
    technologies: () => list("technologies", project.technologies, (technology) => technology),
    links: () => (project.links.length === 0 ? null : h("div", { className: classes.links, key: "links" }, project.links.map((link, index) => linkElement(link, link.label, renderLink, index)))),
    // The date and View more share a line, so a host can lay them out together.
    footer: () => (age === undefined && !collapses ? null : h("div", { className: "szd-portfolio-project-footer", key: "footer" },
      age === undefined ? null : h("p", { className: "szd-portfolio-project-age" }, h("span", { className: "szd-portfolio-project-age-label" }, age.label), age.recent ? h("span", { className: "szd-portfolio-project-recent" }, labels.recent) : null),
      collapses ? h("button", { type: "button", className: "szd-portfolio-view-more", "aria-expanded": open, "aria-label": `${open ? labels.viewLess : labels.viewMore}: ${project.title}`, onClick: () => { setOwnExpanded(!open); onExpandedChange?.(!open); } }, open ? labels.viewLess : labels.viewMore) : null)),
  };
  return h(element, { id, className: names(classes.root, className), "data-szd-portfolio-item": element === "article" ? project.id : undefined }, order.map((part) => parts[part]()));
}

/** Under the results, or beside the empty message. */
export const BackToFilters = ({ label, onClick }) => h("button", { type: "button", className: "szd-portfolio-back-to-filters", onClick: () => onClick() }, label);
