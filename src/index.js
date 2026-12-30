export { ValidationError } from "./errors.js";
export { selectLinkDestination } from "./links.js";
export { applyProjectsAction, describeProjectAge, filterProjects, genericProjectsPolicyV1, parseProjectsLocation, selectProjects, writeProjectsLocation } from "./engine.js";
export {
  validateComposedPageViewModelV1,
  validateCVViewModelV1,
  validatePortfolioViewModelV1,
  validateProjectsViewModelV1,
  validateReaderModeViewModelV1,
  validateSiteChromeViewModelV1,
  validateTextSizeViewModelV1,
  validateVersionDisplayViewModelV1,
} from "./validation.js";
export { ReaderModeControl, TextSizeControl } from "./controls.js";
export { ComposedPage, CV, Portfolio, Projects, SiteChrome, VersionDisplay } from "./pages.js";
export {
  ResolutionError,
  composedPageViewModelV1Contract,
  cvViewModelV1Contract,
  defineSource,
  portfolioViewModelV1Contract,
  projectsViewModelV1Contract,
  readerModeViewModelV1Contract,
  resolveSource,
  resolveSources,
  siteChromeViewModelV1Contract,
  textSizeViewModelV1Contract,
  validateBrowserBootstrapV1,
  versionDisplayViewModelV1Contract,
} from "./resolution.js";

const compareOrdinal = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export function flattenPortfolioTechnologies(model) {
  return model.recentProjects.flatMap((project) => [...project.technologies]);
}

export function summarizeProjects(projects) {
  const counts = new Map();
  for (const project of projects) {
    for (const technology of project.technologies) {
      counts.set(technology, (counts.get(technology) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || compareOrdinal(a[0], b[0]))
    .map(([id, value]) => ({ id, label: id, value }));
}
