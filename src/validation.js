import { ValidationError } from "./errors.js";
import { projectDateRanges, projectSortIds } from "./engine.js";
import { parseInstant } from "./instants.js";
import { isSafeHref, isSafeImageUrl } from "./links.js";

/** @typedef {(string | number)[]} IssuePath */

function issue(code, path, message) {
  return { code, path, message };
}

function isRecord(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function pushUnknownFields(value, allowed, path, issues) {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      issues.push(issue("view.unknown_field", [...path, key], "Unknown field."));
    }
  }
}

function validateRequiredString(value, path, issues) {
  if (!isNonEmptyString(value)) {
    issues.push(issue("view.required_string", path, "A non-empty string is required."));
    return false;
  }
  return true;
}

function validateStringArray(value, path, issues) {
  if (!Array.isArray(value)) {
    issues.push(issue("view.expected_array", path, "An array is required."));
    return false;
  }
  value.forEach((item, index) => validateRequiredString(item, [...path, index], issues));
  return true;
}

function validateOptionalString(value, field, path, issues) {
  if (value[field] !== undefined) validateRequiredString(value[field], [...path, field], issues);
}

function validateLink(value, path, issues) {
  if (!isRecord(value)) {
    issues.push(issue("view.expected_object", path, "A link object is required."));
    return;
  }
  validateRequiredString(value.label, [...path, "label"], issues);
  if (value.href !== undefined && !isSafeHref(value.href)) {
    issues.push(issue("view.invalid_link", [...path, "href"], "A link href must be a fragment, a root-relative path, or an http, https, mailto or tel URL."));
  }
  validateOptionalString(value, "accessibleLabel", path, issues);
  if (value.target !== undefined && value.target !== "same-context" && value.target !== "new-context") {
    issues.push(issue("view.invalid_link_target", [...path, "target"], "Unsupported link target."));
  }
  if (value.target === "new-context" && !isNonEmptyString(value.href)) {
    issues.push(issue("view.invalid_link_target", [...path, "target"], "A new context requires an href."));
  }
  pushUnknownFields(value, new Set(["label", "href", "accessibleLabel", "target"]), path, issues);
}

/** Links for labels that are already in `labels`: each must name one of them, once. */
function validateLabelLinks(value, labels, path, issues) {
  if (!Array.isArray(value)) { issues.push(issue("view.expected_array", path, "An array is required.")); return; }
  const seen = new Set();
  value.forEach((link, index) => {
    validateLink(link, [...path, index], issues);
    if (!isRecord(link) || !isNonEmptyString(link.label)) return;
    if (!Array.isArray(labels) || !labels.includes(link.label)) issues.push(issue("view.unknown_tag", [...path, index, "label"], "A link must name a label in the list it belongs to."));
    if (seen.has(link.label)) issues.push(issue("view.duplicate_tag_link", [...path, index, "label"], "A label can have one link."));
    seen.add(link.label);
  });
}

function validatePeriod(value, path, issues) {
  if (!isRecord(value)) {
    issues.push(issue("view.expected_object", path, "A period object is required."));
    return;
  }
  validateRequiredString(value.start, [...path, "start"], issues);
  if (typeof value.ongoing !== "boolean") {
    issues.push(issue("view.expected_boolean", [...path, "ongoing"], "A boolean is required."));
  }
  validateOptionalString(value, "end", path, issues);
  if (value.ongoing === true && value.end !== undefined) {
    issues.push(issue("view.inconsistent_period", [...path, "end"], "An ongoing period cannot have an end."));
  }
  if (value.ongoing === false && value.end === undefined) {
    issues.push(issue("view.inconsistent_period", [...path, "end"], "A completed period requires an end."));
  }
  pushUnknownFields(value, new Set(["start", "end", "ongoing"]), path, issues);
}

/** A CV period may add its exact text, or consist of that text alone. */
function validateCVPeriod(value, path, issues) {
  if (!isRecord(value) || value.display === undefined) { validatePeriod(value, path, issues); return; }
  validateRequiredString(value.display, [...path, "display"], issues);
  const { display, ...structured } = value;
  if (Object.keys(structured).length > 0) validatePeriod(structured, path, issues);
}

function validateUniqueId(value, path, seen, issues) {
  if (!isNonEmptyString(value)) {
    validateRequiredString(value, path, issues);
    return;
  }
  if (seen.has(value)) {
    issues.push(issue("view.duplicate_id", path, "Stable ids must be unique."));
    return;
  }
  seen.add(value);
}

function validationResult(input, kind, validate) {
  const issues = [];
  if (!isRecord(input)) return { ok: false, issues: [issue("view.expected_object", [], `A ${kind} model object is required.`)] };
  validate(input, issues);
  return issues.length === 0 ? { ok: true, value: input } : { ok: false, issues };
}
function validateText(value, path, issues) {
  if (!isRecord(value) || !["text", "rich-text-slot"].includes(value.kind)) { issues.push(issue("view.invalid_text", path, "A text value is required.")); return; }
  if (value.kind === "text") validateRequiredString(value.value, [...path, "value"], issues);
  else validateRequiredString(value.slotId, [...path, "slotId"], issues);
  pushUnknownFields(value, value.kind === "text" ? new Set(["kind", "value"]) : new Set(["kind", "slotId"]), path, issues);
}
function validateLinks(value, path, issues) { if (!Array.isArray(value)) issues.push(issue("view.expected_array", path, "An array is required.")); else value.forEach((link, i) => validateLink(link, [...path, i], issues)); }
/** Validates a list of records with unique ids and returns those ids. */
function validateIdArray(value, path, kindLabel, issues, validateItem, ids = new Set()) {
  if (!Array.isArray(value)) { issues.push(issue("view.expected_array", path, "An array is required.")); return ids; }
  value.forEach((item, index) => {
    const itemPath = [...path, index];
    if (!isRecord(item)) { issues.push(issue("view.expected_object", itemPath, `A ${kindLabel} is required.`)); return; }
    validateUniqueId(item.id, [...itemPath, "id"], ids, issues);
    validateItem(item, itemPath, issues);
  });
  return ids;
}

function validateTexts(value, path, issues) {
  if (!Array.isArray(value)) { issues.push(issue("view.expected_array", path, "An array is required.")); return; }
  value.forEach((item, index) => validateText(item, [...path, index], issues));
}

// --- Records shared by the page models and the composed page ---------------

const statistic = (value, path, issues) => {
  validateRequiredString(value.label, [...path, "label"], issues);
  validateRequiredString(value.value, [...path, "value"], issues);
  pushUnknownFields(value, new Set(["id", "label", "value"]), path, issues);
};

const homeCategory = (value, path, issues) => {
  validateRequiredString(value.label, [...path, "label"], issues);
  if (value.count !== undefined && !Number.isFinite(value.count)) issues.push(issue("view.non_finite_number", [...path, "count"], "A count must be finite."));
  validateOptionalString(value, "iconKey", path, issues);
  validateOptionalString(value, "description", path, issues);
  if (value.link !== undefined) validateLink(value.link, [...path, "link"], issues);
  pushUnknownFields(value, new Set(["id", "label", "count", "iconKey", "description", "link"]), path, issues);
};

const homeTechnology = (value, path, issues) => {
  validateRequiredString(value.label, [...path, "label"], issues);
  validateOptionalString(value, "iconKey", path, issues);
  validateOptionalString(value, "categoryLabel", path, issues);
  if (value.subTechnologies !== undefined) validateStringArray(value.subTechnologies, [...path, "subTechnologies"], issues);
  if (value.link !== undefined) validateLink(value.link, [...path, "link"], issues);
  pushUnknownFields(value, new Set(["id", "label", "iconKey", "link", "categoryLabel", "subTechnologies"]), path, issues);
};

/** `categoryIds` and `subcategoryIds` are the declared ids, or undefined where the page has no such list. */
const projectCard = ({ categoryIds, subcategoryIds }) => (value, path, issues) => {
  validateRequiredString(value.title, [...path, "title"], issues);
  validateRequiredString(value.summary, [...path, "summary"], issues);
  const declared = (field, ids, code, message) => {
    if (!validateStringArray(value[field], [...path, field], issues) || ids === undefined) return;
    value[field].forEach((id, index) => { if (isNonEmptyString(id) && !ids.has(id)) issues.push(issue(code, [...path, field, index], message)); });
  };
  declared("categoryIds", categoryIds, "view.unknown_category", "Project category must be declared.");
  if (value.subcategoryIds !== undefined) declared("subcategoryIds", subcategoryIds, "view.unknown_subcategory", "Project subcategory must be declared.");
  validateStringArray(value.tags, [...path, "tags"], issues);
  if (value.tagLinks !== undefined) validateLabelLinks(value.tagLinks, value.tags, [...path, "tagLinks"], issues);
  validateStringArray(value.technologies, [...path, "technologies"], issues);
  validateLinks(value.links, [...path, "links"], issues);
  if (value.period !== undefined) validatePeriod(value.period, [...path, "period"], issues);
  if (value.updatedAt !== undefined && parseInstant(value.updatedAt) === undefined) issues.push(issue("view.invalid_instant", [...path, "updatedAt"], "An ISO date or an ISO instant with offset is required."));
  pushUnknownFields(value, new Set(["id", "title", "summary", "categoryIds", "subcategoryIds", "tags", "tagLinks", "technologies", "period", "updatedAt", "links"]), path, issues);
};

function validateTechnologies(value, path, issues) {
  validateStringArray(value.technologies, [...path, "technologies"], issues);
  if (value.technologyLinks !== undefined) validateLabelLinks(value.technologyLinks, value.technologies, [...path, "technologyLinks"], issues);
}

const role = (value, path, issues) => {
  validateRequiredString(value.title, [...path, "title"], issues);
  validateRequiredString(value.organization, [...path, "organization"], issues);
  validateCVPeriod(value.period, [...path, "period"], issues);
  validateOptionalString(value, "location", path, issues);
  if (value.website !== undefined) validateLink(value.website, [...path, "website"], issues);
  if (value.summary !== undefined) validateText(value.summary, [...path, "summary"], issues);
  validateTexts(value.achievements, [...path, "achievements"], issues);
  validateTechnologies(value, path, issues);
  pushUnknownFields(value, new Set(["id", "title", "organization", "period", "location", "website", "summary", "achievements", "technologies", "technologyLinks"]), path, issues);
};

const cvProject = (value, path, issues) => {
  validateRequiredString(value.name, [...path, "name"], issues);
  validateOptionalString(value, "year", path, issues);
  if (value.summary !== undefined) validateText(value.summary, [...path, "summary"], issues);
  validateTechnologies(value, path, issues);
  if (value.link !== undefined) validateLink(value.link, [...path, "link"], issues);
  pushUnknownFields(value, new Set(["id", "name", "year", "summary", "technologies", "technologyLinks", "link"]), path, issues);
};

const education = (value, path, issues) => {
  validateRequiredString(value.institution, [...path, "institution"], issues);
  validateRequiredString(value.qualification, [...path, "qualification"], issues);
  validateOptionalString(value, "period", path, issues);
  validateOptionalString(value, "details", path, issues);
  pushUnknownFields(value, new Set(["id", "institution", "qualification", "period", "details"]), path, issues);
};

const badge = (value, path, issues) => {
  validateRequiredString(value.label, [...path, "label"], issues);
  if (!isSafeImageUrl(value.imageUrl)) issues.push(issue("view.invalid_image", [...path, "imageUrl"], "An image must be an http, https or root-relative URL."));
  pushUnknownFields(value, new Set(["id", "label", "imageUrl"]), path, issues);
};

const contribution = (value, path, issues) => {
  validateRequiredString(value.title, [...path, "title"], issues);
  if (value.link !== undefined) validateLink(value.link, [...path, "link"], issues);
  validateText(value.description, [...path, "description"], issues);
  validateOptionalString(value, "impact", path, issues);
  validateTechnologies(value, path, issues);
  pushUnknownFields(value, new Set(["id", "title", "link", "description", "impact", "technologies", "technologyLinks"]), path, issues);
};

const careerPeriod = (value, path, issues) => {
  validateCVPeriod(value.period, [...path, "period"], issues);
  validateOptionalString(value, "label", path, issues);
  validateRequiredString(value.focus, [...path, "focus"], issues);
  validateStringArray(value.projects, [...path, "projects"], issues);
  pushUnknownFields(value, new Set(["id", "period", "label", "focus", "projects"]), path, issues);
};

const labelled = (value, path, issues) => {
  validateRequiredString(value.label, [...path, "label"], issues);
  pushUnknownFields(value, new Set(["id", "label"]), path, issues);
};

function validateTitleField(value, path, issues) {
  if (value.titleField !== undefined && !["institution", "qualification"].includes(value.titleField)) issues.push(issue("view.unknown_choice", [...path, "titleField"], "An education title is the institution or the qualification."));
}

function validateVersion(value, path, issues) {
  if (value.version !== 1) issues.push(issue("view.unsupported_version", [...path, "version"], "Version 1 is required."));
}

// --- Models ----------------------------------------------------------------

export function validatePortfolioViewModelV1(input) {
  return validationResult(input, "Portfolio", (value, issues) => {
    validateVersion(value, [], issues);
    if (!isRecord(value.header)) {
      issues.push(issue("view.expected_object", ["header"], "A header object is required."));
    } else {
      validateRequiredString(value.header.title, ["header", "title"], issues);
      validateOptionalString(value.header, "summary", ["header"], issues);
      pushUnknownFields(value.header, new Set(["title", "summary"]), ["header"], issues);
    }
    validateIdArray(value.statistics, ["statistics"], "statistic object", issues, statistic);
    const categoryIds = validateIdArray(value.categories, ["categories"], "category object", issues, homeCategory);
    validateIdArray(value.technologies, ["technologies"], "technology object", issues, homeTechnology);
    validateIdArray(value.recentProjects, ["recentProjects"], "project object", issues, projectCard({ categoryIds }));
    pushUnknownFields(value, new Set(["version", "header", "statistics", "categories", "technologies", "recentProjects"]), [], issues);
  });
}

const cvSections = {
  summary: { fields: ["body"], validate: (section, path, issues) => validateText(section.body, [...path, "body"], issues) },
  roles: { fields: ["roles"], validate: (section, path, issues) => validateIdArray(section.roles, [...path, "roles"], "role", issues, role) },
  projects: { fields: ["projects"], validate: (section, path, issues) => validateIdArray(section.projects, [...path, "projects"], "project", issues, cvProject) },
  education: { fields: ["items", "titleField"], validate: (section, path, issues) => { validateIdArray(section.items, [...path, "items"], "education item", issues, education); validateTitleField(section, path, issues); } },
  achievements: { fields: ["items"], validate: (section, path, issues) => validateTexts(section.items, [...path, "items"], issues) },
  "tech-overview": { fields: ["badges", "chips"], validate: (section, path, issues) => { validateIdArray(section.badges, [...path, "badges"], "badge", issues, badge); validateStringArray(section.chips, [...path, "chips"], issues); } },
  contributions: { fields: ["items"], validate: (section, path, issues) => validateIdArray(section.items, [...path, "items"], "contribution", issues, contribution) },
  "career-timeline": { fields: ["periods"], validate: (section, path, issues) => validateIdArray(section.periods, [...path, "periods"], "career period", issues, careerPeriod) },
  quote: { fields: ["body"], heading: false, validate: (section, path, issues) => validateText(section.body, [...path, "body"], issues) },
};

export function validateCVViewModelV1(input) {
  return validationResult(input, "CV", (value, issues) => {
    validateVersion(value, [], issues);
    if (!isRecord(value.header)) {
      issues.push(issue("view.expected_object", ["header"], "A header is required."));
    } else {
      validateRequiredString(value.header.name, ["header", "name"], issues);
      validateOptionalString(value.header, "headline", ["header"], issues);
      if (value.header.focus !== undefined) validateStringArray(value.header.focus, ["header", "focus"], issues);
      validateLinks(value.header.contact, ["header", "contact"], issues);
      pushUnknownFields(value.header, new Set(["name", "headline", "focus", "contact"]), ["header"], issues);
    }
    if (value.navigation !== undefined) {
      if (!isRecord(value.navigation)) {
        issues.push(issue("view.expected_object", ["navigation"], "A navigation object is required."));
      } else {
        const { backToTop } = value.navigation;
        validateRequiredString(value.navigation.label, ["navigation", "label"], issues);
        if (backToTop !== undefined && !isRecord(backToTop)) issues.push(issue("view.expected_object", ["navigation", "backToTop"], "A link back to the top is required."));
        else if (backToTop !== undefined) { for (const field of ["label", "targetId"]) validateRequiredString(backToTop[field], ["navigation", "backToTop", field], issues); pushUnknownFields(backToTop, new Set(["label", "targetId"]), ["navigation", "backToTop"], issues); }
        pushUnknownFields(value.navigation, new Set(["label", "backToTop"]), ["navigation"], issues);
      }
    }
    if (!Array.isArray(value.sections)) {
      issues.push(issue("view.expected_array", ["sections"], "An array is required."));
    } else {
      const ids = new Set();
      value.sections.forEach((section, index) => {
        const path = ["sections", index];
        if (!isRecord(section)) { issues.push(issue("view.expected_object", path, "A section is required.")); return; }
        validateUniqueId(section.id, [...path, "id"], ids, issues);
        const kind = Object.hasOwn(cvSections, section.kind) ? cvSections[section.kind] : undefined;
        if (kind?.heading !== false) validateRequiredString(section.heading, [...path, "heading"], issues);
        if (kind?.heading !== false) validateOptionalString(section, "navigationLabel", path, issues);
        if (!kind) { issues.push(issue("view.invalid_section", [...path, "kind"], "A supported section is required.")); return; }
        kind.validate(section, path, issues);
        pushUnknownFields(section, new Set(["kind", "id", ...(kind.heading === false ? [] : ["heading", "navigationLabel"]), ...kind.fields]), path, issues);
      });
    }
    pushUnknownFields(value, new Set(["version", "header", "navigation", "sections"]), [], issues);
  });
}

export function validateProjectsViewModelV1(input) {
  return validationResult(input, "projects", (value, issues) => {
    validateVersion(value, [], issues);
    validateRequiredString(value.heading, ["heading"], issues);
    const categoryIds = validateIdArray(value.categories, ["categories"], "category object", issues, labelled);
    const subcategoryIds = value.subcategories === undefined ? new Set() : validateIdArray(value.subcategories, ["subcategories"], "subcategory object", issues, (item, path) => {
      validateRequiredString(item.label, [...path, "label"], issues);
      if (validateRequiredString(item.categoryId, [...path, "categoryId"], issues) && !categoryIds.has(item.categoryId)) issues.push(issue("view.unknown_category", [...path, "categoryId"], "A subcategory's category must be declared."));
      pushUnknownFields(item, new Set(["id", "label", "categoryId"]), path, issues);
    });
    if (value.tagChoices !== undefined) validateIdArray(value.tagChoices, ["tagChoices"], "tag choice object", issues, labelled);
    if (value.dateChoices !== undefined) {
      validateIdArray(value.dateChoices, ["dateChoices"], "date choice object", issues, (item, path) => {
        if (isNonEmptyString(item.id) && !projectDateRanges.includes(item.id)) issues.push(issue("view.unknown_date_choice", [...path, "id"], "A supported date range is required."));
        labelled(item, path, issues);
      });
    }
    validateIdArray(value.sortChoices, ["sortChoices"], "sort choice object", issues, (item, path) => {
      validateRequiredString(item.label, [...path, "label"], issues);
      if (isNonEmptyString(item.id) && !projectSortIds.has(item.id)) issues.push(issue("view.unknown_sort_choice", [...path, "id"], "A supported sort choice id is required."));
      pushUnknownFields(item, new Set(["id", "label"]), path, issues);
    });
    validateIdArray(value.projects, ["projects"], "project object", issues, projectCard({ categoryIds, subcategoryIds }));
    validateOptionalString(value, "emptyLabel", [], issues);
    pushUnknownFields(value, new Set(["version", "heading", "projects", "categories", "subcategories", "tagChoices", "dateChoices", "sortChoices", "emptyLabel"]), [], issues);
  });
}

// --- Composed page ---------------------------------------------------------

/** Each section kind with the content it shows and whether it lists items. */
export const composedKinds = {
  hero: { content: "hero", heading: false },
  quote: { content: "quote", heading: false },
  summary: { content: "summary" },
  roles: { content: "roles", items: true },
  projects: { content: "projects", items: true },
  contributions: { content: "contributions", items: true },
  "career-timeline": { content: "careerPeriods", items: true },
  achievements: { content: "achievements", items: true },
  "tech-overview": { content: "techOverview", items: true },
  statistics: { content: "statistics", items: true },
  categories: { content: "categories", items: true },
  technologies: { content: "technologies", items: true },
  education: { content: "education", items: true },
};

function validatePageContent(content, path, issues) {
  const list = (field, label, validate) => content[field] === undefined ? undefined : validateIdArray(content[field], [...path, field], label, issues, validate);
  if (content.hero !== undefined) {
    if (!isRecord(content.hero)) issues.push(issue("view.expected_object", [...path, "hero"], "A hero object is required."));
    else { validateRequiredString(content.hero.title, [...path, "hero", "title"], issues); validateOptionalString(content.hero, "summary", [...path, "hero"], issues); pushUnknownFields(content.hero, new Set(["title", "summary"]), [...path, "hero"], issues); }
  }
  for (const field of ["summary", "quote"]) if (content[field] !== undefined) validateText(content[field], [...path, field], issues);
  list("roles", "role", role);
  list("education", "education item", education);
  const categoryIds = list("categories", "category object", homeCategory);
  list("projects", "project object", projectCard({ categoryIds }));
  list("contributions", "contribution", contribution);
  list("careerPeriods", "career period", careerPeriod);
  list("achievements", "achievement", (item, itemPath) => { validateText(item.body, [...itemPath, "body"], issues); pushUnknownFields(item, new Set(["id", "body"]), itemPath, issues); });
  if (content.techOverview !== undefined) {
    const at = [...path, "techOverview"];
    if (!isRecord(content.techOverview)) {
      issues.push(issue("view.expected_object", at, "A technology overview object is required."));
    } else {
      const ids = validateIdArray(content.techOverview.badges, [...at, "badges"], "badge", issues, badge);
      validateIdArray(content.techOverview.chips, [...at, "chips"], "chip", issues, labelled, ids);
      pushUnknownFields(content.techOverview, new Set(["badges", "chips"]), at, issues);
    }
  }
  list("statistics", "statistic object", statistic);
  list("technologies", "technology object", homeTechnology);
  pushUnknownFields(content, new Set(Object.values(composedKinds).map((kind) => kind.content)), path, issues);
}

/** The ids a section kind can select from its content. Malformed content has its own issues. */
export function composedItems(kind, content) {
  const source = content[composedKinds[kind].content];
  const items = kind === "tech-overview" ? [...(Array.isArray(source?.badges) ? source.badges : []), ...(Array.isArray(source?.chips) ? source.chips : [])] : Array.isArray(source) ? source : [];
  return items.filter(isRecord);
}

function validateLayout(layout, content, path, issues) {
  validateVersion(layout, path, issues);
  pushUnknownFields(layout, new Set(["version", "sections"]), path, issues);
  const at = [...path, "sections"];
  if (!Array.isArray(layout.sections)) { issues.push(issue("view.expected_array", at, "An array is required.")); return; }
  if (layout.sections.length === 0) issues.push(issue("view.empty_selection", at, "A layout needs at least one section."));
  const ids = new Set();
  let heroes = 0;
  layout.sections.forEach((section, index) => {
    const here = [...at, index];
    if (!isRecord(section)) { issues.push(issue("view.expected_object", here, "A section is required.")); return; }
    validateUniqueId(section.id, [...here, "id"], ids, issues);
    if (isNonEmptyString(section.id) && !/^[a-z0-9-]+$/.test(section.id)) issues.push(issue("view.invalid_section_id", [...here, "id"], "A section id uses lowercase letters, digits and hyphens."));
    if (!Object.hasOwn(composedKinds, section.kind)) { issues.push(issue("view.unknown_section", [...here, "kind"], "A known section kind is required.")); return; }
    const kind = composedKinds[section.kind];
    if (section.kind === "hero") {
      heroes += 1;
      if (heroes > 1) issues.push(issue("view.duplicate_hero", [...here, "kind"], "A layout can have one hero."));
      else if (index > 0) issues.push(issue("view.misplaced_hero", [...here, "kind"], "A hero must be the first section."));
    }
    if (content !== undefined && content[kind.content] === undefined) issues.push(issue("view.missing_content", [...here, "kind"], "The content for this section is not supplied."));
    if (kind.heading !== false) validateOptionalString(section, "heading", here, issues);
    if (section.kind === "education") validateTitleField(section, here, issues);
    if (kind.items && section.itemIds !== undefined && validateStringArray(section.itemIds, [...here, "itemIds"], issues)) {
      if (section.itemIds.length === 0) issues.push(issue("view.empty_selection", [...here, "itemIds"], "An item list needs at least one item."));
      const known = content === undefined || content[kind.content] === undefined ? undefined : new Set(composedItems(section.kind, content).map((item) => item.id));
      const seen = new Set();
      section.itemIds.forEach((id, item) => {
        if (!isNonEmptyString(id)) return;
        if (known && !known.has(id)) issues.push(issue("view.unknown_item", [...here, "itemIds", item], "The item is not in the section's content."));
        if (seen.has(id)) issues.push(issue("view.duplicate_item", [...here, "itemIds", item], "A section can list an item once."));
        seen.add(id);
      });
    }
    pushUnknownFields(section, new Set(["kind", "id", ...(kind.heading === false ? [] : ["heading"]), ...(kind.items ? ["itemIds"] : []), ...(section.kind === "education" ? ["titleField"] : [])]), here, issues);
  });
}

export function validateComposedPageViewModelV1(input) {
  return validationResult(input, "composed page", (value, issues) => {
    validateVersion(value, [], issues);
    const content = isRecord(value.content) ? value.content : undefined;
    if (content === undefined) issues.push(issue("view.expected_object", ["content"], "A content object is required."));
    else validatePageContent(content, ["content"], issues);
    if (!isRecord(value.layout)) issues.push(issue("view.expected_object", ["layout"], "A layout object is required."));
    else validateLayout(value.layout, content, ["layout"], issues);
    pushUnknownFields(value, new Set(["version", "content", "layout"]), [], issues);
  });
}

export function validateSiteChromeViewModelV1(input) {
  return validationResult(input, "site chrome", (value, issues) => {
    if (value.version !== 1) issues.push(issue("view.unsupported_version", ["version"], "Version 1 is required."));
    if (!isRecord(value.identity)) issues.push(issue("view.expected_object", ["identity"], "An identity is required.")); else { validateRequiredString(value.identity.name, ["identity", "name"], issues); if (value.identity.subtitle !== undefined) validateRequiredString(value.identity.subtitle, ["identity", "subtitle"], issues); if (value.identity.iconKey !== undefined) validateRequiredString(value.identity.iconKey, ["identity", "iconKey"], issues); pushUnknownFields(value.identity, new Set(["name", "subtitle", "iconKey"]), ["identity"], issues); }
    for (const field of ["primaryNavigation", "secondaryNavigation"]) { const seen = new Set(); if (!Array.isArray(value[field])) issues.push(issue("view.expected_array", [field], "An array is required.")); else value[field].forEach((item, i) => { const path = [field, i]; if (!isRecord(item)) return issues.push(issue("view.expected_object", path, "A navigation item is required.")); validateUniqueId(item.id, [...path, "id"], seen, issues); if (item.kind === "link") validateLink(item.link, [...path, "link"], issues); else if (item.kind === "text") validateRequiredString(item.label, [...path, "label"], issues); else if (item.kind === "group") { validateRequiredString(item.label, [...path, "label"], issues); validateLinks(item.items, [...path, "items"], issues); } else issues.push(issue("view.invalid_navigation", [...path, "kind"], "A supported navigation kind is required.")); }); }
    if (value.footer !== undefined) { if (!isRecord(value.footer)) issues.push(issue("view.expected_object", ["footer"], "A footer is required.")); else { validateRequiredString(value.footer.text, ["footer", "text"], issues); validateLinks(value.footer.links, ["footer", "links"], issues); pushUnknownFields(value.footer, new Set(["text", "links"]), ["footer"], issues); } }
    pushUnknownFields(value, new Set(["version", "identity", "primaryNavigation", "secondaryNavigation", "footer"]), [], issues);
  });
}

export function validateVersionDisplayViewModelV1(input) { return validationResult(input, "version display", (value, issues) => { if (value.version !== 1) issues.push(issue("view.unsupported_version", ["version"], "Version 1 is required.")); validateRequiredString(value.text, ["text"], issues); if (value.prefix !== undefined) validateRequiredString(value.prefix, ["prefix"], issues); if (value.link !== undefined) validateLink(value.link, ["link"], issues); pushUnknownFields(value, new Set(["version", "text", "prefix", "link"]), [], issues); }); }


export function validateTextSizeViewModelV1(input) {
  return validationResult(input, "text size", (value, issues) => {
    if (value.version !== 1) issues.push(issue("view.unsupported_version", ["version"], "Version 1 is required."));
    validateRequiredString(value.label, ["label"], issues);
    const choiceIds = new Set();
    if (!Array.isArray(value.choices)) {
      issues.push(issue("view.expected_array", ["choices"], "An array is required."));
    } else {
      value.choices.forEach((choice, index) => {
        const path = ["choices", index];
        if (!isRecord(choice)) { issues.push(issue("view.expected_object", path, "A choice object is required.")); return; }
        validateUniqueId(choice.id, [...path, "id"], choiceIds, issues);
        validateRequiredString(choice.label, [...path, "label"], issues);
        validateRequiredString(choice.scaleToken, [...path, "scaleToken"], issues);
        pushUnknownFields(choice, new Set(["id", "label", "scaleToken"]), path, issues);
      });
    }
    if (validateRequiredString(value.defaultChoiceId, ["defaultChoiceId"], issues) && Array.isArray(value.choices) && !choiceIds.has(value.defaultChoiceId)) {
      issues.push(issue("view.unknown_choice", ["defaultChoiceId"], "The default choice must be declared."));
    }
    pushUnknownFields(value, new Set(["version", "label", "choices", "defaultChoiceId"]), [], issues);
  });
}

export function validateReaderModeViewModelV1(input) {
  return validationResult(input, "reader mode", (value, issues) => {
    if (value.version !== 1) issues.push(issue("view.unsupported_version", ["version"], "Version 1 is required."));
    validateRequiredString(value.label, ["label"], issues);
    validateRequiredString(value.enabledLabel, ["enabledLabel"], issues);
    validateRequiredString(value.disabledLabel, ["disabledLabel"], issues);
    if (typeof value.defaultEnabled !== "boolean") issues.push(issue("view.expected_boolean", ["defaultEnabled"], "A boolean is required."));
    pushUnknownFields(value, new Set(["version", "label", "enabledLabel", "disabledLabel", "defaultEnabled"]), [], issues);
  });
}

function isStringArray(value) {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function checkedProjectsQuery(query) {
  const issues = [];
  if (!isRecord(query)) {
    issues.push(issue("view.expected_object", [], "A Projects query object is required."));
  } else {
    if (typeof query.search !== "string") issues.push(issue("view.expected_string", ["search"], "A string is required."));
    if (!isStringArray(query.categoryIds)) issues.push(issue("view.expected_array", ["categoryIds"], "An array of strings is required."));
    if (!isStringArray(query.tags)) issues.push(issue("view.expected_array", ["tags"], "An array of strings is required."));
    if (query.subcategoryIds !== undefined && !isStringArray(query.subcategoryIds)) issues.push(issue("view.expected_array", ["subcategoryIds"], "An array of strings is required."));
    if (typeof query.sortChoiceId !== "string") issues.push(issue("view.expected_string", ["sortChoiceId"], "A string is required."));
  }
  if (issues.length > 0) throw new ValidationError("view.validation_failed", "projects query is invalid.", { modelKind: "projects", issues });
}

export function checked(model, kind, validator) {
  const result = validator(model);
  if (!result.ok) throw new ValidationError("view.validation_failed", `${kind} view model is invalid.`, { modelKind: kind, issues: result.issues });
}
