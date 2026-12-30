# Portfolio package public contract

This contract covers two surfaces. *Composable UI* is new and specified under
that heading; the static builder is built and keeps the obligations recorded
here. P1-P34 stand unchanged and P35 onward belong to the composable UI.

## How this contract is kept

Invariants have stable ids P<n>. They are never reused or renumbered. A
rewording that preserves meaning keeps its id. P20 and P21 are retired with the
superseded Docusaurus migration surface; their ids remain unavailable.

Declarations below are pre-implementation scaffolds. The slice that creates a
declaration replaces its scaffold with a pointer to its canonical source file
in the same commit, while retaining the surrounding semantics. Until then, the
TypeScript below is canonical. **Consumer** means the repository or application
supplying one site configuration. **Root** means the "." npm export and its
dependency graph. **Artifact** means a promoted builder output carrying a valid
artifact record.

The version-one surface is the complete first-release destination, not a demand
that the first implementation slice materialise every scaffold at once. Before
the first publication, each slice exposes only the declarations and export paths
its scope and acceptance criteria require; unmaterialised declarations remain
canonical scaffolds here and are not runtime placeholders. A slice that names a
root package export, stylesheet, or packed fixture may establish the minimum
package, build, and test structure needed to verify that contracted subset. It
does not thereby acquire later slices' declarations, integrations, or behavior.

## Invariants

### Ownership and dependency graph

- **P1** Root imports no generated consumer data, source map, feature config,
  Node/Vite module, Data.Json module, browser global, Docusaurus module, admin
  module, or authentication module. Import-graph and packed-root tests enforce
  this.
- **P2** Consumer raw types, raw validators, source payloads, copy, routes,
  branding, and deployment policy are neither exported nor persisted as package
  product defaults. Export snapshots and artifact inspection enforce this.
- **P3** "./builder", "./browser", and "./data-json" depend inward on root;
  root never imports them. Build-graph tests enforce this.

### Validation and resolution

- **P4** Every exported validator accepts unknown, has positive coverage, and
  has negative coverage for every rejection branch. The validator branch
  matrix enforces this.
- **P5** Package view models and persisted records are strict and versioned;
  unknown fields and unsupported versions fail. Validators and schema fixtures
  enforce this.
- **P6** Consumer raw validation succeeds before projection, and package
  view-model validation succeeds before composition or rendering. A cast earns
  neither boundary. Call-order tests enforce this.
- **P7** Multi-source composition receives the complete required set or does
  not run; failures are emitted in declaration order regardless of completion
  order. Concurrency-order tests enforce this.
- **P8** Fallback is per-source, explicit, package-validated, and observable as
  "fallback" with the primary error retained. Tagged-state tests enforce this.
- **P9** Refresh uses only an explicit source capability. The package finds no
  global loader, invalidates no undeclared id, retries nothing automatically,
  and changes no consumer cache policy. Resolution tests enforce this.

### Rendering, routes, and browser state

- **P10** Pure renderers perform no I/O and read no environment, DOM, storage,
  location, or clock state during render. SSR tests with poisoned globals
  enforce this.
- **P11** Only declared routes are emitted, and no cross-route anchor is emitted
  without a consumer-supplied destination. "/projects", "/cv", "/docs", demo,
  repository, and admin routes are never defaults. Root-only and explicit-route
  fixtures enforce this.
- **P12** Ordinary strings never reach dangerouslySetInnerHTML. Rich content is
  rendered only through an explicit consumer capability whose trust boundary
  is outside the package. Source and injection tests enforce this.
- **P13** Multiple renderer instances produce no package-owned fixed-id
  collision. Duplicate-render fixtures enforce this.
- **P14** Version presentation is explicit and deterministic; neither the clock
  nor a hard-coded version fallback supplies product text. Selector and
  renderer tests enforce this.
- **P15** Every owned class, custom property, keyframe, and state data attribute
  uses the package prefix. Complete CSS and DOM manifest parsing enforces this.
- **P16** Published DOM, CSS, schemas, codes, exports, and persisted record
  formats change only under this document's compatibility rules. Release
  fixtures enforce this.
- **P17** Core CSS has no global selector, implicit JavaScript import, or host
  framework dependency. Stylesheet and packed fixtures enforce this.
- **P18** Navigation, filtering, text-size, and reader-mode controls remain
  keyboard-operable and expose accurate state. Interaction and accessibility
  tests enforce this.
- **P19** A root-only packed consumer installs, imports, SSR-renders, and
  bundles without Node/Vite or Data.Json dependencies. Tarball fixtures enforce
  this.

### Builder, artifact, and delivery

- **P22** Exactly one closed, versioned configuration is loaded per operation;
  all declarations and cross-references validate before source I/O or output
  mutation. Configuration-order tests enforce this.
- **P23** Every normalized route path is unique, contained by its base path,
  and mapped to one static document by the single document compiler. Planner
  fixtures enforce this.
- **P24** Build, check, and dev validate exactly the immutable three-role
  provenance manifest shipped with the executing package version. Its digest
  must match its canonical contents and fixture bindings; configuration,
  command arguments, working directory, and environment cannot substitute a
  different manifest. Normal operations never refresh evidence. Packed-manifest
  fixtures and network-poisoned tests enforce this.
- **P25** Build and merge write and verify a complete sibling staging tree
  before the authoritative target changes. Fault-injection tests enforce this
  at every write and promotion boundary.
- **P26** One lease protects each authoritative tree. Ambiguous recovery state
  blocks later writers and is never deleted automatically. Merge holds a
  read-stability lease on the source and a writer lease on the destination,
  acquiring both in normalized-path order. Race, interruption, deadlock, and
  recovery tests enforce this.
- **P27** `hydratePortfolioRoute` owns one browser route's bootstrap validation,
  complete-set settlement, matching-shell hydration, and post-commit
  publication. It hydrates the deterministic unresolved boundary only after the
  whole required source set settles, then publishes exactly one ready, fallback,
  or error result after the hydration commit. No caller or generated entry may
  split or reorder that transition. SSR and hydration sequencing tests enforce
  this.
- **P28** Only the newest browser refresh generation may publish. Completion
  order never selects a winner. Reversed-completion tests enforce this.
- **P29** Artifact identity derives only from contracted package, provenance,
  serializable configuration, route-order, and emitted-file digests. Records
  contain no raw payload, function, secret, header, or private provider
  description. Canonicalization and redaction tests enforce this.
- **P30** Preview serves the exact artifact produced by its ordinary build;
  static serving has one contained path-resolution and content-type behavior.
  Build/preview parity fixtures enforce this.
- **P31** Merge fingerprints every declared protected subtree before copying,
  rechecks it before promotion, and leaves the destination unchanged on any
  collision or failure. Concurrent-mutation fixtures enforce this.
- **P32** Dev uses the production loader, validator, resolver, planner, and
  compiler. A failed generation is visible but never partly published.
  Regeneration tests enforce this.
- **P33** Commands, the composite action, and the reusable workflow never infer
  a trigger, domain, concurrency policy, credential, host, action source or
  version, or decision to deploy. The Pages workflow's deploy job declares the
  `github-pages` environment because a Pages deployment must run in one; the
  name is a platform requirement, not a policy choice, and the environment's
  protection rules - which refs may deploy, and under whose review - stay the
  caller's. CLI and workflow fixtures enforce this.
- **P34** No renderer receives a partial or unvalidated source set, including
  when a failed source is auxiliary to the visible route. Route composition
  spies enforce this.

### Composable UI

- **P35** Page templates and "./blocks" use one implementation of each block.
  No public block has a second copy of its markup. Module-identity tests
  enforce this. Maintained by the public blocks module.
- **P36** The runtime graph of ".", "./blocks" and "./styles.css", including
  lazy imports and CSS assets, reaches no builder, browser, Data.Json,
  Docusaurus, Masthead or fixture module, and contains no Portfolio data,
  route name, alias or theme. Builder provenance stays outside that graph. The
  packed archive contains no fixture or adapter. Trace the installed
  "./browser" entry, including lazy imports and assets, separately. Its
  supported browser behavior remains available and its graph must be free of
  Docusaurus, Masthead, fixtures, and Portfolio data, routes, aliases and theme.
  The client imports only documented package entry points. Import-graph and
  archive tests enforce this. Maintained by the package entries.
- **P37** One link rule decides which destinations are clickable. Validators,
  blocks and templates all use it, and an unsafe destination never reaches an
  href or a link renderer. Maintained by the link rule.
- **P38** The filter engine is pure. Equal catalog, query, policy and clock give
  equal results, and it reads no location, timer, clock, locale or ambient time
  zone. Maintained by the filter engine.
- **P39** Blocks hold no filter, date or URL logic. They display values and
  report actions. Maintained by the public blocks module.
- **P40** Creating a controller, loading a URL, and every host-reported
  navigation cause zero writes. Maintained by the location controller.
- **P41** At most one write is pending. A newer action replaces it with a write
  of the whole query, a host-reported navigation cancels it before the new URL
  is read, and disposal cancels it. Maintained by the location controller.
- **P42** A write preserves the path, the fragment, and every unowned query pair
  in its original relative order, including repeated keys. It removes the
  policy's old keys. Maintained by the filter engine.
- **P43** An action that leaves the query equal causes no publication and no
  write. A due write whose entry already describes the query is dropped.
  Maintained by the location controller.
- **P44** For every query the engine can produce, parsing the URL it writes
  gives the same selection, displayed and effective date range, and results.
  Maintained by the filter engine.
- **P45** The date filter, recent badge, recently updated count, average age
  and individual age label are separate rules reading one supplied clock.
  Maintained by the filter engine.
- **P46** Catalog statistics always describe the full catalog, whatever the
  query. Maintained by the filter engine.
- **P47** Every version-one model valid before this work stays valid, and the
  existing builder fixture keeps its routes, output files, section anchors,
  internal links and content order. Maintained by the validators and page
  templates.
- **P48** Omitted optional content produces no element, no reserved space and no
  navigation entry. Maintained by the public blocks module.
- **P49** Evidence records are never edited in place. A changed reference,
  snapshot or expectation has a new identity, and every fixture result names
  the identities it used. Maintained by the fixture harness.
- **P50** A composed page renders exactly the sections its layout lists, in
  that order, or nothing. Only a listed section with empty content is left out.
  A layout selects and orders supplied content. It carries no content record,
  destination, markup, class name or style. Maintained by the composed page.

## Types

S10 materializes its shared validation and link declarations, Portfolio model,
validator, selectors, renderer, and validation error in
[`src/index.d.ts`](../src/index.d.ts) and [`src/index.js`](../src/index.js).
S13 materializes SiteChrome, CV, and VersionDisplay there in the same way, and
S14 materializes Projects, TextSize, ReaderMode, their validators,
`filterProjects`, and `summarizeProjects`. Those files are canonical for their
declarations; the remaining scaffold below imports their types where
later-slice declarations require them. String constraints are enforced by
validators; TypeScript string annotations alone do not establish them.

~~~ts
import type { ReactElement, ReactNode } from "react";
import type {
  IconRenderer,
  IssuePath,
  LinkCapabilityV1,
  PortfolioViewModelV1,
  ProjectCardViewModelV1,
  ValidationError,
  ValidationIssue,
  ValidationResult,
  Validator,
} from "../src/index.js";

export type SourceId = string;
export type RoutePath = string;
export type AssetPath = string;
export type RichTextSlotId = string;

export interface CancellationSignal {
  readonly cancelled: boolean;
  readonly onCancel: (listener: () => void) => () => void;
}

export type NavigationItemV1 =
  | { readonly kind: "link"; readonly id: string; readonly link: LinkCapabilityV1 }
  | { readonly kind: "text"; readonly id: string; readonly label: string }
  | {
      readonly kind: "group";
      readonly id: string;
      readonly label: string;
      readonly items: readonly LinkCapabilityV1[];
    };

export interface SiteChromeViewModelV1 {
  readonly version: 1;
  readonly identity: {
    readonly name: string;
    readonly subtitle?: string;
    readonly iconKey?: string;
  };
  readonly primaryNavigation: readonly NavigationItemV1[];
  readonly secondaryNavigation: readonly NavigationItemV1[];
  readonly footer?: {
    readonly text: string;
    readonly links: readonly LinkCapabilityV1[];
  };
}

export type CVTextV1 =
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "rich-text-slot"; readonly slotId: RichTextSlotId };

export interface CVViewModelV1 {
  readonly version: 1;
  readonly header: {
    readonly name: string;
    readonly headline?: string;
    readonly contact: readonly LinkCapabilityV1[];
  };
  readonly sections: readonly CVSectionV1[];
}

export type CVSectionV1 =
  | { readonly kind: "summary"; readonly id: string; readonly heading: string; readonly body: CVTextV1 }
  | { readonly kind: "roles"; readonly id: string; readonly heading: string; readonly roles: readonly CVRoleV1[] }
  | { readonly kind: "projects"; readonly id: string; readonly heading: string; readonly projects: readonly CVProjectV1[] }
  | { readonly kind: "education"; readonly id: string; readonly heading: string; readonly items: readonly CVEducationV1[] }
  | { readonly kind: "achievements"; readonly id: string; readonly heading: string; readonly items: readonly CVTextV1[] };

export interface CVRoleV1 {
  readonly id: string;
  readonly title: string;
  readonly organization: string;
  readonly period: {
    readonly start: string;
    readonly end?: string;
    readonly ongoing: boolean;
  };
  readonly summary?: CVTextV1;
  readonly achievements: readonly CVTextV1[];
  readonly technologies: readonly string[];
}

export interface CVProjectV1 {
  readonly id: string;
  readonly name: string;
  readonly summary?: CVTextV1;
  readonly technologies: readonly string[];
  readonly link?: LinkCapabilityV1;
}

export interface CVEducationV1 {
  readonly id: string;
  readonly institution: string;
  readonly qualification: string;
  readonly period?: string;
}

export interface ProjectsViewModelV1 {
  readonly version: 1;
  readonly heading: string;
  readonly projects: readonly ProjectCardViewModelV1[];
  readonly categories: readonly {
    readonly id: string;
    readonly label: string;
  }[];
  readonly sortChoices: readonly {
    readonly id: string;
    readonly label: string;
  }[];
  readonly emptyLabel?: string;
}

export interface ProjectsQueryV1 {
  readonly search: string;
  readonly categoryIds: readonly string[];
  readonly tags: readonly string[];
  readonly sortChoiceId: string;
}

export interface VersionDisplayViewModelV1 {
  readonly version: 1;
  readonly text: string;
  readonly prefix?: string;
  readonly link?: LinkCapabilityV1;
}

export interface TextSizeViewModelV1 {
  readonly version: 1;
  readonly label: string;
  readonly choices: readonly {
    readonly id: string;
    readonly label: string;
    readonly scaleToken: string;
  }[];
  readonly defaultChoiceId: string;
}

export interface ReaderModeViewModelV1 {
  readonly version: 1;
  readonly label: string;
  readonly enabledLabel: string;
  readonly disabledLabel: string;
  readonly defaultEnabled: boolean;
}

export type PortfolioPackageViewModelV1 =
  | SiteChromeViewModelV1
  | CVViewModelV1
  | PortfolioViewModelV1
  | ProjectsViewModelV1
  | VersionDisplayViewModelV1
  | TextSizeViewModelV1
  | ReaderModeViewModelV1;

export interface RichTextSlot {
  readonly id: RichTextSlotId;
  readonly content: ReactNode;
}

export interface SiteChromeProps {
  readonly model: SiteChromeViewModelV1;
  readonly renderIcon?: IconRenderer;
}
export interface CVProps {
  readonly model: CVViewModelV1;
  readonly richTextSlots?: readonly RichTextSlot[];
}
export interface ProjectsProps {
  readonly model: ProjectsViewModelV1;
  readonly query: ProjectsQueryV1;
}
export interface VersionDisplayProps {
  readonly model: VersionDisplayViewModelV1;
}
export interface TextSizeControlProps {
  readonly model: TextSizeViewModelV1;
  readonly value: string;
  readonly onChange: (choiceId: string) => void;
}
export interface ReaderModeControlProps {
  readonly model: ReaderModeViewModelV1;
  readonly enabled: boolean;
  readonly onChange: (enabled: boolean) => void;
}

export function SiteChrome(props: SiteChromeProps): ReactElement;
export function CV(props: CVProps): ReactElement;
export function Projects(props: ProjectsProps): ReactElement;
export function VersionDisplay(props: VersionDisplayProps): ReactElement;
export function TextSizeControl(props: TextSizeControlProps): ReactElement;
export function ReaderModeControl(props: ReaderModeControlProps): ReactElement;

export function validateSiteChromeViewModelV1(input: unknown): ValidationResult<SiteChromeViewModelV1>;
export function validateCVViewModelV1(input: unknown): ValidationResult<CVViewModelV1>;
export function validateProjectsViewModelV1(input: unknown): ValidationResult<ProjectsViewModelV1>;
export function validateVersionDisplayViewModelV1(input: unknown): ValidationResult<VersionDisplayViewModelV1>;
export function validateTextSizeViewModelV1(input: unknown): ValidationResult<TextSizeViewModelV1>;
export function validateReaderModeViewModelV1(input: unknown): ValidationResult<ReaderModeViewModelV1>;

declare const viewModelContractBrand: unique symbol;

export type PortfolioViewModelKindV1 =
  | "site-chrome"
  | "cv"
  | "portfolio"
  | "projects"
  | "version-display"
  | "text-size"
  | "reader-mode";

export interface ViewModelContract<TView extends PortfolioPackageViewModelV1> {
  readonly kind: PortfolioViewModelKindV1;
  readonly validate: Validator<TView>;
  readonly [viewModelContractBrand]: TView;
}

export const siteChromeViewModelV1Contract: ViewModelContract<SiteChromeViewModelV1>;
export const cvViewModelV1Contract: ViewModelContract<CVViewModelV1>;
export const portfolioViewModelV1Contract: ViewModelContract<PortfolioViewModelV1>;
export const projectsViewModelV1Contract: ViewModelContract<ProjectsViewModelV1>;
export const versionDisplayViewModelV1Contract: ViewModelContract<VersionDisplayViewModelV1>;
export const textSizeViewModelV1Contract: ViewModelContract<TextSizeViewModelV1>;
export const readerModeViewModelV1Contract: ViewModelContract<ReaderModeViewModelV1>;

export type ResolutionErrorCode =
  | "consumer.validation_failed"
  | "consumer.validator_threw"
  | "projection.failed"
  | "fallback.invalid"
  | "source.failed"
  | "sources.failed"
  | "source.refresh_unavailable";

export interface ResolutionErrorOptions {
  readonly sourceId?: SourceId;
  readonly issues?: readonly ValidationIssue[];
  readonly causes?: readonly ResolutionError[];
  readonly cause?: unknown;
}

export class ResolutionError extends Error {
  readonly code: ResolutionErrorCode;
  readonly sourceId?: SourceId;
  readonly issues: readonly ValidationIssue[];
  readonly causes: readonly ResolutionError[];
  readonly cause?: unknown;
  constructor(
    code: ResolutionErrorCode,
    message: string,
    options?: ResolutionErrorOptions,
  );
}

export interface SourceProviderResult {
  readonly value: unknown;
  readonly metadata: readonly {
    readonly name: string;
    readonly value: string;
  }[];
}

export interface SourceProviderCapability {
  readonly kind: string;
  readonly publicDescriptor: readonly {
    readonly name: string;
    readonly value: string;
  }[];
  readonly resolve: (signal: CancellationSignal) => Promise<SourceProviderResult>;
  readonly refresh?: (signal: CancellationSignal) => Promise<SourceProviderResult>;
}

export interface SourceDefinitionInput<
  TRaw,
  TView extends PortfolioPackageViewModelV1,
> {
  readonly id: SourceId;
  readonly timing: "build" | "browser";
  readonly provider: SourceProviderCapability;
  readonly validateRaw: Validator<TRaw>;
  readonly project: (raw: TRaw) => unknown;
  readonly viewModel: ViewModelContract<TView>;
  readonly fallback?: unknown;
}

declare const definedSourceBrand: unique symbol;

export interface DefinedSource<TView extends PortfolioPackageViewModelV1> {
  readonly id: SourceId;
  readonly timing: "build" | "browser";
  readonly [definedSourceBrand]: TView;
}

export function defineSource<
  TRaw,
  TView extends PortfolioPackageViewModelV1,
>(
  input: SourceDefinitionInput<TRaw, TView>,
): DefinedSource<TView>;

export type Resolution<T> =
  | { readonly status: "idle"; readonly sourceId: SourceId }
  | { readonly status: "loading"; readonly sourceId: SourceId }
  | {
      readonly status: "ready";
      readonly sourceId: SourceId;
      readonly data: T;
      readonly metadata: SourceProviderResult["metadata"];
    }
  | {
      readonly status: "fallback";
      readonly sourceId: SourceId;
      readonly data: T;
      readonly error: ResolutionError;
      readonly metadata: SourceProviderResult["metadata"];
    }
  | {
      readonly status: "error";
      readonly sourceId: SourceId;
      readonly error: ResolutionError;
    };

export function resolveSource<TView extends PortfolioPackageViewModelV1>(
  source: DefinedSource<TView>,
  signal: CancellationSignal,
): Promise<Resolution<TView>>;

export function resolveSources(
  sources: readonly DefinedSource<PortfolioPackageViewModelV1>[],
  signal: CancellationSignal,
): Promise<readonly Resolution<PortfolioPackageViewModelV1>[]>;

export type ResolvedSourceValueV1 =
  | {
      readonly sourceId: SourceId;
      readonly status: "ready";
      readonly value: PortfolioPackageViewModelV1;
    }
  | {
      readonly sourceId: SourceId;
      readonly status: "fallback";
      readonly value: PortfolioPackageViewModelV1;
      readonly fallbackError: ResolutionError;
    };

export function parseCVPeriod(value: string): ValidationResult<{
  readonly start: string;
  readonly end?: string;
  readonly ongoing: boolean;
}>;
export function sortCVRoles(roles: readonly CVRoleV1[]): readonly CVRoleV1[];
export function filterProjects(
  model: ProjectsViewModelV1,
  query: ProjectsQueryV1,
): readonly ProjectCardViewModelV1[];
export function summarizeProjects(
  projects: readonly ProjectCardViewModelV1[],
): readonly {
  readonly id: string;
  readonly label: string;
  readonly value: number;
}[];
~~~

Validators reject empty required labels, duplicate stable ids within one model,
unsupported versions, inconsistent ongoing periods, references to absent
categories or sort choices, non-finite counts, and unknown fields. Link
validation accepts only explicit fragment, root-relative site, "http", "https",
"mailto", and "tel" destinations, under the link rule in *Composable UI*. The
implementation at 8f764d1 still rejects root-relative paths; S23 corrects it. An absent href is inert content. A
"new-context" target is valid only with a non-empty href and renders with
"noopener noreferrer". `selectLinkDestination` returns an href that passes the
link rule unchanged, and `undefined` when it is absent or unsafe; it does not
normalize or infer.

DefinedSource is opaque. Only defineSource can retain the consumer validator and
projection that earned its hidden raw type. It eagerly validates identity,
timing, provider descriptor, and fallback; primary resolution remains deferred.
The package supplies each branded view-model contract. Its validator is the
package validation boundary; a structurally similar consumer function cannot
construct that brand or substitute for it under P6.

## Site configuration

This scaffold will live in the "./builder" entrypoint. Paths are
consumer-declared and become normalized only after validation.

~~~ts
export interface PortfolioSiteConfigV1 {
  readonly version: 1;
  readonly routes: readonly RouteDeclarationV1[];
  readonly sources: readonly DefinedSource<PortfolioPackageViewModelV1>[];
  readonly metadata: SiteMetadataV1;
  readonly styles: readonly StyleCapabilityV1[];
  readonly navigation: readonly NavigationCapabilityV1[];
  readonly publicAssets: readonly PublicAssetV1[];
  readonly deployment?: DeploymentValuesV1;
}

export interface SiteMetadataV1 {
  readonly title: string;
  readonly description?: string;
  readonly language?: string;
}

export interface RouteMetadataV1 {
  readonly title: string;
  readonly description?: string;
  readonly canonicalUrl?: string;
  readonly socialImage?: string;
}

export interface RouteDeclarationV1 {
  readonly path: RoutePath;
  readonly metadata: RouteMetadataV1;
  readonly presentation: RoutePresentationV1;
  readonly requiredSourceIds: readonly SourceId[];
}

export interface RoutePresentationSourcesV1 {
  readonly modelSourceId: SourceId;
  readonly chromeSourceId?: SourceId;
  readonly versionSourceId?: SourceId;
  readonly textSizeSourceId?: SourceId;
  readonly readerModeSourceId?: SourceId;
}

export type RoutePresentationV1 =
  | ({ readonly kind: "portfolio" } & RoutePresentationSourcesV1)
  | ({ readonly kind: "cv" } & RoutePresentationSourcesV1)
  | ({ readonly kind: "projects" } & RoutePresentationSourcesV1);

export type StyleCapabilityV1 =
  | { readonly kind: "portfolio-core" }
  | {
      readonly kind: "consumer-stylesheet";
      readonly sourcePath: string;
      readonly outputPath: AssetPath;
    };

export interface NavigationCapabilityV1 {
  readonly id: string;
  readonly destination?: string;
}

export interface PublicAssetV1 {
  readonly sourcePath: string;
  readonly outputPath: AssetPath;
}

export interface DeploymentValuesV1 {
  readonly basePath?: string;
  readonly canonicalUrl?: string;
  readonly documentationDestination?: AssetPath;
}

export function definePortfolioSite(
  config: PortfolioSiteConfigV1,
): PortfolioSiteConfigV1;
export function validatePortfolioSiteConfigV1(
  input: unknown,
): ValidationResult<PortfolioSiteConfigV1>;
~~~

Routes are non-empty and declaration order is preserved. Root is not inserted;
if a consumer wants "/", it declares "/". Every presentation source reference
must occur exactly once in requiredSourceIds, name a declared source with the
required view-model family, and agree with the route's derived build-only or
browser-gated policy.

Navigation destinations are capabilities, not route declarations. An
absolute-site destination must resolve to a declared route after base-path
normalization; an absent destination stays inert. Assets and styles must be
regular contained files, have unique normalized output paths, and may not
collide with route documents, bootstrap records, bundles, or artifact records.
The core stylesheet appears exactly once when declared and is never inserted by
a JavaScript import.

definePortfolioSite validates eagerly and returns the same object reference. It
does not load sources, read the filesystem, or normalize paths against a
working directory. The Node loader performs those invocation-scoped checks.
Extraction provenance is not a consumer configuration capability; P24 assigns
manifest selection to the executing package version.

## Persisted schemas

There is no database, collection, cookie, local-storage key, or package-owned
consumer-data file. The builder persists the four JSON record families below.
The fixture harness persists the evidence records described under *Composable
UI*, which never ship.

~~~ts
export interface FileDigestV1 {
  readonly path: string;
  readonly digest: string;
}

export interface RepositoryBaselineV1 {
  readonly repository: string;
  readonly commit: string;
  readonly files: readonly FileDigestV1[];
}

export interface ConsumerBaselineV1 {
  readonly repository: string;
  readonly commit: string;
  readonly clean: true;
  readonly files: readonly FileDigestV1[];
}

export interface TemplateOverlayBaselineV1 {
  readonly imageDigest: string;
  readonly observedTags: readonly string[];
  readonly templateFiles: readonly FileDigestV1[];
  readonly overlayRules: readonly {
    readonly order: number;
    readonly operation: "include" | "exclude" | "replace";
    readonly path: string;
  }[];
  readonly effectiveFiles: readonly FileDigestV1[];
  readonly effectiveTreeDigest: string;
}

export interface ProvenanceManifestV1 {
  readonly version: 1;
  readonly manifestDigest: string;
  readonly deliveryMechanics: RepositoryBaselineV1;
  readonly consumerOverlay: ConsumerBaselineV1;
  readonly effectiveTemplateOverlay: TemplateOverlayBaselineV1;
}

export interface SerializedErrorV1 {
  readonly code: ResolutionErrorCode;
  readonly message: string;
  readonly sourceId?: SourceId;
  readonly issues: readonly ValidationIssue[];
}

export interface BrowserBootstrapV1 {
  readonly version: 1;
  readonly routePath: RoutePath;
  readonly mode: "build-only" | "browser-gated";
  readonly modelVersions: readonly {
    readonly sourceId: SourceId;
    readonly kind: PortfolioViewModelKindV1;
    readonly version: 1;
  }[];
  readonly buildModels: readonly {
    readonly sourceId: SourceId;
    readonly value: PortfolioPackageViewModelV1;
    readonly fallbackError?: SerializedErrorV1;
  }[];
  readonly browserSourceIds: readonly SourceId[];
}

export function validateBrowserBootstrapV1(
  input: unknown,
): ValidationResult<BrowserBootstrapV1>;

export interface ArtifactRecordV1 {
  readonly version: 1;
  readonly artifactDigest: string;
  readonly packageVersion: string;
  readonly provenanceManifestDigest: string;
  readonly configurationDigest: string;
  readonly routes: readonly RoutePath[];
  readonly sources: readonly {
    readonly id: SourceId;
    readonly timing: "build" | "browser";
    readonly modelVersion: 1;
    readonly status?: "ready" | "fallback";
  }[];
  readonly files: readonly FileDigestV1[];
}

export interface RecoveryRecordV1 {
  readonly version: 1;
  readonly operation: "build" | "merge";
  readonly targetPath: string;
  readonly stagingPath: string;
  readonly previousPath?: string;
  readonly phase: "staged" | "promotion-started" | "rollback-failed";
}

export interface LeaseRecordV1 {
  readonly version: 1;
  readonly operation: "build" | "preview" | "merge-read" | "merge-write";
  readonly normalizedTargetPath: string;
  readonly ownerId: string;
}
~~~

Canonical JSON uses UTF-8, lexicographically ordered object keys, schema-defined
array order, and no insignificant whitespace. Digests carry an algorithm prefix
and use the one algorithm named by the canonicalization module; changing it is
a record-version change.

`BrowserBootstrapV1` and its validator are root declarations shared by the
builder and browser entrypoints. Neither optional entrypoint imports the other.
The validator accepts `unknown`; a parsed JSON cast does not establish a valid
bootstrap.

The provenance manifest is a tracked package resource bundled with the
"./builder" implementation. The implementation resolves it from its own
installed package, never from the process working directory or a consumer root.
Refresh creates a new canonical record and identity for a later package build;
it never edits an installed artifact. Bootstrap and artifact records have no
in-place migration; an incompatible version requires a rebuild. Lease and
recovery records are temporary operational state, not migrated or guessed
through. A stale lease may be cleared only after its owner is proven absent.
The user must adjudicate the trees named by a recovery record and remove that
record deliberately.

## Public surface

### Package exports

The package name is "subzerodev-platform-ui-portfolio". The complete first
published version exports only:

- "." — root declarations, validators, selectors, resolution, and pure React
  renderers scaffolded above;
- "./builder" — configuration and Node/Vite operational API;
- "./browser" — hydration, refresh-generation, preference, URL, storage, and
  DOM ports;
- "./data-json" — explicit Data.Json provider adapters;
- "./blocks" — individually importable display blocks and controls; and
- "./styles.css" — package-owned namespaced presentation.

There are no Docusaurus, Giscus, GitHub panel, legacy stylesheet,
one-path-per-component, wildcard, or internal source exports. Internal layout
primitives are not exported. JavaScript
entrypoints do not import CSS.

Before that first publication, the export map may be a strict subset containing
only paths materialised by completed slices. An entrypoint must not be published
as a throwing placeholder for a later slice. S10 materialises "." and
"./styles.css" only; its root surface is limited to the shared validation and
link declarations required by the Portfolio model, the Portfolio model and
validator contract, Portfolio selectors, the Portfolio renderer, and their
error declarations. S12 materialises the root resolution, complete-set, and
browser-bootstrap declarations it requires plus "./browser" limited to
browser-source settlement, route hydration, refresh generations, and disposal.
S14 materialises the preference storage, DOM preference application, and
Projects URL state controllers behind that same "./browser" path.

### Builder API

This scaffold will be split across "src/builder/" modules. These functions are
the only internal module-boundary operations; helpers beneath them stay
file-private.

~~~ts
export interface BuilderInputPaths {
  readonly rootDir: string;
  readonly configPath: string;
}
export interface BuilderPaths extends BuilderInputPaths {
  readonly outDir: string;
}
export interface ServerAddress {
  readonly host: string;
  readonly port: number;
}
export interface BuildResult {
  readonly artifactPath: string;
  readonly record: ArtifactRecordV1;
}
export interface RoutePlanV1 {
  readonly routePath: RoutePath;
  readonly metadata: RouteMetadataV1;
  readonly presentation: RoutePresentationV1;
  readonly mode: "build-only" | "browser-gated";
  readonly buildSources: readonly ResolvedSourceValueV1[];
  readonly browserSourceIds: readonly SourceId[];
  readonly styleOutputPaths: readonly AssetPath[];
  readonly assetOutputPaths: readonly AssetPath[];
}
export interface RenderPlanV1 {
  readonly provenanceManifestDigest: string;
  readonly configurationDigest: string;
  readonly routes: readonly RoutePlanV1[];
}
export interface BuiltArtifact {
  readonly rootPath: string;
  readonly record: ArtifactRecordV1;
}
export interface GateResultV1 {
  readonly id: string;
  readonly status: "passed" | "failed" | "not-run";
  readonly detail?: string;
}
export interface CheckResult {
  readonly record: ArtifactRecordV1;
  readonly gates: readonly GateResultV1[];
}
export interface RunningServer {
  readonly address: ServerAddress;
  readonly close: () => Promise<void>;
}
export interface MergeOptions {
  readonly artifactDir: string;
  readonly targetDir: string;
  readonly protectedPaths: readonly string[];
}
export interface MergeResult {
  readonly targetDir: string;
  readonly artifactDigest: string;
}

export type BuilderErrorCode =
  | "config.load_failed"
  | "config.invalid"
  | "provenance.invalid"
  | "recovery.required"
  | "lease.unavailable"
  | "source_set.failed"
  | "route.invalid"
  | "asset.invalid"
  | "compile.failed"
  | "artifact.invalid"
  | "promotion.failed"
  | "server.bind_failed"
  | "server.not_found"
  | "merge.collision"
  | "merge.target_changed"
  | "merge.failed"
  | "check.failed";

export interface BuilderErrorOptions {
  readonly routePath?: RoutePath;
  readonly sourceId?: SourceId;
  readonly path?: string;
  readonly issues?: readonly ValidationIssue[];
  readonly causes?: readonly (BuilderError | ResolutionError)[];
  readonly gates?: readonly GateResultV1[];
  readonly cause?: unknown;
}

export class BuilderError extends Error {
  readonly code: BuilderErrorCode;
  readonly routePath?: RoutePath;
  readonly sourceId?: SourceId;
  readonly path?: string;
  readonly issues: readonly ValidationIssue[];
  readonly causes: readonly (BuilderError | ResolutionError)[];
  readonly gates: readonly GateResultV1[];
  readonly cause?: unknown;
  constructor(
    code: BuilderErrorCode,
    message: string,
    options?: BuilderErrorOptions,
  );
}

export function loadPortfolioConfig(
  rootDir: string,
  configPath: string,
): Promise<PortfolioSiteConfigV1>;
export function buildPortfolioSite(paths: BuilderPaths): Promise<BuildResult>;
export function checkPortfolioSite(
  paths: BuilderInputPaths,
): Promise<CheckResult>;
export function startPortfolioDevServer(
  paths: BuilderPaths,
  address: ServerAddress,
): Promise<RunningServer>;
export function previewPortfolioSite(
  paths: BuilderPaths,
  address: ServerAddress,
): Promise<RunningServer>;
export function mergePortfolioArtifact(
  options: MergeOptions,
): Promise<MergeResult>;
export function validateProvenanceManifestV1(
  input: unknown,
): ValidationResult<ProvenanceManifestV1>;
export function validateArtifactRecordV1(
  input: unknown,
): ValidationResult<ArtifactRecordV1>;
export function validateRecoveryRecordV1(
  input: unknown,
): ValidationResult<RecoveryRecordV1>;
~~~

No path parameter has a default. This prevents working-directory discovery from
becoming configuration or deployment policy. Build and preview promote an
artifact; check uses an isolated temporary target and never replaces outDir.
Preview completes that ordinary build before binding a socket. Dev binds only
after configuration and provenance validation and initial build-source
resolution succeed. There is no provenance-manifest parameter: under P24 the
executing package version selects its bundled manifest, and consumer input
cannot override it.

### Browser API

S12 materializes `BrowserError` and `hydratePortfolioRoute` in
[`src/browser.d.ts`](../src/browser.d.ts) and [`src/browser.js`](../src/browser.js).
S14 materializes the preference/URL ports and `createTextSizeController`,
`createReaderModeController`, and `createProjectsUrlController` there in the
same way. Those files are canonical for their declarations.

~~~ts
export type BrowserErrorCode =
  | "bootstrap.invalid"
  | "browser.sources_failed"
  | "browser.hydration_failed"
  | "preference.invalid"
  | "preference.port_failed"
  | "generation.superseded"
  | "generation.disposed"
  | "location.port_failed"
  | "location.legacy_failed";

export interface BrowserErrorOptions {
  readonly routePath?: RoutePath;
  readonly sourceId?: SourceId;
  readonly issues?: readonly ValidationIssue[];
  readonly causes?: readonly ResolutionError[];
  readonly cause?: unknown;
}

export class BrowserError extends Error {
  readonly code: BrowserErrorCode;
  readonly routePath?: RoutePath;
  readonly sourceId?: SourceId;
  readonly issues: readonly ValidationIssue[];
  readonly causes: readonly ResolutionError[];
  readonly cause?: unknown;
  constructor(
    code: BrowserErrorCode,
    message: string,
    options?: BrowserErrorOptions,
  );
}

export type BrowserRouteResult =
  | { readonly status: "loading"; readonly routePath: RoutePath }
  | {
      readonly status: "ready";
      readonly routePath: RoutePath;
      readonly sources: readonly ResolvedSourceValueV1[];
    }
  | {
      readonly status: "fallback";
      readonly routePath: RoutePath;
      readonly sources: readonly ResolvedSourceValueV1[];
    }
  | {
      readonly status: "error";
      readonly routePath: RoutePath;
      readonly error: BrowserError;
    };

export type PublishedBrowserRouteResult = Exclude<
  BrowserRouteResult,
  { readonly status: "loading" }
>;

export interface HydratePortfolioRouteOptions {
  readonly bootstrap: unknown;
  readonly sources: readonly DefinedSource<PortfolioPackageViewModelV1>[];
  readonly container: Element;
  readonly unresolved: ReactElement;
  readonly compose: (
    sources: readonly ResolvedSourceValueV1[],
  ) => ReactElement;
  readonly renderError: (error: BrowserError) => ReactElement;
}

export interface BrowserRouteController {
  readonly initialPublication: Promise<PublishedBrowserRouteResult>;
  readonly snapshot: () => BrowserRouteResult;
  readonly refresh: () => Promise<PublishedBrowserRouteResult>;
  readonly subscribe: (listener: () => void) => () => void;
  readonly dispose: () => void;
}
export interface PreferenceStoragePort {
  readonly read: (key: string) => string | null;
  readonly write: (key: string, value: string) => void;
  readonly remove: (key: string) => void;
}
export interface PreferenceDomPort {
  readonly setAttribute: (name: string, value: string) => void;
  readonly removeAttribute: (name: string) => void;
}
export interface UrlStatePort {
  readonly read: () => string;
  readonly replace: (query: string) => void;
}
export interface PreferenceController<T> {
  readonly get: () => T;
  readonly set: (value: T) => void;
  readonly subscribe: (listener: () => void) => () => void;
  readonly dispose: () => void;
}

export function hydratePortfolioRoute(
  options: HydratePortfolioRouteOptions,
): BrowserRouteController;
export function createTextSizeController(
  model: TextSizeViewModelV1,
  key: string,
  storage: PreferenceStoragePort,
  dom: PreferenceDomPort,
): PreferenceController<string>;
export function createReaderModeController(
  model: ReaderModeViewModelV1,
  key: string,
  storage: PreferenceStoragePort,
  dom: PreferenceDomPort,
): PreferenceController<boolean>;
export function createProjectsUrlController(
  model: ProjectsViewModelV1,
  initial: ProjectsQueryV1,
  port: UrlStatePort,
): PreferenceController<ProjectsQueryV1>;
~~~

Importing the browser entrypoint is SSR-safe. It reads no browser global at
module evaluation, and `hydratePortfolioRoute` operates only on its explicit
container and capabilities. The bootstrap is validated before source
invocation. Its model-version list names every route source in composition
order, including the package view-model kind used to revalidate each embedded
build model. Browser source ids must match the supplied browser-timed sources
exactly and in that relative order; a missing, duplicate, build-timed, extra,
wrong-kind, or unsupported-version source is `bootstrap.invalid`.

The coordinator settles every source before calling React hydration. Its first
client tree is exactly `unresolved`, which the document compiler also used for
the server boundary. The public snapshot remains `loading` through that commit.
Only the commit effect publishes the settled aggregate and invokes `compose` or
`renderError`. `compose` receives every build- and browser-timed source as a
ready or fallback `ResolvedSourceValueV1`, in bootstrap composition order, or is
not invoked. The aggregate is `fallback` when at least one source used explicit
fallback and `ready` otherwise. Serialized build fallback diagnostics are
reconstructed as safe `ResolutionError` values; provider metadata and causes
that were not persisted are not invented. Any non-renderable browser result
becomes one `browser.sources_failed` error with ordered causes; rejected raw
values never enter it.

An invalid bootstrap is never hydrated: the coordinator replaces the boundary
with caller error UI, invokes no source or product composer, and throws
`bootstrap.invalid`. React hydration, commit, or callback failure is wrapped as
`browser.hydration_failed`. `initialPublication` resolves only after the first
ready, fallback, or error result has been published; a published source error is
a resolved result, not a rejected lifecycle promise.

Refresh publishes one aggregate loading state for the new generation, retains
no partial source set, and publishes its final aggregate only if it is still the
newest generation. A superseded refresh rejects with `generation.superseded`
and never notifies product UI. Disposal cancels publication, clears
subscriptions, unmounts the owned hydration root, and makes active or later
refresh promises reject with `generation.disposed`.

Callers supply browser-backed preference ports only after hydration. Storage
keys have no package default. Unknown saved choices recover to the declared
model default after the hydration commit and may emit optional diagnostics, but
never alter product data.

### Data.Json API

~~~ts
import type { JsonLoader } from "subzerodev-data-json";

export type DataJsonAdapterErrorCode =
  | "data_json.source_unresolved"
  | "data_json.load_failed"
  | "data_json.refresh_unavailable"
  | "data_json.metadata_invalid";

export interface DataJsonAdapterErrorOptions {
  readonly sourceId: SourceId;
  readonly cause?: unknown;
}

export class DataJsonAdapterError extends Error {
  readonly code: DataJsonAdapterErrorCode;
  readonly sourceId: SourceId;
  readonly cause?: unknown;
  constructor(
    code: DataJsonAdapterErrorCode,
    message: string,
    options: DataJsonAdapterErrorOptions,
  );
}

export interface DataJsonSourceOptions {
  readonly id: string;
  readonly loader: JsonLoader;
  readonly publicDescriptor: readonly {
    readonly name: string;
    readonly value: string;
  }[];
}
export function createDataJsonProvider(
  options: DataJsonSourceOptions,
): SourceProviderCapability;
~~~

The adapter requires an explicit loader and id. It imports no generated map,
creates no singleton, and assumes no source id. Refresh invalidates exactly the
declared id through the supplied loader before loading it again. Because
JsonLoader exposes no cancellation parameter, cancellation suppresses
publication but does not claim to abort the provider request. JsonResult
metadata is allowlisted into safe name/value pairs rather than copied
wholesale.

### Commands

The executable is "subzerodev-platform-ui-portfolio".

~~~text
subzerodev-platform-ui-portfolio build --root <path> --config <path> --out-dir <path>
subzerodev-platform-ui-portfolio check --root <path> --config <path>
subzerodev-platform-ui-portfolio dev --root <path> --config <path> --out-dir <path> --host <host> --port <port>
subzerodev-platform-ui-portfolio preview --root <path> --config <path> --out-dir <path> --host <host> --port <port>
subzerodev-platform-ui-portfolio merge --artifact-dir <path> --target-dir <path> [--protect <relative-path>]...
~~~

Every shown option is required except repeatable "--protect". No path, host, or
port has a default. Relative config and output paths resolve from explicit
"--root"; other relative paths resolve from the current process directory only
after containment checks. Success writes one concise line naming the command
result and artifact digest when one exists. Failure writes ordered safe
diagnostics to stderr and exits non-zero. Help or an unknown invocation writes
usage without loading configuration.

Build reads configuration, the package-owned manifest selected by P24, declared
assets, styles, and build sources; it writes only staging, lease/recovery state,
and "--out-dir". Check reads the same inputs, writes only temporary state, and
outputs the full gate list including "not-run". Dev reads the same inputs plus
watched declarations, writes only its staging tree, and serves the latest
complete generation. Preview performs build then serves its promoted artifact.
Merge reads the artifact and target, writes sibling staging and lease/recovery
state, and promotes only after protected-subtree revalidation.

No command modifies a source repository, configuration, provenance manifest,
consumer content, registry, hosted site, or deployment setting. No command
publishes, deploys, or contacts evidence repositories.

### Delivery assets

The composite action accepts exact package version, command, configuration,
root, output, and merge inputs and invokes the executable without reinterpreting
them. The reusable Pages workflow checks out the caller, optionally downloads a
separately built documentation artifact, runs build and merge, uploads the
result, and deploys through the caller's authorization. Neither asset supplies
a trigger, domain, concurrency group, credential, route, content, or implicit
latest package version. The workflow's deploy job names the `github-pages`
environment because the Pages deployment API has no unenvironmented form; it
declares no protection rule, reviewer, or ref restriction on that environment,
all of which remain the caller's to configure and are the part of an
environment a caller actually owns.

Because a called workflow's steps execute in the caller's context, the workflow
cannot reach the composite action by a relative reference: such a reference
resolves against the caller's checkout, and a called workflow cannot read the
ref it was invoked with. The caller therefore names the action's repository and
ref as required inputs. Neither may acquire a default. Defaulting the
repository would embed this package's own repository identity in an asset whose
whole premise is that it holds none; defaulting the ref would silently run an
action version the caller did not select, which is the same defect as an
implicit latest package version one level removed. The workflow places that
checkout in a scratch directory and removes it before uploading, because the
caller's deployment tree may be the repository root and no part of this
package's repository may reach the deployed site.

## Composable UI

Declarations here are canonical until the slice that creates them replaces them
with a pointer to source. Types already declared in `src/index.d.ts` are named
without repetition; "adds" lists only new optional fields.

### Link rule

An href is safe when it is one of:

- a fragment beginning with `#`;
- an absolute `http`, `https`, `mailto` or `tel` URL; or
- a root-relative path beginning with one `/`, with optional query and
  fragment, that resolves to the same origin as a test origin.

An href is unsafe when it contains an ASCII control character or a backslash,
begins with `//`, or matches none of the forms above. `/work?tags=a%2Cb#top` is
safe. `//example.test`, `/\example.test`, and a path holding a literal tab or
newline are not.

The host supplies the final path, including its base path. The package adds
nothing to it.

~~~ts
export interface LinkRenderProps {
  readonly href: string;
  readonly newContext: boolean;
  readonly className: string;
  readonly accessibleLabel?: string;
  readonly children: ReactNode;
}
export type LinkRenderer = (props: LinkRenderProps) => ReactElement;
~~~

A link renderer is called only with a safe href. Without one, the package
renders an anchor.

### Model additions

~~~ts
// ProjectCardViewModelV1 adds
readonly subcategoryIds?: readonly string[];
readonly updatedAt?: string;
readonly tagLinks?: readonly LinkCapabilityV1[];

// ProjectsViewModelV1 adds
readonly subcategories?: readonly {
  readonly id: string; readonly label: string; readonly categoryId: string;
}[];
readonly tagChoices?: readonly { readonly id: string; readonly label: string }[];
readonly dateChoices?: readonly {
  readonly id: ProjectsDateRangeV1; readonly label: string;
}[];

// ProjectsQueryV1 adds
readonly allCategories?: boolean;
readonly subcategoryIds?: readonly string[];
readonly tagged?: boolean;
readonly updated?: ProjectsDateRangeV1;

export type ProjectsDateRangeV1 =
  | "most-recent" | "last-month" | "last-3-months" | "last-6-months"
  | "last-year" | "older" | "all-dates";

// PortfolioViewModelV1.categories[] adds
readonly iconKey?: string;
readonly description?: string;
readonly link?: LinkCapabilityV1;
// PortfolioViewModelV1.technologies[] adds
readonly categoryLabel?: string;
readonly subTechnologies?: readonly string[];

export type CVPeriodV1 =
  | { readonly start: string; readonly end?: string; readonly ongoing: boolean; readonly display?: string }
  | { readonly display: string };

// CVRoleV1: period becomes CVPeriodV1, and adds
readonly location?: string;
readonly website?: LinkCapabilityV1;
readonly technologyLinks?: readonly LinkCapabilityV1[];
// CVProjectV1 adds
readonly year?: string;
readonly technologyLinks?: readonly LinkCapabilityV1[];
// CVEducationV1 adds
readonly details?: string;
// CVViewModelV1.header adds
readonly focus?: readonly string[];
// CVViewModelV1 adds
readonly navigation?: {
  readonly label: string;
  readonly backToTop?: { readonly label: string; readonly targetId: string };
};
// every CVSectionV1 adds
readonly navigationLabel?: string;
// CVSectionV1 kind "education" adds
readonly titleField?: EducationTitleFieldV1;

// CVSectionV1 adds these kinds
| { readonly kind: "tech-overview"; readonly id: string; readonly heading: string;
    readonly navigationLabel?: string;
    readonly badges: readonly CVBadgeV1[]; readonly chips: readonly string[] }
| { readonly kind: "contributions"; readonly id: string; readonly heading: string;
    readonly navigationLabel?: string; readonly items: readonly CVContributionV1[] }
| { readonly kind: "career-timeline"; readonly id: string; readonly heading: string;
    readonly navigationLabel?: string; readonly periods: readonly CVCareerPeriodV1[] }
| { readonly kind: "quote"; readonly id: string; readonly body: CVTextV1 }

export type EducationTitleFieldV1 = "institution" | "qualification";
export interface CVBadgeV1 { readonly id: string; readonly label: string; readonly imageUrl: string; }
export interface CVContributionV1 {
  readonly id: string; readonly title: string; readonly link?: LinkCapabilityV1;
  readonly description: CVTextV1; readonly impact?: string;
  readonly technologies: readonly string[];
  readonly technologyLinks?: readonly LinkCapabilityV1[];
}
export interface CVCareerPeriodV1 {
  readonly id: string; readonly period: CVPeriodV1; readonly label?: string;
  readonly focus: string; readonly projects: readonly string[];
}
~~~

- `tagLinks` and `technologyLinks` attach a link to a label already present in
  `tags` or `technologies`. A label without a link is text.
- Subcategory ids are unique across the catalog. The package compares them and
  uses `categoryId` for the parent; it never parses the id.
- In a Projects model, a project's subcategories must be declared there. The
  Home model has no subcategory catalog, so recent projects are not checked.
- `tagChoices` gives display labels. A tag without one displays as itself.
- `updatedAt` is an ISO date, read as midnight UTC, or an ISO instant with
  offset.
- A period's `display` is rendered exactly as given. Without it, the current
  formatting applies.
- A section is listed in section navigation when the model has `navigation`,
  the section has a `navigationLabel`, and the section renders.
- Sort ids remain `newest` and `title`. Portfolio defaults to `newest`,
  descending by last-modified date, and exposes no sort control. The public
  parser still accepts the existing sort ids in manually authored URLs.

### Filter engine

Exported from ".".

~~~ts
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
~~~

`filterProjects` keeps its signature and result, and equals `selectProjects`
under a policy with no dates and `any-text` intersecting search.

**Generic policy.** Intersecting `any-text` search that disables nothing,
independent selection, no explicit All, no dates, no old keys. Facet and clear
push immediately; search replaces after 200 ms; sort replaces immediately.

**Portfolio policy.** The clean and explicit category All default is Most
Recent. Narrowed views and catalog-wide search use All Time by default.
Effective facet and search actions replace after 200 ms. Updated replaces
immediately. A date change before a pending facet write commits both changes
in one immediate replacement. The client omits Updated and treats its key as
unowned. Portfolio omits Clear All.

**Matching.** Values within a facet match any; active facets intersect.
`any-text` is today's `filterProjects` matching, including its trimming.
`per-field` is a case-insensitive, untrimmed substring of the title, the
summary, or one tag. With `catalog` scope, an active search ignores facets for
results and keeps them in the query.

**Actions.**

- `independent`: choosing a value replaces that facet's values and keeps the
  other facets. Choosing a facet's only value clears that facet.
- `exclusive`: choosing a different dropdown value replaces every facet.
  Selecting the current dropdown value is a no-op. Pressing the only active
  card tag again, or clearing a facet, returns to the clean selection. The
  first effective facet action replaces any combined incoming selections.
- In Portfolio, choosing All in Categories or Technologies follows explicit
  category All behavior. Choosing All in Tags from a named tag selects any
  tagged project. The clean and any-tag views both show `All (N)` in Tags,
  with `N` the number of tagged projects. The state and eligible IDs distinguish
  the two modes.
- A search or facet change drops `updated`. A search, date or sort change keeps
  facets.
- `clear-all` clears search, facets and `updated`. It keeps the sort choice,
  which orders results and does not filter them.
- Portfolio search disables Categories, Technologies, Updated and card tag
  buttons. A disabled action returns the same query and causes zero writes.
  Categories and Technologies show `(found of total)` counts, including zero.
  The Tags dropdown stays enabled. Choosing a different tag changes the stored
  facet and clears other facets while results remain catalog-wide. Clearing
  search applies the newly chosen tag.
- An unknown category, subcategory, sort or date id returns the same query.

**URL keys.** Owned keys are `search`, `categoryIds`, `subcategoryIds`, `tags`,
`tagged` and `sort`, plus `updated` when dates are on, plus the policy's old
keys. Everything else is unowned, including `updated` when dates are off.

- Each list value is its own repeated key. An encoded comma belongs to the
  value.
- If `categoryIds` or `subcategoryIds` is present, old keys supply neither.
- If `tags` or `tagged` is present, old keys supply neither. If `tags` is
  present, `tagged` is ignored, even when `tags` is empty.
- An empty or invalid canonical value clears its dimension. It never falls back
  to an old key.
- `categoryIds=` with no value means explicit All when the policy keeps it.
- Unknown categories, subcategories, sorts and dates are dropped. Unknown
  nonempty tags are kept. A policy's registered zero-member ids are valid in
  their respective dimensions on legacy resolution and canonical parsing.
  They are distinct from real catalog ids, absent from selectable choices,
  active-filter labels and statistics, and cannot be members of any project.
  An id collision with a real choice is a policy error.
- The Portfolio adapter registers `__portfolio_missing_category__` and
  `__portfolio_missing_subcategory__` on every startup before parsing any URL.
  Its resolver maps a missing category, including a child link with an
  unknown parent, to the category id. A known parent with an unknown child
  maps to the subcategory id alone. The ids survive canonical reload without a
  `filter` token. A reserved id matches no record. If it is the only effective
  value in its facet, the selector reports `unmatchedFacet`. Portfolio uses
  `No Projects Found` without a grid for the category case and `Projects: 0`
  above an empty grid for the subcategory case. Catalog-wide search ignores
  the stored reserved selection along with other facets. Where both reserved
  ids are the only effective values in their respective facets, the category
  presentation takes precedence.
- A write lists unowned pairs first, in their original order, then owned keys
  in the order above. It omits old keys and values equal to their defaults.
  Omit `updated` only when it equals the default for the resulting context.

**Legacy resolution.** Portfolio maps a missing `filter` or `most-recent` to
clean, `all` to explicit category All, category tokens to their catalog ids,
child tokens to the child id alone, and `all-tags` to `tagged=true`. Match
names case-insensitively and use the captured reference tag-slug normalization.
Return every matching tag for a named tag token, including collisions, based
on the supplied catalog. An unmatched named tag still yields zero results.
Confirm the meaning of `all-dates` if reachable before treating it as an alias.

**Dates.** With dates on:

- the contextual default is `cleanDefault` when there is no search and no
  active facet, including explicit All, and `narrowedDefault` otherwise;
- during a search that disables Updated, the displayed and effective range is
  `all-dates`;
- when named tags are the only active facet and the policy says so, the
  displayed range is kept and the effective range is `all-dates`;
- a displayed `most-recent` with no eligible project in the catalog becomes
  `all-dates`, and an effective one with no eligible project among the matches
  shows all of the matches; and
- a range choice with no eligible project is not offered, except `all-dates`.

`most-recent` and `last-6-months` go back six calendar months, `last-month` one,
`last-3-months` three, and `last-year` one year. Each starts at midnight in the
clock's zone and includes that instant. `older` is before the one-year cutoff
and includes undated projects. `all-dates` includes undated projects; no other
range does. Month subtraction overflows forward as JavaScript dates do.

**Badge, statistics and age.** A project is recent when it is less than 180 days
old. `recentlyUpdated` counts dates on or after six calendar months before the
clock's exact time in its zone. `averageAgeYears` is the rounded mean of dated
projects' ages in 365-day years, and 0 when none is dated. `technologies` is the
number of catalog subcategory buckets, independent of the number of distinct
tags. These statistics ignore the current filtered result set. Age labels are `Today`, `1 day ago`, `N days ago` below
7 days, then weeks below 30 days, months of 30 days below 365 days, and years,
each rounded down. Both clock-based statistics are absent without a clock.

**Tag groups.** Popular is three or more projects, common is two, rare is one.
Tags are ordered by count, then by first appearance.

### Location controller

Exported from "./browser".

~~~ts
export interface ProjectsLocationPort {
  readonly read: () => string;
  readonly write: (request: { readonly url: string; readonly method: "push" | "replace" }) => void;
  readonly subscribe: (listener: () => void) => () => void;
}
export interface ProjectsScheduler {
  readonly schedule: (callback: () => void, delayMs: number) => () => void;
}
export interface ProjectsLocationControllerOptions {
  readonly model: ProjectsViewModelV1;
  readonly policy: ProjectsPolicyV1;
  readonly port: ProjectsLocationPort;
  readonly scheduler?: ProjectsScheduler;
  readonly onError?: (error: BrowserError) => void;
}
export interface ProjectsLocationController {
  readonly get: () => ProjectsQueryV1;
  readonly dispatch: (action: ProjectsActionV1) => void;
  readonly subscribe: (listener: () => void) => () => void;
  readonly dispose: () => void;
}
export function createProjectsLocationController(
  options: ProjectsLocationControllerOptions,
): ProjectsLocationController;
~~~

- URLs crossing the port are relative: path, query and fragment.
- The host calls the port's listeners for every location change **except** those
  made through `write`. The controller relies on this.
- `dispatch` publishes before it schedules. A delay of 0 writes synchronously.
- `get` returns the same object until the query changes, so it can be used
  directly as a React external store.
- Create the controller after hydration and with the final catalog. A changed
  catalog needs a new controller.
- The default scheduler uses the platform timer, first read at `dispatch`.

### Page templates

~~~ts
// PortfolioProps adds
readonly renderLink?: LinkRenderer;
// CVProps adds
readonly renderLink?: LinkRenderer;
// ProjectsProps adds
readonly renderLink?: LinkRenderer;
readonly policy?: ProjectsPolicyV1;
readonly clock?: ProjectsClockV1;
readonly onAction?: (action: ProjectsActionV1) => void;
readonly labels?: Partial<ProjectsLabelsV1>;
readonly collapsedTagCount?: number;
readonly showClearAll?: boolean;
readonly showSort?: boolean;
readonly resultsNavigation?: ProjectsResultsNavigationV1;
~~~

The host owns scrolling and focus through optional callbacks. After an effective
dropdown or Updated change, the Portfolio integration requests scrolling to
results. Back to Filters requests scrolling to the filters section. Use the
reference's visibility and focus behavior. These callbacks do not write history.
Other hosts may omit them.

~~~ts
export interface ProjectsResultsNavigationV1 {
  readonly backToFiltersLabel: string;
  readonly onShowResults: () => void;
  readonly onBackToFilters: () => void;
}
~~~

Without `onAction`, `Projects` renders as it does today. With it, the page is
controlled: it renders the engine's results and reports actions. It holds only
which cards are open, so a card stays open when filtering moves it.

### Composed page

Exported from ".". It renders a page whose sections are chosen in JSON.

~~~ts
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
~~~

`PortfolioPackageViewModelV1` adds `ComposedPageViewModelV1`. The model kinds of
`ViewModelContract` and `ValidationError` add "composed-page", so the package's
source functions, including their fallback, accept this model.

- Each kind renders its public block from the content field of the same name;
  `career-timeline` reads `careerPeriods` and `tech-overview` reads
  `techOverview`. `projects` renders `RecentProjects`.
- Without `itemIds` a section shows every item in content order. With it, the
  section shows exactly those items in that order. In `tech-overview`, ids are
  unique across badges and chips; badges still render before chips.
- A listed section whose supplied content is an empty list is valid and renders
  nothing, not even its heading. Content that is absent is an error.
- A kind other than `hero` may appear more than once, and an item may appear in
  more than one section. Content that no section lists is not rendered.
- A hero is optional. When present it is the first section, and its title is
  level 1. Without one, the host's page supplies the level 1 heading. A section
  heading is level 2 and its entries are level 3. Without a heading, entries are
  level 2.
- A section id uses lowercase letters, digits and hyphens. The section's element
  has that id, preceded by `sectionIdPrefix` when the host sets one, so a
  fragment link reaches it.
- The root element is a `div` with class "szd-portfolio-composed-page". The host
  owns the main landmark.
- Each content field follows the same validation rules as that data has in the
  Home, CV and Projects models, including unique ids and safe links, except that
  project category ids are checked only when `content.categories` is supplied.
  Then each must be in that list. Subcategory ids are not checked.
- `layout` comes from client JSON unchanged. The host never casts it; the
  validator accepts `unknown` and reports every issue with its path. A missing
  or unsupported layout version is rejected. Like the other templates,
  `ComposedPage` validates its model and throws "view.validation_failed" before
  rendering.
- `ComposedPage` also rejects rendered content that names a rich-text slot
  missing from `richTextSlots`. The validator can't see the slots. `CV` keeps
  its current behavior.
- The layout has no kind for search, filters or navigation. They need host
  wiring, so a developer places them in code around or instead of this page.
- The builder gains no composed-page route kind.

### Blocks

Exported from "./blocks". Every block also accepts:

~~~ts
export interface BlockProps {
  readonly id?: string;
  readonly className?: string;
  readonly heading?: string;
  readonly headingLevel?: 1 | 2 | 3 | 4;
  readonly renderLink?: LinkRenderer;
  readonly renderIcon?: IconRenderer;
}
export interface CVBlockProps extends BlockProps {
  readonly richTextSlots?: readonly RichTextSlot[];
}

// CV
export function CVHeader(props: BlockProps & { readonly header: CVViewModelV1["header"] }): ReactElement;
export function SectionNav(props: BlockProps & {
  readonly label: string;
  readonly items: readonly { readonly targetId: string; readonly label: string }[];
}): ReactElement;
export function TechOverview(props: BlockProps & {
  readonly badges: readonly CVBadgeV1[]; readonly chips: readonly string[];
}): ReactElement;
export function RoleTimeline(props: CVBlockProps & { readonly roles: readonly CVRoleV1[] }): ReactElement;
export function RoleEntry(props: Omit<CVBlockProps, "heading"> & { readonly role: CVRoleV1 }): ReactElement;
export function EducationList(props: BlockProps & {
  readonly items: readonly CVEducationV1[]; readonly titleField?: EducationTitleFieldV1;
}): ReactElement;
export function EducationEntry(props: Omit<BlockProps, "heading"> & {
  readonly item: CVEducationV1; readonly titleField?: EducationTitleFieldV1;
}): ReactElement;
export function CVSummary(props: CVBlockProps & { readonly body: CVTextV1 }): ReactElement;
export function AchievementList(props: CVBlockProps & { readonly items: readonly CVTextV1[] }): ReactElement;
export function ContributionList(props: CVBlockProps & { readonly items: readonly CVContributionV1[] }): ReactElement;
export function CareerTimeline(props: BlockProps & { readonly periods: readonly CVCareerPeriodV1[] }): ReactElement;
export function ProjectList(props: CVBlockProps & { readonly projects: readonly CVProjectV1[] }): ReactElement;
export function Quote(props: CVBlockProps & { readonly body: CVTextV1 }): ReactElement;

// Projects
export interface ProjectsLabelsV1 {
  readonly search: string; readonly clearSearch: string; readonly clearAll: string;
  readonly categories: string; readonly technologies: string; readonly tags: string;
  readonly updated: string; readonly sort: string; readonly all: string;
  readonly anyTagged: string; readonly multiple: string; readonly activeFilters: string;
  readonly popular: string; readonly common: string; readonly rare: string;
  readonly recent: string; readonly viewMore: string; readonly viewLess: string;
  readonly result: string; readonly results: string;
  readonly emptyTitle: string; readonly emptyHint: string;
  readonly total: string; readonly recentlyUpdated: string; readonly averageAge: string;
}
export function SearchBox(props: BlockProps & {
  readonly value: string; readonly label: string; readonly clearLabel: string;
  readonly onChange: (value: string) => void;
}): ReactElement;
export function FilterBar(props: BlockProps & {
  readonly results: ProjectsResultsV1;
  readonly onAction: (action: ProjectsActionV1) => void;
  readonly controls?: readonly ("category" | "subcategory" | "tag" | "updated" | "sort" | "clear-all")[];
  readonly sort?: { readonly value: string; readonly choices: ProjectsViewModelV1["sortChoices"] };
  readonly labels?: Partial<ProjectsLabelsV1>;
}): ReactElement;
export function ProjectHeader(props: BlockProps & {
  readonly title: string;
  readonly subtitle?: string;
}): ReactElement;
export function ProjectStats(props: BlockProps & {
  readonly items: PortfolioViewModelV1["statistics"];
}): ReactElement;
export function ResultsHeader(props: BlockProps & {
  readonly visibleCount: number; readonly totalCount: number;
  readonly search?: string; readonly labels?: Partial<ProjectsLabelsV1>;
  readonly unmatchedFacet?: ProjectsResultsV1["unmatchedFacet"];
  readonly backToFilters?: { readonly label: string; readonly onClick: () => void };
}): ReactElement;
export function ProjectCard(props: BlockProps & {
  readonly project: ProjectCardViewModelV1;
  readonly tagLabels?: Readonly<Record<string, string>>;
  readonly collapsedTagCount?: number;
  readonly expanded?: boolean;
  readonly onExpandedChange?: (expanded: boolean) => void;
  readonly activeTags?: readonly string[];
  readonly tagsDisabled?: boolean;
  readonly onTagSelect?: (tag: string) => void;
  readonly age?: { readonly label: string; readonly recent: boolean };
  readonly labels?: Partial<ProjectsLabelsV1>;
}): ReactElement;

// Home
export function Hero(props: BlockProps & { readonly title: string; readonly summary?: string }): ReactElement;
export function StatGrid(props: BlockProps & { readonly items: PortfolioViewModelV1["statistics"] }): ReactElement;
export function CategoryGrid(props: BlockProps & { readonly categories: PortfolioViewModelV1["categories"] }): ReactElement;
export function TechStack(props: BlockProps & { readonly technologies: PortfolioViewModelV1["technologies"] }): ReactElement;
export function RecentProjects(props: BlockProps & {
  readonly projects: readonly ProjectCardViewModelV1[]; readonly collapsedTagCount?: number;
}): ReactElement;

// Reading controls: TextSizeControl and ReaderModeControl are also exported here
export function ThemeToggle(props: BlockProps & {
  readonly value: "light" | "dark";
  readonly labels: { readonly light: string; readonly dark: string };
  readonly onChange: (value: "light" | "dark") => void;
}): ReactElement;
~~~

- A card tag is a button when `onTagSelect` is given, a link when it has one,
  and text otherwise, in that order.
- A card without `expanded` keeps its own open state. Without
  `collapsedTagCount` it shows every tag and no View more button.
- A choice control holding several values shows the `multiple` label. All
  applied values appear in the active-filter summary.
- During a search a choice's text shows found of total.
- Control labels have short English defaults and every one can be replaced.
  They name controls; no product copy has a default.
- Sub-technologies are reachable by keyboard and touch, not only by hover.
- Every CV section kind has a public block, and the CV page uses it.
- `RoleTimeline` renders each role through `RoleEntry`, `EducationList` each item
  through `EducationEntry`, and `RecentProjects` each project through
  `ProjectCard`. In an entry or card, `headingLevel` sets the level of its title.
  In a list, it sets the list heading and entries are one level below; without a
  heading, entries take that level.
- Markup order is fixed. A role is title, organization and website, period,
  location, summary, achievements, technologies. An education entry is title,
  the other of institution and qualification, period, details; `titleField`
  defaults to "institution". A project card is title, summary, tags,
  technologies, links. A CV project is title, year, summary, technologies. A
  career period is label, period, focus, projects. Style may place a period or
  year beside its entry.
- A list block wraps its entries in one list element. An entry or card rendered
  on its own has no such wrapper.
- An entry works outside its list: it needs no list parent, sibling or CV model.
- Blocks receive content only through props. They accept no URL or source id and
  do not report where content came from.

### Evidence records

Tracked by the fixture harness, never packed. Digests carry an algorithm prefix.

~~~ts
export interface ReferenceManifestV1 {
  readonly version: 1;
  readonly id: string;
  readonly label: "deployed-site parity" | "pinned reference parity";
  readonly revision: string;
  readonly workflowRun?: { readonly id: string; readonly attempt: number };
  readonly imageDigest: string;
  readonly buildImageDigest?: string;
  readonly templateCommit: string;
  readonly overlayDigest: string;
  readonly gaps: readonly string[];
}
export interface SnapshotRecordV1 {
  readonly version: 1;
  readonly id: string;
  readonly inputs: readonly {
    readonly name: string; readonly sourceUrl: string;
    readonly digest: string; readonly capturedAt: string;
  }[];
}
export interface SnapshotUseV1 {
  readonly caseId: string;
  readonly runId: string;
  readonly snapshotId: string;
  readonly host: "reference" | "portfolio";
  readonly inputName: string;
  readonly observedDigest: string;
}
export interface ExpectedCaseV1 {
  readonly id: string;
  readonly contract: "legacy" | "canonical";
  readonly referenceId?: string;
  readonly snapshotId: string;
  readonly start: {
    readonly url: string; readonly now: string; readonly timeZone: string;
    readonly locale: string; readonly viewport: string; readonly session: string;
  };
  readonly checkpoints: readonly {
    readonly action: string;
    readonly projectIds: readonly string[];
    readonly visibleCount: number;
    readonly totalCount: number;
    readonly choiceCounts: Readonly<Record<string, number>>;
    readonly choiceFoundCounts?: Readonly<Record<string, number>>;
    readonly displayed: Readonly<Record<string, string>>;
    readonly effective: Readonly<Record<string, string>>;
    readonly disabledControls: readonly string[];
    readonly emptyState: boolean;
    readonly resultsText: string;
    readonly gridVisible: boolean;
    readonly pageHeading?: string;
    readonly categorySummary?: string;
    readonly backToFiltersVisible?: boolean;
    readonly historyLength?: number;
    readonly documentToken?: string;
    readonly integrationMountToken?: string;
    readonly pendingWriteAtMs?: number;
    readonly visibleSection?: string;
    readonly scroll?: {
      readonly target: string;
      readonly offsetPx: number;
      readonly targetInViewport: boolean;
    };
    readonly focusedElement?: string;
    readonly url: string;
    readonly writes: readonly { readonly method: "push" | "replace"; readonly atMs: number }[];
  }[];
}
export interface OutlineNodeV1 {
  readonly kind: "section" | "list" | "entry" | "heading" | "text" | "link" | "image" | "other";
  readonly id?: string;
  readonly part?: string;
  readonly level?: number;
  readonly text?: string;
  readonly href?: string;
  readonly children?: readonly OutlineNodeV1[];
}
export interface ApprovedOrderV1 {
  readonly entryKind: string;
  readonly referenceParts: readonly string[];
  readonly packageParts: readonly string[];
}
export interface CompositionCaseV1 {
  readonly version: 1;
  readonly id: string;
  readonly host: "reference" | "portfolio" | "client";
  readonly referenceId?: string;
  readonly approvedOrders?: readonly ApprovedOrderV1[];
  readonly runs: readonly {
    readonly id: string;
    readonly source: "snapshot" | "bundled" | "http" | "code";
    readonly inputs: readonly { readonly name: string; readonly digest: string }[];
    readonly payloadRequests: number;
    readonly state: "page" | "fallback" | "error";
    readonly noticeVisible: boolean;
    readonly errorCode?: string;
    readonly causeRetained?: boolean;
    readonly packageImports?: readonly string[];
    readonly issues: readonly { readonly code: string; readonly path: readonly (string | number)[] }[];
    readonly outline: readonly OutlineNodeV1[];
  }[];
}
export interface GateRecordV1 {
  readonly version: 1;
  readonly referenceId: string;
  readonly snapshotIds: readonly string[];
  readonly snapshotUses: readonly SnapshotUseV1[];
  readonly tarballDigest: string;
  readonly importGraphEvidence: readonly string[];
  readonly items: readonly {
    readonly id: string; readonly expected: string; readonly actual: string;
    readonly result: "pass" | "fail" | "skipped" | "inconclusive";
  }[];
}
~~~

The composition cases use `CompositionCaseV1`. An outline is a tree in document
order that lists all rendered text:

- Every element directly inside the page root is a node: a `section`, or `other`
  when it is anything else.
- Every section, list and entry element is a node even when it has no content. An
  omitted section has no node, so an empty wrapper never equals an omission.
- A section's `id` is its element id. A reference section without one gets a key
  in the frozen record, matched by position. An entry's `id` is its item id. A
  `part` names the field an entry's content came from.
- A link or image is listed by its accessible name. Content hidden from
  assistive technology adds no text, but a section, list or entry around it is
  still a node.

Expected and observed trees must be equal, including nesting and order.

Run the reference and the Portfolio fixture from fresh browser contexts
against the same recorded public or synthetic inputs. Disable or clear caches
that can bypass the snapshot. Record the digest of each input response
actually consumed, with its host, case, run, input name and snapshot ID. An
input consumed by the case passes only if its observed digest matches that
snapshot entry in both hosts. A missing observation, a stale response or a
fallthrough to live data fails the case and names the host and input.

Freeze two sets of expectations. Use this comparison for every gate and
full-parity run.

| What is scored | Pass criteria |
| --- | --- |
| Legacy-visible behavior | L1–L5 and the reference halves of B, G and N match the recorded controls, enabled states, labels, counts, effective selection, result order, and rendered or navigation state at the corresponding checkpoints. Use the actual reference destination as the input for link parity. Start from the original legacy URL in a fresh session to verify reference defaults. |
| History behavior carried over | Capture every L6 reference URL and write, including any normalization on arrival. Compare the method, debounce timing and lack of an added history entry for Portfolio facet and card-tag replacements with the reference where those actions are carried over. Compare restored visible state at the corresponding Back and Forward checkpoints. Record harness setup separately. |
| Canonical URL and history | Score the fixture URL and complete write trace against the independent cases below. Legacy search and Updated leave the reference URL unchanged. Their effective actions in the fixture write canonical state. Initial load, reload and traversal in the fixture write nothing, even if the reference normalizes a URL on arrival. After a canonical write, reload checks the committed canonical state. A legacy URL or trace difference required by these cases passes when the fixture matches the canonical expectation. |

A missing checkpoint or any mismatch fails its case. In a gate record, anything
other than `pass` fails the gate.

## Fixed acceptance cases

These come from the reviewed plan of 2026-12-29. Case ids are stable. Unless a
row says otherwise, loading or reloading a URL causes zero writes, and the clock
is `2025-08-15T12:00:00Z`, `UTC`, `en-US`.

### Legacy observations to record from the reference

- **L1** Entry points: no `filter`, `most-recent`, `all`, `all-tags`,
  `category-<name>`, a bare category, `<Category>-<Subcategory>`, `tag-<slug>`;
  also mixed case, an encoded label, an unknown category, tag and subcategory,
  and `all-dates` if reachable. Include a parent with projects in two
  subcategories and an untagged project.
- **L2** Real links: a Home category, a Home technology with a subcategory, one
  that falls back to a tag, and a linked CV technology. Compare click, direct
  load and reload. The base path occurs exactly once.
- **L3** Card tag buttons: select in place from a category, toggle off, and the
  disabled button during search with zero writes.
- **L4** Single selection and search: replace and toggle selections; search for
  a project outside the category and outside the tag; change Tags while search
  is active and clear search to verify the new selection. Record disabled
  controls and found-of-total labels, including a zero-result query.
- **L5** Dates: missing filter, `all`, a category, a subcategory, a named tag and
  `all-tags`, each with a non-default range, a facet change, a search started
  and cleared, and a new date. Include no eligible recent project.
- **L6** History: URL, write count, method and timing for every action, and Back
  and Forward between two old URLs in one document.

### Portfolio URL cases

Catalog in descending last-modified order, all within Most Recent in 2025:
`canvas` (Z Canvas, Frontend/React, ui, July 20), `charts` (M Charts,
Frontend/Vue, data, July 15), `plain` (B Plain, Backend/Tools, untagged,
July 10), `portal` (A Portal, Backend/API, data and ui, July 5). Assert the
listed order, visible count, and total of four. Use dates as the default sort.
Query pairs shown below name decoded values. The serializer's owned-key order
and preservation of unowned pairs apply independently.

| Case | Start or action | Expected |
| --- | --- | --- |
| U1 | `filter=Frontend-React`; and `filter=category-frontend` | `[canvas]`, React active; and `[canvas, charts]`, Frontend active |
| U2 | `filter=all-tags`, then Updated → Most Recent | All Time, `[canvas, charts, portal]`, any tagged active, Tags shows `All (3)`. The clean view also shows `All (3)` and includes `plain`. One immediate replace to `tagged=true&updated=most-recent` with no `filter`. Reload restores Most Recent, any tagged and the same ordered IDs. |
| U3 | Each of `filter=unlisted` and `filter=Unlisted-React`, then Updated → Most Recent | All Time, `[]`, `No Projects Found`, no grid and no reserved id offered as a choice. One immediate replace to `categoryIds=__portfolio_missing_category__&updated=most-recent` with no `filter`. Direct canonical load and reload restore Most Recent and the same empty presentation with zero writes. |
| U4 | `filter=tag-ui&tags=data` | `[charts, portal]`, Data only |
| U5 | `filter=tag-ui&categoryIds=frontend` | `[canvas]`, Frontend and UI |
| U6 | `filter=Frontend-React&categoryIds=backend` | `[plain, portal]`, Backend only |
| U7 | `filter=category-frontend&subcategoryIds=frontend%2Fvue` | `[charts]`, Vue only |
| U8 | `filter=tag-ui&tags=`; and `filter=tag-ui&tagged=false` | all four, no tag active, in both |
| U9 | `filter=all-tags&tagged=true&tags=ui` | `[canvas, portal]`, UI |
| U10 | `filter=category-frontend&categoryIds=missing` | all four, no category active |
| U11 | `categoryIds=frontend&subcategoryIds=frontend%2Freact&tags=ui` | `[canvas]`, all three active |
| U12 | `tags=ui&tags=data`, then Data | `[canvas, charts, portal]`, both summarized; then `[charts, portal]`, Data only, one replace after the delay, restored by reload |
| U13 | `categoryIds=frontend&tags=ui`, then Data | `[canvas]`, both summarized; then `[charts, portal]`, Data only, one replace with no category |
| U14 | a second catalog with a new multiword tag on one project, opened by its `tag-…` link; then the tag removed | that project alone on load and reload; then no projects; same package and adapter code |
| U15 | `filter=Frontend-Unlisted`, then Updated → Most Recent | All Time, `[]`, `Projects: 0` above an empty grid and no reserved id offered as a choice. One immediate replace to `subcategoryIds=__portfolio_missing_subcategory__&updated=most-recent` with no `filter`. Direct canonical load and reload restore Most Recent and the same empty presentation with zero writes. |
| U16 | clean, then manually load `sort=title` and `sort=invalid` separately | Default `[canvas, charts, plain, portal]`. Title gives `[portal, plain, charts, canvas]`. Invalid gives the default order. No sort control and zero writes for any load or reload. |

### Portfolio date cases

Two Frontend projects in title order: `current` (2025-07-01) and `older`
(2024-12-01).

| Case | Start or action | Expected |
| --- | --- | --- |
| D1 | clean view, `updated` missing or invalid | Most Recent, `[current]` |
| D2 | Frontend active, no `updated` | All Time, `[current, older]` |
| D3 | clean view, choose All Time | writes `updated=all-dates`; reload gives both |
| D4 | Frontend active, choose Most Recent | writes `updated=most-recent`; reload gives `[current]` |
| D5 | load Frontend, `search=older`, `updated=most-recent`; then clear search | `[older]`, All Time shown, Updated disabled, zero writes; then one delayed replace without `search` and `updated`, `[current, older]`, Updated enabled |

### Date and catalog-statistics boundaries

Each row uses its own catalog and is checked in All Time where a filter could
hide the result.

| Case | Input | Expected from the inspected source |
| --- | --- | --- |
| B1 | Most Recent: 1 ms before, at, and 1 ms after `2025-02-15T00:00:00Z` | excluded, included, included |
| B2 | Recent badge: the same offsets around `2025-02-16T12:00:00Z` | In All Time, badges are absent, absent, present. Separately select Most Recent and require the exact-cutoff record to remain visible with no badge. |
| B3 | Recently updated: the same offsets around `2025-02-15T12:00:00Z` | Contributions are 0, 1, 1, for a count of 2. Separately verify that Most Recent includes all three IDs. Search to hide the exact-cutoff record and require the count to remain 2. |
| B4 | Age: `6 days 23:59:59` and `7 days` | `6 days ago`, `1 week ago` |
| B5 | an undated record and an older record; no eligible recent record | ranges containing the undated record, and the fallback control and ids, as recorded |
| B6 | four projects sharing one tag, in three nonempty subcategories under two parents | Total = 4 and Technologies = 3. Search to one result and require the same figures. |
| B7 | projects aged 182 and 183 days plus one undated | Average Age = `1y` at exactly 182.5 days, including after a search shows only the younger dated project. Move the older date 1 ms closer to the clock and expect `0y`. With all dates missing expect `0y`. |

### Client cases

Input order `[exhibit, atlas, journal]`, default title sort: `atlas` (Atlas
Identity; Studio; branding), `journal` (Book Journal; Publishing; editorial;
updated 2024-01-01), `exhibit` (Civic Exhibit; Studio; branding, editorial).
Total is three.

| Case | Input or action | Expected |
| --- | --- | --- |
| C1 | default, and after clear all | `[atlas, journal, exhibit]` |
| C2 | Branding | `[atlas, exhibit]` |
| C3 | Editorial | `[journal, exhibit]` |
| C4 | both as repeated `tags` | `[atlas, journal, exhibit]` |
| C5 | Studio and Editorial | `[exhibit]` |
| C6 | Studio with both tags, then choose Editorial | `[atlas, exhibit]`; then one push, `[exhibit]`, Studio kept, restored by reload |
| C7 | clear the tag from C5 | `[atlas, exhibit]`, Studio kept |
| C8 | Studio, search `journal` | `[]`, empty state, Studio kept |
| C9 | clear the search from C8 | `[atlas, exhibit]` |
| C10 | search `journal`, no category | `[journal]` |
| C11 | Editorial with `updated=most-recent` | `[journal, exhibit]`, no Updated control, `updated` untouched |
| C12 | base path `/studio-demo/`, path `/case-studies`, `branding` renamed `identity`, opened at `/studio-demo/case-studies?tags=identity` | the ids of C2, same tarball, generic policy |
| C13 | In the isolated production install, click a linked role tag from each of `/client-demo/` and `/client-demo/about`, then direct-load and reload the destination | The public default anchor has exactly `/client-demo/work?tags=branding` as its href and each path reaches that URL, with the base path appearing once. The script and stylesheet load. Each arrival selects Branding and shows `[atlas, exhibit]`, 2 of 3, with zero filter navigation writes. An unlinked role tag is text without an anchor or navigation. |
| C14 | In the same production install, follow an external link and a local fragment from the public default anchor renderer | The external anchor keeps the exact supplied href and reaches it with a stubbed response. Start the fragment check with an empty hash. The fragment anchor keeps the exact supplied href, sets that hash, and makes the expected element the browser's fragment target while keeping the path, query and document. Any base-path prefix on either href fails. |

### Composition and data-source cases

The client owns one payload, `client-site.json`: its records in its own shape,
and a `layout` in the package's format. One client mapping turns the records
into page content and passes `layout` through unchanged. The page is
`/client-demo/profile`, rendered by `ComposedPage` inside the client's own main
element.

Expected outline. This is all the text on the page, in document order:

| # | Section | Kind and items | Text |
| --- | --- | --- | --- |
| 1 | `intro`, no heading | `hero` | level 1 `Mira Vale`; `Identity and editorial design.` |
| 2 | `now`, level 2 `Now` | `roles` [`lead`] | level 3 `Lead Designer`; `Studio North`; `2021 – Present`; `branding`, a link to `/client-demo/work?tags=branding`; `research` |
| 3 | `selected`, level 2 `Selected work` | `projects` [`exhibit`, `atlas`] | level 3 `Civic Exhibit`; `Wayfinding for a public gallery.`; `branding`; `editorial`; `View exhibit`, a link to `https://example.test/exhibit`; level 3 `Atlas Identity`; `Identity system for a map publisher.`; `branding`; `View identity`, a link to `https://example.test/atlas` |
| 4 | `training`, level 2 `Training` | `education` [`mdes`] | level 3 `Harbor School of Design`; `MDes, Communication Design`; `2016–2018` |
| 5 | `earlier`, level 2 `Earlier` | `roles` [`independent`] | level 3 `Independent Designer`; `Self-employed`; `2018 – 2021` |
| 6 | `also`, level 2 `Also` | `projects` [`journal`] | level 3 `Book Journal`; `Layouts for a quarterly journal.`; `editorial`; `View journal`, a link to `https://example.test/journal` |

| Case | Host and input | Pass criteria |
| --- | --- | --- |
| M1 | Portfolio, frozen `portfolioData.json`, `projects.json` and `cvData.json` | The whole Home and CV page content matches the reference under the rules below, from the package's default pages and blocks. |
| M2 | client, payload bundled with the site | The page has exactly the expected outline. No request for the payload is made. |
| M3 | client, the same payload bytes over HTTP | The page has exactly the expected outline. The observed response checksum equals the bundled file's. |
| M4 | client over HTTP, with `Civic Exhibit` changed to `Civic Exhibition` in the served payload only | The HTTP page shows the new title in the same place and is otherwise unchanged. The bundled page still shows `Civic Exhibit`. |
| M5 | client over HTTP, with only `layout` changed in the served payload: `training` moved before `selected`, `atlas` listed before `exhibit`, `also` removed | Order is `intro`, `now`, `training`, `selected` with `Atlas Identity` then `Civic Exhibit`, `earlier`. `Book Journal` and the heading `Also` are absent, with no gap or empty element. Everything else equals M2. |
| M6 | client over HTTP, one run per invalid payload in the table below | No part of the invalid page renders. The bundled page renders with the client's visible notice, and the retained error holds the listed code and the path of the problem. |
| M7 | client, the M2 payload with `layout` ignored and the same page arranged in code | The page has the expected sections, ids, headings, text, links and order. Each entry and card sits directly in its section, with no `list` node. The fixture imports and renders `Hero`, `RoleEntry`, `EducationEntry` and `ProjectCard` from the installed "./blocks" entry. The route uses none of `RoleTimeline`, `EducationList`, `RecentProjects` and `ComposedPage`, and has no copied block markup. |
| M8 | client over HTTP, one run each: 404, no response before the client's timeout, a body that is not JSON, a record the client's own validator rejects, a project link of `//example.test` | The bundled page renders with the notice, and the error is retained. A further 404 run with no fallback, and one with an invalid fallback, show the client's error state and no page content. |
| M9 | client, one bundled payload per valid variation in the list below | Each page has exactly its recorded outline and no notice. |
| M10 | client over HTTP through the package's source functions, one run each: the M2 payload, a 404, and the `gallery` payload from M6 | See the source-function rules below. |
| M11 | client over HTTP, a valid payload whose `lead` summary names the rich-text slot `missing-bio`, which the client does not supply | The payload loads and passes validation. The client shows its error state with zero page sections and no fallback notice. The retained error is "view.validation_failed" with issue "view.unknown_rich_text_slot" at the summary's slot id. |

**M1 comparison.** Compare all page content except the site header and footer,
which S24 covers. Compare section ids or keys, the entries in each section, and
all content in the reference's order. `list` nodes are recorded but not compared
in M1, because the reference does not always wrap its entries. An empty section,
list or entry node that the reference lacks fails.

Only these orders within an entry may differ. They are frozen in
`approvedOrders` before the Portfolio fixture is scored:

| Entry | Reference order | Package order |
| --- | --- | --- |
| role | period, location, title, organization, website, summary, achievements, technologies | title, organization, website, period, location, summary, achievements, technologies |
| Home project card | title, link, summary, tags | title, summary, tags, link |
| CV project | year, title, summary, technologies | title, year, summary, technologies |
| career period | period, label, focus, projects | label, period, focus, projects |

A part an entry does not have is skipped; the rest keep the listed order. The
comparator applies an order only to the entry kind that names it, and only when
the reference has exactly the listed reference order. It never sorts parts to
make them match. Any other missing, extra or moved item fails. Adding an order
needs the owner's approval and a new expected record.

Record heading levels from both; a level difference is listed for the owner's
approval and fails until approved. Portfolio's mapping passes the first three
tags to each Home card, as the reference shows, and sets `titleField` to
"qualification" for education.

| M6 run | Issue code |
| --- | --- |
| layout without a version, and with version 2 | "view.unsupported_version" |
| kind `gallery` | "view.unknown_section" |
| item id not in the content | "view.unknown_item" |
| one item listed twice in a section | "view.duplicate_item" |
| repeated section id | "view.duplicate_id" |
| section id `my section` | "view.invalid_section_id" |
| kind whose content is absent | "view.missing_content" |
| two heroes | "view.duplicate_hero" |
| hero in second place | "view.misplaced_hero" |
| empty item list, and empty section list | "view.empty_selection" |
| added `className` | "view.unknown_field" |
| content with categories that omit a card's category | "view.unknown_category" |

**M10 source functions.** The client imports `defineSource`, `resolveSource` and
`composedPageViewModelV1Contract` from the installed root entry. Its provider only
fetches and parses the payload. Validation, projection order and fallback come
from the package; no client loader or fallback logic runs. The declared fallback
is the bundled payload's mapped model.

- The M2 payload resolves as "ready", and its data renders exactly the expected
  outline without a notice.
- The 404 resolves as "fallback" with error "source.failed", and the provider's
  own error is retained as its cause.
- The `gallery` payload resolves as "fallback" with error "source.failed", and
  its issues hold "view.unknown_section" with the section's path.
- Both fallbacks have passed package validation and render the bundled page with
  the notice.

**M9 variations.** `itemIds` omitted; an empty roles list, which leaves no heading
or element; one card in two sections; a section without a heading; no hero, with
the client's own level 1 heading; selected and reordered achievements, badges and
chips; education titled by qualification; every section kind once; a
summary from a rich-text slot the client supplies; and a
`sectionIdPrefix`, with a fragment link that reaches its section.

M2-M11 use the isolated production install and the gate's tarball. M2-M5 and M7
run on direct load and reload, and show no notice; a notice in M3-M5 fails the
run. Across M2-M6 only the client's source setting and the served payload change;
the checksums of its page and mapping source files stay the same. M7 and
M10 are separate routes in the same build. M11 uses the page of M3.

### History cases

Every case records port calls, resulting pushes and replaces, URL, history
length, controls, counts and ids. Back and Forward cases keep one document, one
mounted controller, one recorder and one clock, proved by tokens.

| Case | Host | Steps | Expected |
| --- | --- | --- | --- |
| H1 | Portfolio | A is `/projects?filter=Frontend-React&campaign=cv&campaign=demo#results`; B is the same with `categoryIds=frontend`. From B choose Data. | zero writes at 199 ms, one replace at 200 ms, `tags=data`, both campaigns in order, same fragment and length, `[charts, portal]` |
| H2 | Portfolio | after H1, search `plain` and wait | one replace, `tags=data&search=plain`, `[plain]`, restored by reload |
| H3 | Portfolio | after H1 in a fresh run, search `plain`, prove a write is pending, go Back before the write, flush beyond its deadline, go Forward | exact A URL, `[canvas]` and 1 of 4. Exact committed Data B URL, `[charts, portal]` and 2 of 4. Zero port and browser writes on both traversals and after the flush. |
| H4 | Portfolio | choose a facet, then a date before the delay ends | one replace holding both; nothing at the old deadline |
| H5 | client | A is `/client-demo/work?tags=branding&campaign=cv&campaign=demo#results`. Choose Editorial. | one push, `tags=editorial`, same campaigns and fragment |
| H6 | client | after H5, search `book` and wait | one replace, `search=book`, `[journal]`, same length |
| H7 | client | after H5 in a fresh run, search `book`, prove a write is pending, go Back before the write, flush beyond its deadline, go Forward | exact Branding A URL, `[atlas, exhibit]` and 2 of 3. Exact Editorial B URL, `[journal, exhibit]` and 2 of 3. Zero port and browser writes on both traversals and after the flush. |
| H8 | client | after H5, clear all twice | one push with no tag or search, all three; then nothing |

### Gate cases

| Case | Catalog | Slice 2 must show |
| --- | --- | --- |
| G1 | Frontend/React `fe-react`, Tooling/React `tools-react`, both recent | Load `filter=Frontend-React` with All Time shown, Frontend/React selected, and `[fe-react]`, 1 of 2. Choose Updated → Most Recent. Exactly one immediate replace holds decoded `subcategoryIds=frontend/react` and `updated=most-recent`, with no `filter` or category key. Reload keeps the child, date and IDs with zero writes. Direct-load the encoded `tooling/react` child without a category key and require `[tools-react]`, 1 of 2, and zero writes. |
| G2 | `recent` (2025-07-01) tagged `CI CD`, `older` (2024-12-01) tagged `CI-CD` | Load `filter=tag-ci-cd` with All Time and `[recent, older]` in last-modified order. Choose Updated → Most Recent. Exactly one immediate replace holds both decoded `tags` values as repeated keys and `updated=most-recent`, with no `filter`. Most Recent stays displayed, effective All Time gives `[recent, older]`, 2 of 2, after the action and reload, with zero reload writes. Direct-load `tagged=true&updated=most-recent` and require `[recent]`, 1 of 2, with zero writes. |
| G3 | the four-project catalog | With Frontend active, press the Data button on `charts`. Same document, Data alone, `[charts, portal]`, 2 of 4, one replace to `tags=data` at 200 ms and no new entry. Direct load and reload agree with zero writes. Press the active button again. One delayed replace restores clean selection and all four. With search `charts` active, the Data button is visible and disabled, with zero writes or changes. Also pass G3 search below. |
| G4 | H1-H3 and H5-H7 | Pass the positive delayed write and the Back/timer-flush/Forward run in both hosts. Separate harness setup from filter writes. Prove the write was pending before Back, and keep the same document, mounted integration, recorder and clock. A reset, remount, missing timer evidence, or surviving stale write fails. |

**G3 search.** Start with Frontend, search `plain`, and wait for one delayed
replace. Require `[plain]`, 1 of 4, with Frontend `(0 of 2)`, Backend
`(1 of 2)`, React `(0 of 1)` and Tools `(1 of 1)`. S22 found that the reference
shows 0 found for every choice during a search; the owner kept these counts. Categories, Technologies, Updated and card tags are disabled
and cause zero writes. Tags stays enabled. Choose Data in Tags. Require one
replace at 200 ms containing both `tags=data` and `search=plain`, Data alone
stored and shown, and `[plain]` unchanged. Clear search. Require one replace
at 200 ms to `tags=data`, `[charts, portal]`, and the controls enabled again.

### Projects heading and results navigation

For each scroll activation, record the target, scroll offset of its scroll
container, and whether the target intersects the viewport before and after the
action. Use the same recorded viewport in the reference and fixture. Arrange
the initial position so the source is actionable and the target is entirely
outside the viewport. An already-visible target or a missing measurement
fails the setup. Compare focus with the reference after scrolling settles.

| Case | Action | Pass criteria |
| --- | --- | --- |
| N1 | Load the four-project catalog in the default view and with Frontend selected | Top heading and category-summary subtitle match the exact reference strings for both views. Capture the results heading and grid separately. |
| N2 | From the filters, make an effective change with each dropdown and Updated in separate runs | The scroll offset changes and the results section enters the viewport in the same document, with reference focus and no history calls beyond the filter action's expected write. In a separate no-op run with results offscreen, re-selecting the current dropdown option leaves the offset unchanged and causes zero writes. |
| N3 | Use Back to Filters from a nonempty result and compare both unmatched views in U3 and U15 | Match the captured control visibility in each state. Where visible, start with the filters offscreen and activate Back to Filters by pointer and keyboard in separate runs. Each activation must change the scroll offset and bring filters into view with reference focus, the same document and zero writes. |

## Error semantics

Each module exports one typed error class with a stable code union. Errors carry
message, optional safe cause, ordered issues, and applicable source, route, or
path context. Messages are not machine contracts. No error includes a rejected
raw value, credential, request header, function source, or private provider
configuration.

### Root: ValidationError and ResolutionError

| Code | Raised when | Retryable | Caller action |
| --- | --- | --- | --- |
| "view.validation_failed" | A package model or direct renderer boundary rejects | No | Correct the projection or direct model |
| "consumer.validation_failed" | The raw validator rejects | No | Correct source data or consumer validator |
| "consumer.validator_threw" | The raw validator throws | No | Fix the validator implementation |
| "projection.failed" | Projection throws | No | Fix the projection |
| "fallback.invalid" | An explicit fallback fails package validation | No | Correct or remove the fallback |
| "source.failed" | Provider resolution fails | Provider-defined | Inspect safe cause and provider policy |
| "sources.failed" | One or more ordered declarations fail | Mixed | Inspect child errors; composition did not run |
| "source.refresh_unavailable" | Refresh is requested without an explicit capability | No | Supply one or remove refresh UI |

Issue codes added by the composable UI, all reported through
"view.validation_failed" with a path:

| Issue code | Raised when |
| --- | --- |
| "view.invalid_link" | an href fails the link rule (existing code, wider rule) |
| "view.invalid_image" | a badge image is not an http, https or root-relative URL |
| "view.invalid_instant" | an updated value is not an ISO date or an ISO instant with offset |
| "view.unknown_subcategory" | a project names an undeclared subcategory |
| "view.unknown_tag" | a tag link's label is not in the list it belongs to |
| "view.duplicate_tag_link" | two links name the same label |
| "view.unknown_date_choice" | a date choice id is not a known range |
| "view.unknown_section" | a layout section's kind is not a known kind |
| "view.missing_content" | a section names a kind whose content is not supplied |
| "view.unknown_item" | an item id is not in the section's content |
| "view.duplicate_item" | a section lists one item twice |
| "view.empty_selection" | a section's item list, or the section list, is empty |
| "view.duplicate_hero" | a layout has more than one hero |
| "view.misplaced_hero" | a layout's hero is not its first section |
| "view.invalid_section_id" | a section id has a character other than a lowercase letter, digit or hyphen |
| "view.unknown_rich_text_slot" | content the composed page renders names a slot the host did not supply |
| "view.invalid_policy" | a policy names an unknown id, its reserved ids are not distinct from real choices or each other, or it enables dates without a clock |

A missing or unsupported layout version reports the existing
"view.unsupported_version". A repeated section id reports the existing "view.duplicate_id", and an extra
field such as a class name or style reports the existing "view.unknown_field".

Blocks throw nothing. They are typed, and an unsafe link renders as text.

### Builder: BuilderError

| Code | Raised when | Retryable | Caller action |
| --- | --- | --- | --- |
| "config.load_failed" | The executable module cannot be loaded | No | Correct path or module |
| "config.invalid" | Version, capability, declaration, or cross-reference validation fails | No | Correct configuration |
| "provenance.invalid" | Schema, digest, identity, inventory, or fixture binding fails | No | Deliberately recapture provenance outside normal commands |
| "recovery.required" | A recovery record names ambiguous trees | No | Adjudicate named trees before retrying |
| "lease.unavailable" | Another operation holds a required tree lease | Yes | Wait for it to finish |
| "source_set.failed" | Build-time resolution cannot produce a complete set | Mixed | Inspect ordered child errors |
| "route.invalid" | Path, navigation, source reference, or cycle is invalid | No | Correct declarations |
| "asset.invalid" | Style or asset is missing, escaping, disallowed, or colliding | No | Correct declaration or file |
| "compile.failed" | SSR or Vite compilation fails | After correction | Correct the renderer or build defect |
| "artifact.invalid" | Staged files or record fail verification | No | Correct producer; do not promote staging |
| "promotion.failed" | Promotion or rollback cannot complete | After adjudication | Inspect authoritative and recovery paths |
| "server.bind_failed" | Explicit host/port cannot bind | Yes | Select an available address |
| "server.not_found" | A contained request has no emitted file | Yes | Request a declared route or asset |
| "merge.collision" | Artifact collides with a protected path | No | Change the explicit merge plan |
| "merge.target_changed" | A protected fingerprint changes during merge | Yes | Retry against a stable target |
| "merge.failed" | Staging, capacity, write, or promotion fails | After correction | Inspect safe cause and retained state |
| "check.failed" | One or more verification gates fail | After correction | Inspect the full gate report |

### Browser: BrowserError

| Code | Raised when | Retryable | Caller action |
| --- | --- | --- | --- |
| "bootstrap.invalid" | Parse, route identity, or model version fails | No | Refuse hydration and rebuild |
| "browser.sources_failed" | The whole browser source set settles with failure | Mixed | Render caller error UI; no product renderer ran |
| "browser.hydration_failed" | React hydration, commit, or a supplied render callback fails | After correction | Keep or restore the unresolved boundary and correct the renderer |
| "preference.invalid" | A saved choice is unknown or malformed | No | Use declared default; optionally remove it |
| "preference.port_failed" | Storage, URL, or DOM port throws | Maybe | Continue with controlled defaults |
| "generation.superseded" | A newer refresh starts before this generation can publish | No | Ignore the older completion |
| "generation.disposed" | Work completes after its gate was disposed | No | Ignore completion |
| "location.port_failed" | The host's location read, write or subscribe throws | No automatic retry | Keep the shown selection; the next action writes the whole query |
| "location.legacy_failed" | The policy's old-link resolver throws | No | Fix the resolver; the URL was parsed without old keys |

### Data.Json: DataJsonAdapterError

| Code | Raised when | Retryable | Caller action |
| --- | --- | --- | --- |
| "data_json.source_unresolved" | Explicit loader cannot resolve the id | No | Correct consumer source map or id |
| "data_json.load_failed" | Data.Json reports transport or read failure | Provider-defined | Follow consumer cache/transport policy |
| "data_json.refresh_unavailable" | Refresh is requested without invalidation | No | Supply capability or disable refresh |
| "data_json.metadata_invalid" | Metadata cannot become safe public facts | No | Correct metadata mapping |

Thrown non-package values at a declared consumer or provider boundary are
wrapped once in the owning typed error with cause; package errors already
carrying an applicable code are preserved. Cancellation settles its declaration
slot and never changes diagnostic ordering. Disposal cancellation is not
reported to product UI.

## DOM, CSS, accessibility, and determinism

Every package-owned class begins "szd-portfolio-", every custom property begins
"--szd-portfolio-", every keyframe begins "szd-portfolio-", and every state
attribute begins "data-szd-portfolio-". Root classes are
"szd-portfolio-site-chrome", "szd-portfolio-cv",
"szd-portfolio-overview", "szd-portfolio-composed-page", "szd-portfolio-projects",
"szd-portfolio-version", "szd-portfolio-text-size", and
"szd-portfolio-reader-mode". The complete fixture-generated DOM and CSS
manifests become canonical once implemented.

The package promises semantic hierarchy, package-supplied roles and accessible
names, heading-level inputs, keyboard order, documented state attributes, and
owned element order. It does not promise whitespace, React-generated ids, or
consumer text. Disabled destinations render inert content. Dropdowns expose
aria-expanded; icon-only controls require names; decorative icons are hidden;
color is not the only state signal; focus is never trapped.

Date-sensitive selectors receive explicit values or clocks. No render output
depends on current locale, timezone, or repeatedly sampled time. Browser
preference restoration follows the hydration commit, so server and first client
tree use the same declared defaults.

## Compatibility and dependencies

Before 1.0.0, consumers pin exact versions. At and after 1.0.0, export paths and
names, declarations, accepted model and record versions, validator acceptance
and issue paths, error codes, resolution states, CLI syntax and exit semantics,
artifact layout, public DOM, classes, data attributes, CSS selectors, tokens,
cascade order, and delivery inputs are semver-governed.

Required root peers are React and React DOM. Exact supported peer ranges, the
Node engine range, Vite range, and Data.Json range are release inputs verified
against installed declarations and packed fixtures before the first release;
they are not inferred here. Node/Vite dependencies remain reachable only from
"./builder"; Data.Json remains reachable only from "./data-json"; browser code
remains reachable only from "./browser". No Docusaurus runtime dependency
exists anywhere in the package graph.

Nothing is published yet, so block markup and class names may change until the
first release, provided P15 and P47 hold. The first release of "./blocks" is
prerelease API, and its documentation names the supported props, slots and
tokens. `createProjectsUrlController` and `UrlStatePort` keep their signatures
and behavior. `SiteChrome` is retained.

There is no compatibility promise for the superseded view-library contract,
current Docusaurus template modules, accidental overlay routes, global Infima
selectors, or disabled Portfolio features. Consumer migration, shims,
publication, and deployment are separate work outside this contract phase.

## Not guaranteed

- The package does not verify that an external URL exists or is trustworthy.
- It does not sanitize React content supplied through a rich-text slot; the
  consumer owns that explicit trust boundary.
- It does not coordinate storage keys shared by independent applications.
- It does not author, migrate, normalize, or retain consumer product JSON.
- It does not recover an ambiguous tree automatically or claim rollback for an
  external deployment system.
- It does not promise parity with behavior explicitly excluded by the brief,
  design, or provenance manifest.

## Unresolved

- Distribution licence, npm package owner and registry access. These affect the
  release slice only (see the design's open questions).
- Exact values for the reference's exceptional transitions. S22 records
  them. A recorded difference from an expectation below changes that
  expectation before package work starts, not the reference.
