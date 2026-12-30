import type { ReactElement, ReactNode } from "react";

export type IssuePath = readonly (string | number)[];

export interface ValidationIssue {
  readonly code: string;
  readonly path: IssuePath;
  readonly message: string;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] };

export type Validator<T> = (input: unknown) => ValidationResult<T>;

export interface LinkCapabilityV1 {
  readonly label: string;
  readonly href?: string;
  readonly accessibleLabel?: string;
  readonly target?: "same-context" | "new-context";
}

/** What a host's link renderer receives. It is called only with a safe href. */
export interface LinkRenderProps {
  readonly href: string;
  readonly newContext: boolean;
  readonly className: string;
  readonly accessibleLabel?: string;
  readonly children: ReactNode;
}
export type LinkRenderer = (props: LinkRenderProps) => ReactElement;

export interface ProjectCardViewModelV1 {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly categoryIds: readonly string[];
  readonly tags: readonly string[];
  readonly technologies: readonly string[];
  readonly period?: {
    readonly start: string;
    readonly end?: string;
    readonly ongoing: boolean;
  };
  readonly links: readonly LinkCapabilityV1[];
  readonly subcategoryIds?: readonly string[];
  /** An ISO date, read as midnight UTC, or an ISO instant with an offset. */
  readonly updatedAt?: string;
  readonly tagLinks?: readonly LinkCapabilityV1[];
}

export interface PortfolioViewModelV1 {
  readonly version: 1;
  readonly header: { readonly title: string; readonly summary?: string };
  readonly statistics: readonly {
    readonly id: string;
    readonly label: string;
    readonly value: string;
  }[];
  readonly categories: readonly {
    readonly id: string;
    readonly label: string;
    readonly count?: number;
    readonly iconKey?: string;
    readonly description?: string;
    readonly link?: LinkCapabilityV1;
  }[];
  readonly technologies: readonly {
    readonly id: string;
    readonly label: string;
    readonly iconKey?: string;
    readonly link?: LinkCapabilityV1;
    readonly categoryLabel?: string;
    readonly subTechnologies?: readonly string[];
  }[];
  readonly recentProjects: readonly ProjectCardViewModelV1[];
}

export interface IconRenderer {
  (iconKey: string): ReactNode;
}

export interface PortfolioProps {
  readonly model: PortfolioViewModelV1;
  readonly renderIcon?: IconRenderer;
  readonly renderLink?: LinkRenderer;
}

export type NavigationItemV1 = { readonly kind: "link"; readonly id: string; readonly link: LinkCapabilityV1 } | { readonly kind: "text"; readonly id: string; readonly label: string } | { readonly kind: "group"; readonly id: string; readonly label: string; readonly items: readonly LinkCapabilityV1[] };
export interface SiteChromeViewModelV1 { readonly version: 1; readonly identity: { readonly name: string; readonly subtitle?: string; readonly iconKey?: string }; readonly primaryNavigation: readonly NavigationItemV1[]; readonly secondaryNavigation: readonly NavigationItemV1[]; readonly footer?: { readonly text: string; readonly links: readonly LinkCapabilityV1[] }; }
export type CVTextV1 = { readonly kind: "text"; readonly value: string } | { readonly kind: "rich-text-slot"; readonly slotId: string };
/** `display` is rendered exactly as given. Without it, the start and end are formatted. */
export type CVPeriodV1 =
  | { readonly start: string; readonly end?: string; readonly ongoing: boolean; readonly display?: string }
  | { readonly display: string };
export interface CVRoleV1 {
  readonly id: string;
  readonly title: string;
  readonly organization: string;
  readonly period: CVPeriodV1;
  readonly summary?: CVTextV1;
  readonly achievements: readonly CVTextV1[];
  readonly technologies: readonly string[];
  readonly location?: string;
  readonly website?: LinkCapabilityV1;
  readonly technologyLinks?: readonly LinkCapabilityV1[];
}
export interface CVProjectV1 {
  readonly id: string;
  readonly name: string;
  readonly summary?: CVTextV1;
  readonly technologies: readonly string[];
  readonly link?: LinkCapabilityV1;
  readonly year?: string;
  readonly technologyLinks?: readonly LinkCapabilityV1[];
}
export interface CVEducationV1 {
  readonly id: string;
  readonly institution: string;
  readonly qualification: string;
  readonly period?: string;
  readonly details?: string;
}
export type EducationTitleFieldV1 = "institution" | "qualification";
export interface CVBadgeV1 { readonly id: string; readonly label: string; readonly imageUrl: string; }
export interface CVContributionV1 {
  readonly id: string;
  readonly title: string;
  readonly link?: LinkCapabilityV1;
  readonly description: CVTextV1;
  readonly impact?: string;
  readonly technologies: readonly string[];
  readonly technologyLinks?: readonly LinkCapabilityV1[];
}
export interface CVCareerPeriodV1 {
  readonly id: string;
  readonly period: CVPeriodV1;
  readonly label?: string;
  readonly focus: string;
  readonly projects: readonly string[];
}
interface CVHeadedSection { readonly id: string; readonly heading: string; readonly navigationLabel?: string; }
export type CVSectionV1 =
  | (CVHeadedSection & { readonly kind: "summary"; readonly body: CVTextV1 })
  | (CVHeadedSection & { readonly kind: "roles"; readonly roles: readonly CVRoleV1[] })
  | (CVHeadedSection & { readonly kind: "projects"; readonly projects: readonly CVProjectV1[] })
  | (CVHeadedSection & { readonly kind: "education"; readonly items: readonly CVEducationV1[]; readonly titleField?: EducationTitleFieldV1 })
  | (CVHeadedSection & { readonly kind: "achievements"; readonly items: readonly CVTextV1[] })
  | (CVHeadedSection & { readonly kind: "tech-overview"; readonly badges: readonly CVBadgeV1[]; readonly chips: readonly string[] })
  | (CVHeadedSection & { readonly kind: "contributions"; readonly items: readonly CVContributionV1[] })
  | (CVHeadedSection & { readonly kind: "career-timeline"; readonly periods: readonly CVCareerPeriodV1[] })
  | { readonly kind: "quote"; readonly id: string; readonly body: CVTextV1 };
export interface CVViewModelV1 {
  readonly version: 1;
  readonly header: { readonly name: string; readonly headline?: string; readonly focus?: readonly string[]; readonly contact: readonly LinkCapabilityV1[] };
  readonly navigation?: { readonly label: string; readonly backToTop?: { readonly label: string; readonly targetId: string } };
  readonly sections: readonly CVSectionV1[];
}
export interface VersionDisplayViewModelV1 { readonly version: 1; readonly text: string; readonly prefix?: string; readonly link?: LinkCapabilityV1; }
export interface ProjectsViewModelV1 { readonly version: 1; readonly heading: string; readonly projects: readonly ProjectCardViewModelV1[]; readonly categories: readonly { readonly id: string; readonly label: string }[]; readonly sortChoices: readonly { readonly id: string; readonly label: string }[]; readonly emptyLabel?: string; readonly subcategories?: readonly { readonly id: string; readonly label: string; readonly categoryId: string }[]; readonly tagChoices?: readonly { readonly id: string; readonly label: string }[]; readonly dateChoices?: readonly { readonly id: ProjectsDateRangeV1; readonly label: string }[]; }
export type ProjectsDateRangeV1 = "most-recent" | "last-month" | "last-3-months" | "last-6-months" | "last-year" | "older" | "all-dates";
export interface ProjectsQueryV1 { readonly search: string; readonly categoryIds: readonly string[]; readonly tags: readonly string[]; readonly sortChoiceId: string; readonly allCategories?: boolean; readonly subcategoryIds?: readonly string[]; readonly tagged?: boolean; readonly updated?: ProjectsDateRangeV1; }
export interface TextSizeViewModelV1 { readonly version: 1; readonly label: string; readonly choices: readonly { readonly id: string; readonly label: string; readonly scaleToken: string }[]; readonly defaultChoiceId: string; }
export interface ReaderModeViewModelV1 { readonly version: 1; readonly label: string; readonly enabledLabel: string; readonly disabledLabel: string; readonly defaultEnabled: boolean; }
export interface SiteChromeProps { readonly model: SiteChromeViewModelV1; readonly renderIcon?: IconRenderer; }
export interface RichTextSlot { readonly id: string; readonly content: ReactNode; }
export interface CVProps { readonly model: CVViewModelV1; readonly richTextSlots?: readonly RichTextSlot[]; readonly renderLink?: LinkRenderer; }
export interface VersionDisplayProps { readonly model: VersionDisplayViewModelV1; }
/** The words on the Projects controls. Each has a short English default. */
export interface ProjectsLabelsV1 {
  readonly search: string; readonly clearSearch: string; readonly clearAll: string;
  readonly categories: string; readonly technologies: string; readonly technology: string; readonly tags: string;
  readonly updated: string; readonly sort: string; readonly all: string;
  readonly anyTagged: string; readonly multiple: string; readonly activeFilters: string;
  readonly popular: string; readonly common: string; readonly rare: string;
  readonly recent: string; readonly viewMore: string; readonly viewLess: string;
  readonly result: string; readonly results: string;
  readonly emptyTitle: string; readonly emptyHint: string;
  readonly total: string; readonly recentlyUpdated: string; readonly averageAge: string;
}
/** The host scrolls. `onShowResults` follows a change in a dropdown, and neither callback writes history. */
export interface ProjectsResultsNavigationV1 {
  readonly backToFiltersLabel: string;
  readonly onShowResults: () => void;
  readonly onBackToFilters: () => void;
}
/** Without `onAction` the page shows one state. With it, the page shows the engine's results and reports actions. */
export interface ProjectsProps {
  readonly model: ProjectsViewModelV1;
  readonly query: ProjectsQueryV1;
  readonly renderLink?: LinkRenderer;
  readonly policy?: ProjectsPolicyV1;
  readonly clock?: ProjectsClockV1;
  readonly onAction?: (action: ProjectsActionV1) => void;
  readonly labels?: Partial<ProjectsLabelsV1>;
  readonly collapsedTagCount?: number;
  readonly showClearAll?: boolean;
  readonly showSort?: boolean;
  readonly resultsNavigation?: ProjectsResultsNavigationV1;
}
export interface TextSizeControlProps { readonly model: TextSizeViewModelV1; readonly value: string; readonly onChange: (choiceId: string) => void; /** "choices" shows every size, and "cycle" one button that moves to the next. Default "choices". */ readonly presentation?: "choices" | "cycle"; }
export interface ReaderModeControlProps { readonly model: ReaderModeViewModelV1; readonly enabled: boolean; readonly onChange: (enabled: boolean) => void; }

export type ValidationErrorCode = "view.validation_failed";

export interface ValidationErrorOptions {
  readonly modelKind: "site-chrome" | "cv" | "portfolio" | "version-display" | "projects" | "text-size" | "reader-mode" | "composed-page";
  readonly issues: readonly ValidationIssue[];
  readonly cause?: unknown;
}

export class ValidationError extends Error {
  readonly code: ValidationErrorCode;
  readonly modelKind: ValidationErrorOptions["modelKind"];
  readonly issues: readonly ValidationIssue[];
  readonly cause?: unknown;
  constructor(code: ValidationErrorCode, message: string, options: ValidationErrorOptions);
}

export function Portfolio(props: PortfolioProps): ReactElement;
export function SiteChrome(props: SiteChromeProps): ReactElement;
export function CV(props: CVProps): ReactElement;
export function VersionDisplay(props: VersionDisplayProps): ReactElement;
export function Projects(props: ProjectsProps): ReactElement;
export function TextSizeControl(props: TextSizeControlProps): ReactElement;
export function ReaderModeControl(props: ReaderModeControlProps): ReactElement;
export function validatePortfolioViewModelV1(input: unknown): ValidationResult<PortfolioViewModelV1>;
export function validateSiteChromeViewModelV1(input: unknown): ValidationResult<SiteChromeViewModelV1>;
export function validateCVViewModelV1(input: unknown): ValidationResult<CVViewModelV1>;
export function validateVersionDisplayViewModelV1(input: unknown): ValidationResult<VersionDisplayViewModelV1>;
export function validateProjectsViewModelV1(input: unknown): ValidationResult<ProjectsViewModelV1>;
export function validateTextSizeViewModelV1(input: unknown): ValidationResult<TextSizeViewModelV1>;
export function validateReaderModeViewModelV1(input: unknown): ValidationResult<ReaderModeViewModelV1>;
export function selectLinkDestination(link: LinkCapabilityV1): string | undefined;
export function flattenPortfolioTechnologies(model: PortfolioViewModelV1): readonly string[];
export function filterProjects(model: ProjectsViewModelV1, query: ProjectsQueryV1): readonly ProjectCardViewModelV1[];
export function summarizeProjects(projects: readonly ProjectCardViewModelV1[]): readonly { readonly id: string; readonly label: string; readonly value: number }[];

// --- Filter engine: pure, and the only place that knows what a filter means

export interface ProjectsClockV1 { readonly now: string; readonly timeZone: string; }

export type ProjectsWriteV1 = { readonly method: "push" | "replace"; readonly delayMs: number };

export interface ProjectsPolicyV1 {
  readonly defaultSortId?: string;
  readonly search: {
    readonly scope: "intersect" | "catalog";
    readonly match: "any-text" | "per-field";
    readonly disables: readonly ("category" | "subcategory" | "card-tag" | "updated")[];
  };
  readonly selection: "independent" | "exclusive";
  readonly keepExplicitAll: boolean;
  readonly dates?: {
    readonly cleanDefault: ProjectsDateRangeV1;
    readonly narrowedDefault: ProjectsDateRangeV1;
    readonly namedTagsIgnoreCutoff: boolean;
  };
  readonly legacy?: {
    readonly keys: readonly string[];
    readonly resolve: ProjectsLegacyResolver;
    readonly missingCategoryId?: string;
    readonly missingSubcategoryId?: string;
  };
  readonly writes: {
    readonly facet: ProjectsWriteV1;
    readonly search: ProjectsWriteV1;
    readonly updated: ProjectsWriteV1;
    readonly sort: ProjectsWriteV1;
    readonly clear: ProjectsWriteV1;
  };
}

export type ProjectsLegacyResolver = (
  pairs: readonly (readonly [key: string, value: string])[],
  model: ProjectsViewModelV1,
) => {
  readonly allCategories?: boolean;
  readonly categoryIds?: readonly string[];
  readonly subcategoryIds?: readonly string[];
  readonly tags?: readonly string[];
  readonly tagged?: boolean;
};

export type ProjectsFacetV1 = "category" | "subcategory" | "tag";

export type ProjectsActionV1 =
  | { readonly kind: "search"; readonly value: string }
  | { readonly kind: "select-all-categories" }
  | { readonly kind: "select-category"; readonly id: string }
  | { readonly kind: "select-subcategory"; readonly id: string }
  | { readonly kind: "select-tag"; readonly id: string; readonly from: "control" | "card" }
  | { readonly kind: "select-tagged" }
  | { readonly kind: "clear-facet"; readonly facet: ProjectsFacetV1 }
  | { readonly kind: "set-updated"; readonly range: ProjectsDateRangeV1 }
  | { readonly kind: "set-sort"; readonly id: string }
  | { readonly kind: "clear-all" };

export interface ProjectsChoiceV1 {
  readonly id: string;
  readonly label: string;
  readonly count: number;
  readonly searchCount?: number;
  readonly selected: boolean;
}

export interface ProjectsResultsV1 {
  readonly projects: readonly ProjectCardViewModelV1[];
  readonly visibleCount: number;
  readonly totalCount: number;
  readonly categories: readonly ProjectsChoiceV1[];
  readonly subcategories: readonly (ProjectsChoiceV1 & { readonly categoryId: string })[];
  readonly tags: readonly (ProjectsChoiceV1 & { readonly frequency: "popular" | "common" | "rare" })[];
  readonly tagged: { readonly count: number; readonly selected: boolean };
  readonly unmatchedFacet?: "category" | "subcategory";
  readonly activeFilters: readonly {
    readonly facet: ProjectsFacetV1; readonly id: string; readonly label: string;
  }[];
  readonly dates?: {
    readonly choices: readonly { readonly id: ProjectsDateRangeV1; readonly label: string; readonly count: number }[];
    readonly displayed: ProjectsDateRangeV1;
    readonly effective: ProjectsDateRangeV1;
  };
  readonly disabled: {
    readonly category: boolean; readonly subcategory: boolean;
    readonly cardTag: boolean; readonly updated: boolean;
  };
  readonly statistics: {
    readonly total: number;
    readonly technologies: number;
    readonly recentlyUpdated?: number;
    readonly averageAgeYears?: number;
  };
}

export const genericProjectsPolicyV1: ProjectsPolicyV1;

export function selectProjects(
  model: ProjectsViewModelV1, query: ProjectsQueryV1,
  policy: ProjectsPolicyV1, clock?: ProjectsClockV1,
): ProjectsResultsV1;
export function applyProjectsAction(
  model: ProjectsViewModelV1, query: ProjectsQueryV1,
  policy: ProjectsPolicyV1, action: ProjectsActionV1,
): ProjectsQueryV1;
export function parseProjectsLocation(
  model: ProjectsViewModelV1, policy: ProjectsPolicyV1, url: string,
): ProjectsQueryV1;
export function writeProjectsLocation(
  model: ProjectsViewModelV1, policy: ProjectsPolicyV1, url: string, query: ProjectsQueryV1,
): string;
export function describeProjectAge(updatedAt: string, clock: ProjectsClockV1): {
  readonly label: string; readonly recent: boolean;
};

// --- Composed page: JSON chooses, orders and repeats sections

export interface PageContentV1 {
  readonly hero?: { readonly title: string; readonly summary?: string };
  readonly summary?: CVTextV1;
  readonly quote?: CVTextV1;
  readonly roles?: readonly CVRoleV1[];
  readonly education?: readonly CVEducationV1[];
  readonly projects?: readonly ProjectCardViewModelV1[];
  readonly contributions?: readonly CVContributionV1[];
  readonly careerPeriods?: readonly CVCareerPeriodV1[];
  readonly achievements?: readonly { readonly id: string; readonly body: CVTextV1 }[];
  readonly techOverview?: {
    readonly badges: readonly CVBadgeV1[];
    readonly chips: readonly { readonly id: string; readonly label: string }[];
  };
  readonly statistics?: PortfolioViewModelV1["statistics"];
  readonly categories?: PortfolioViewModelV1["categories"];
  readonly technologies?: PortfolioViewModelV1["technologies"];
}
export type PageSectionV1 =
  | { readonly kind: "hero" | "quote"; readonly id: string }
  | { readonly kind: "summary"; readonly id: string; readonly heading?: string }
  | { readonly kind: "roles" | "projects" | "contributions" | "career-timeline"
        | "achievements" | "tech-overview" | "statistics" | "categories" | "technologies";
      readonly id: string; readonly heading?: string;
      readonly itemIds?: readonly string[] }
  | { readonly kind: "education"; readonly id: string; readonly heading?: string;
      readonly itemIds?: readonly string[]; readonly titleField?: EducationTitleFieldV1 };
export interface PageLayoutV1 {
  readonly version: 1;
  readonly sections: readonly PageSectionV1[];
}
export interface ComposedPageViewModelV1 {
  readonly version: 1;
  readonly content: PageContentV1;
  readonly layout: PageLayoutV1;
}
export interface ComposedPageProps {
  readonly model: ComposedPageViewModelV1;
  readonly renderLink?: LinkRenderer;
  readonly renderIcon?: IconRenderer;
  readonly richTextSlots?: readonly RichTextSlot[];
  readonly sectionIdPrefix?: string;
}
export function ComposedPage(props: ComposedPageProps): ReactElement;
export function validateComposedPageViewModelV1(input: unknown): ValidationResult<ComposedPageViewModelV1>;
export const composedPageViewModelV1Contract: ViewModelContract<ComposedPageViewModelV1>;

export type ResolutionErrorCode = "consumer.validation_failed" | "consumer.validator_threw" | "projection.failed" | "fallback.invalid" | "source.failed" | "sources.failed" | "source.refresh_unavailable";
export class ResolutionError extends Error { readonly code: ResolutionErrorCode; readonly sourceId?: string; readonly issues: readonly ValidationIssue[]; readonly causes: readonly ResolutionError[]; }
export interface SourceProviderResult { readonly value: unknown; readonly metadata: readonly { readonly name: string; readonly value: string }[]; }
export interface SourceProviderCapability { readonly kind: string; readonly publicDescriptor: readonly { readonly name: string; readonly value: string }[]; readonly resolve: (signal: unknown) => Promise<SourceProviderResult>; readonly refresh?: (signal: unknown) => Promise<SourceProviderResult>; }
export interface ViewModelContract<T> { readonly kind: "site-chrome" | "cv" | "portfolio" | "version-display" | "projects" | "text-size" | "reader-mode" | "composed-page"; readonly validate: Validator<T>; }
export interface DefinedSource<T = PortfolioViewModelV1> { readonly id: string; readonly timing: "build" | "browser"; }
export interface SourceDefinitionInput<TRaw, TView> { readonly id: string; readonly timing: "build" | "browser"; readonly provider: SourceProviderCapability; readonly validateRaw: Validator<TRaw>; readonly project: (raw: TRaw) => unknown; readonly viewModel: ViewModelContract<TView>; readonly fallback?: unknown; }
export const portfolioViewModelV1Contract: ViewModelContract<PortfolioViewModelV1>;
export const siteChromeViewModelV1Contract: ViewModelContract<SiteChromeViewModelV1>;
export const cvViewModelV1Contract: ViewModelContract<CVViewModelV1>;
export const versionDisplayViewModelV1Contract: ViewModelContract<VersionDisplayViewModelV1>;
export const projectsViewModelV1Contract: ViewModelContract<ProjectsViewModelV1>;
export const textSizeViewModelV1Contract: ViewModelContract<TextSizeViewModelV1>;
export const readerModeViewModelV1Contract: ViewModelContract<ReaderModeViewModelV1>;
export function defineSource<TRaw, TView>(input: SourceDefinitionInput<TRaw, TView>): DefinedSource<TView>;
export type Resolution<T> = { readonly status: "ready"; readonly sourceId: string; readonly data: T; readonly metadata: SourceProviderResult["metadata"] } | { readonly status: "fallback"; readonly sourceId: string; readonly data: T; readonly error: ResolutionError; readonly metadata: SourceProviderResult["metadata"] } | { readonly status: "error"; readonly sourceId: string; readonly error: ResolutionError };
export function resolveSource<T>(source: DefinedSource<T>, signal: unknown): Promise<Resolution<T>>;
export function resolveSources(sources: readonly DefinedSource[], signal: unknown): Promise<readonly Resolution<PortfolioViewModelV1>[]>;
export type ResolvedSourceValueV1 = { readonly sourceId: string; readonly status: "ready"; readonly value: PortfolioViewModelV1 } | { readonly sourceId: string; readonly status: "fallback"; readonly value: PortfolioViewModelV1; readonly fallbackError: ResolutionError };
export interface BrowserBootstrapV1 { readonly version: 1; readonly routePath: string; readonly mode: "build-only" | "browser-gated"; readonly modelVersions: readonly { readonly sourceId: string; readonly kind: string; readonly version: 1 }[]; readonly buildModels: readonly { readonly sourceId: string; readonly value: PortfolioViewModelV1; readonly fallbackError?: { readonly code: string; readonly message: string; readonly sourceId?: string; readonly issues: readonly ValidationIssue[] } }[]; readonly browserSourceIds: readonly string[]; }
export function validateBrowserBootstrapV1(input: unknown): ValidationResult<BrowserBootstrapV1>;
