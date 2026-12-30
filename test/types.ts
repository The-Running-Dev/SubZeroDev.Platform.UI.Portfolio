import type {
  LinkCapabilityV1,
  PortfolioProps,
  PortfolioViewModelV1,
  SourceProviderCapability,
  ValidationResult,
} from "subzerodev-platform-ui-portfolio";
import type { DataJsonSourceOptions } from "subzerodev-platform-ui-portfolio/data-json";
import type { JsonLoader } from "subzerodev-data-json";

declare const link: LinkCapabilityV1;
declare const model: PortfolioViewModelV1;
declare const props: PortfolioProps;
declare const result: ValidationResult<PortfolioViewModelV1>;

const href: string | undefined = link.href;
const title: string = model.header.title;
const portfolioModel: PortfolioViewModelV1 = props.model;

if (result.ok === true) {
  const validated: PortfolioViewModelV1 = result.value;
  void validated;
} else {
  const code: string = result.issues[0]?.code ?? "";
  void code;
}

declare const loader: JsonLoader;
declare const dataJsonOptions: DataJsonSourceOptions;
const boundLoader: JsonLoader = dataJsonOptions.loader;
void loader;
void boundLoader;
const capability: SourceProviderCapability = { kind: "data-json", publicDescriptor: [], resolve: async () => ({ value: null, metadata: [] }) };
void capability;

void href;
void title;
void portfolioModel;

// Composable UI: a host written in TypeScript needs no cast for any of these.
import { ComposedPage, composedPageViewModelV1Contract, defineSource, genericProjectsPolicyV1, Projects, selectProjects, validateComposedPageViewModelV1 } from "subzerodev-platform-ui-portfolio";
import type { ComposedPageViewModelV1, CVRoleV1, CVSectionV1, LinkRenderer, ProjectsActionV1, ProjectsViewModelV1 } from "subzerodev-platform-ui-portfolio";
import { EducationEntry, FilterBar, ProjectCard, RoleEntry, RoleTimeline, TextSizeControl, ThemeToggle } from "subzerodev-platform-ui-portfolio/blocks";
import { createProjectsLocationController } from "subzerodev-platform-ui-portfolio/browser";

declare const renderLink: LinkRenderer;
declare const projects: ProjectsViewModelV1;
declare const payload: unknown;
const role: CVRoleV1 = { id: "a", title: "A", organization: "B", period: { display: "2013–2014" }, achievements: [], technologies: ["C"], technologyLinks: [{ label: "C", href: "/work" }] };
const quote: CVSectionV1 = { kind: "quote", id: "quote", body: { kind: "text", value: "Q" } };
// @ts-expect-error a quote section has no heading
const headedQuote: CVSectionV1 = { kind: "quote", id: "quote", heading: "Q", body: { kind: "text", value: "Q" } };
const page: ComposedPageViewModelV1 = { version: 1, content: { roles: [role] }, layout: { version: 1, sections: [{ kind: "roles", id: "work", itemIds: ["a"] }] } };
const checkedPage = validateComposedPageViewModelV1(payload);
if (checkedPage.ok) ComposedPage({ model: checkedPage.value, sectionIdPrefix: "client-" });
const controller = createProjectsLocationController({ model: projects, policy: genericProjectsPolicyV1, port: { read: () => "/work", write: ({ url: next, method }) => { void next; void method; }, subscribe: () => () => {} } });
const action: ProjectsActionV1 = { kind: "select-tag", id: "ui", from: "card" };
controller.dispatch(action);
// @ts-expect-error a tag action says where it came from
controller.dispatch({ kind: "select-tag", id: "ui" });
Projects({ model: projects, query: controller.get(), policy: genericProjectsPolicyV1, onAction: controller.dispatch, renderLink });
FilterBar({ results: selectProjects(projects, controller.get(), genericProjectsPolicyV1), onAction: controller.dispatch, controls: ["tag"] });
RoleTimeline({ roles: [role], heading: "Work", renderLink });
RoleEntry({ role });
// @ts-expect-error an entry has no heading of its own
RoleEntry({ role, heading: "Work" });
EducationEntry({ item: { id: "e", institution: "I", qualification: "Q" }, titleField: "qualification" });
ProjectCard({ project: projects.projects[0]!, headingLevel: 2 });
defineSource({ id: "page", timing: "browser", provider: capability, validateRaw: (value) => ({ ok: true, value }), project: () => page, viewModel: composedPageViewModelV1Contract });
ThemeToggle({ value: "dark", labels: { light: "Light", dark: "Dark" }, onChange: (next: "light" | "dark") => { void next; } });
// @ts-expect-error a theme is light or dark
ThemeToggle({ value: "sepia", labels: { light: "Light", dark: "Dark" }, onChange: () => {} });
TextSizeControl({ model: { version: 1, label: "Size", choices: [], defaultChoiceId: "a" }, value: "a", onChange: () => {}, presentation: "cycle" });
// @ts-expect-error there are two presentations
TextSizeControl({ model: { version: 1, label: "Size", choices: [], defaultChoiceId: "a" }, value: "a", onChange: () => {}, presentation: "menu" });
void quote; void headedQuote;
