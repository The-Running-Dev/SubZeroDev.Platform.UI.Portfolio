// The Portfolio adapter links a name to Projects only when a project carries that exact tag. Each link is
// followed through the adapter's own address rules and compared with the projects it has to list.
import assert from "node:assert/strict";
import test from "node:test";
import { createProjectsLocationController } from "../src/browser.js";
import { selectProjects } from "../src/index.js";
import { cvModel, homeModel, portfolioPolicy, projectsModel } from "../fixtures/portfolio/src/adapter.mjs";
import { baseline, recordPath, snapshotPath } from "../fixtures/harness/baseline.mjs";
import { clock, fakeBrowser, recorded } from "./composable.mjs";

const project = (title, tags, modified = "2025-08-01") => ({ title, summary: title, lastModified: modified, ...(tags ? { tags } : {}) });
const synthetic = (extra = []) => [
  { category: "Backend", subCategories: [
    { name: "Data", projects: [project("Postgres only", ["PostgreSQL"]), project("Server", ["SQL Server", "C#", ".NET"]), project("Lite", ["SQLite"]), project("Untagged"), ...extra] },
    { name: "Services", projects: [project("Pipeline", ["DevOps", "Azure DevOps", "CI/CD"]), project("Actions", ["GitHub  Actions", "State Versioning"]), project("Upper node", ["Node.JS"]), project("Lower node", ["Node.js"]), project("Twice", ["node.js", "NODE.JS"])] },
  ] },
];

const cv = (tech) => ({
  header: { title: "Name", email: "name@example.test", phone: "1", links: [] }, about: { title: "About", body: "About" },
  timelineTitle: "Roles", badges: [], chips: [], roles: [], projectsTitle: "Projects", projects: [{ title: "Work", description: "Work", tech }],
  openSourceTitle: "Open", openSource: [], timelineProjectsTitle: "Timeline", timelineProjects: [], educationTitle: "Education", education: [], quote: "Quote",
});
const portfolio = (technologies) => ({ header: { title: "Name", subtitle: "Summary" }, stats: [], projects: [], technologies });
const home = (catalog, items, group = "Tools") => homeModel(portfolio([{ name: group, subCategories: items }]), catalog, clock.now);

/** Each CV technology with the address it links to, or null for plain text. */
function cvLinks(catalog, names) {
  const [entry] = cvModel(cv(names.join(", ")), catalog, clock.now).sections.find((section) => section.kind === "projects").projects;
  return Object.fromEntries(entry.technologies.map((name) => [name, entry.technologyLinks.find((link) => link.label === name)?.href ?? null]));
}

/** What Projects lists for an address, as titles. */
function opened(catalog, href, date = clock) {
  const model = projectsModel(catalog);
  const browser = fakeBrowser(href);
  const controller = createProjectsLocationController({ model, policy: portfolioPolicy, port: browser.port, scheduler: browser.scheduler });
  const titles = selectProjects(model, controller.get(), portfolioPolicy, date).projects.map((item) => item.title);
  controller.dispose();
  return titles;
}
const sorted = (list) => [...list].sort();

test("a tag that only contains the name makes no link", () => {
  assert.deepEqual(cvLinks(synthetic(), ["SQL", "Ops"]), { SQL: null, Ops: null });
  assert.equal(home(synthetic(), [{ name: "SQL" }]).technologies[0].link, undefined);
});

test("SQL, SQL Server, PostgreSQL and SQLite stay apart", () => {
  const catalog = synthetic([project("Plain SQL", ["SQL"])]);
  const links = cvLinks(catalog, ["SQL", "SQL Server", "PostgreSQL", "SQLite"]);
  assert.deepEqual(Object.values(links).map((href) => opened(catalog, href)), [["Plain SQL"], ["Server"], ["Postgres only"], ["Lite"]]);
});

test("names of several words, mixed case, repeated spaces and punctuation open their projects", () => {
  const catalog = synthetic();
  const wanted = { "GitHub Actions": ["Actions"], "github    ACTIONS": ["Actions"], "SQL Server": ["Server"], "State Versioning": ["Actions"], "C#": ["Server"], ".NET": ["Server"], "CI/CD": ["Pipeline"] };
  const links = cvLinks(catalog, Object.keys(wanted));
  assert.deepEqual(Object.fromEntries(Object.entries(links).map(([name, href]) => [name, opened(catalog, href)])), wanted);
  assert.equal(links["C#"], "/projects?filter=tag-c%23");
  assert.equal(links["CI/CD"], "/projects?filter=tag-ci%2Fcd");
});

test("labels that share one key open all their projects, each once", () => {
  const catalog = synthetic();
  const { "Node.js": href } = cvLinks(catalog, ["Node.js"]);
  assert.deepEqual(sorted(opened(catalog, href)), ["Lower node", "Twice", "Upper node"]);
});

test("unknown names, untagged projects and an empty catalogue make no link", () => {
  assert.deepEqual(cvLinks(synthetic(), ["COBOL", "Untagged"]), { COBOL: null, Untagged: null });
  assert.deepEqual(cvLinks([], ["DevOps"]), { DevOps: null });
  assert.deepEqual(cvLinks([{ category: "Backend", subCategories: [{ name: "Data", projects: [project("Untagged")] }] }], ["DevOps"]), { DevOps: null });
});

test("a catalogue that is missing gives no model, so no link", () => {
  for (const missing of [undefined, null]) {
    assert.throws(() => cvModel(cv("DevOps"), missing, clock.now));
    assert.throws(() => home(missing, [{ name: "DevOps" }]));
  }
});

test("recent project tags follow the same rule", () => {
  const catalog = synthetic([project("Newest", ["GitHub Actions", "Ops label"], "2025-08-10")]);
  const [recent] = home(catalog, []).recentProjects;
  assert.deepEqual(recent.tagLinks.map((link) => link.label), ["GitHub Actions", "Ops label"]);
  for (const link of recent.tagLinks) assert.ok(opened(catalog, link.href).includes("Newest"), link.href);
});

test("a configured link and a technology's own list come before its tag", () => {
  const catalog = synthetic();
  const links = home(catalog, [{ name: "Data", link: "/elsewhere" }, { name: "Services" }], "Backend").technologies.map((item) => item.link.href);
  assert.deepEqual(links, ["/elsewhere", "/projects?filter=Backend-Services"]);
  assert.equal(opened(catalog, links[1]).length, 5);
  assert.deepEqual(sorted(opened(catalog, "/projects?filter=category-backend", clock)), sorted(opened(catalog, "/projects?filter=Backend")));
});

test("search still matches parts of words", () => {
  const model = projectsModel(synthetic());
  const browser = fakeBrowser("/projects");
  const controller = createProjectsLocationController({ model, policy: portfolioPolicy, port: browser.port, scheduler: browser.scheduler });
  controller.dispatch({ kind: "search", value: "sql" });
  assert.deepEqual(sorted(selectProjects(model, controller.get(), portfolioPolicy, clock).projects.map((item) => item.title)), ["Lite", "Postgres only", "Server"]);
  controller.dispose();
});

// --- The published catalogue of the current baseline ------------------------

test("every generated tag link of the published catalogue lists exactly the projects with the tag", async () => {
  if (baseline.name !== "current") return;
  const { id, inputs } = await recorded(snapshotPath);
  const [data, catalog, resume] = await Promise.all(["portfolioData", "projects", "cvData"].map((name) => recorded(`baseline/snapshots/${id}/${name}.json`)));
  const now = { now: inputs[0].capturedAt, timeZone: "UTC" };
  const projects = catalog.flatMap((category) => category.subCategories.flatMap((sub) => sub.projects));
  assert.equal(projects.length, 91);
  const key = (tag) => tag.toLowerCase().replace(/\s+/g, "-");
  const model = homeModel(data, catalog, now.now);
  const homeLinks = [...model.categories.map((item) => item.link), ...model.technologies.map((item) => item.link), ...model.recentProjects.flatMap((item) => item.tagLinks)].filter(Boolean);
  const cvLinksOf = cvModel(resume, catalog, now.now).sections.flatMap((section) => (section.roles ?? section.projects ?? section.items ?? []).flatMap((item) => item.technologyLinks ?? []));
  assert.deepEqual([homeLinks.length, new Set(homeLinks.map((link) => link.href)).size], [44, 40]);
  assert.deepEqual([cvLinksOf.length, new Set(cvLinksOf.map((link) => link.href)).size], [142, 56]);
  for (const href of new Set([...homeLinks, ...cvLinksOf].map((link) => link.href))) {
    const listed = opened(catalog, href, now);
    assert.ok(listed.length > 0, href);
    const filter = new URL(href, "https://site.test").searchParams.get("filter");
    if (!filter.startsWith("tag-")) continue;
    const wanted = projects.filter((item) => item.tags?.some((tag) => key(tag) === filter.slice(4))).map((item) => item.title.trim());
    assert.deepEqual(sorted(listed), sorted(wanted), href);
  }
  assert.deepEqual(opened(catalog, "/projects?filter=tag-sql", now), ["SubZeroDev.Licensing", "SubZeroDev.BibleStudy", "SubZeroDev.MemoryKit", "SubZeroDev.Dashboard", "Starter", "NetAssure API", "AliaSQL"]);
  const live = await recorded(recordPath("expected/home-links.json"));
  const counts = { "cross-platform": 1, "acceptance-testing": 1, "business-intelligence": 3, "in-development": 8, "github-actions": 8 };
  for (const [name, count] of Object.entries(counts)) assert.equal(live[`/projects?filter=tag-${name}`].projects.length, count, name);
});
