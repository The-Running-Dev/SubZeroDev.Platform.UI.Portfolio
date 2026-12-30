# Phased extraction plan

## How to execute this plan

Each slice is a fresh implementation session and ends with a runnable package.
Acceptance ids are stable; rewording does not change an id. Do not start the
next slice while a criterion in the current one is unmet. A public-interface
change requires `20-contract.md` and `90-decisions.md` to be amended before code.

The source repository remains unchanged through S8. S9 is a separate consumer
migration and requires separate authorization.

## Phase 0 — Documentation and API discovery

### S0 — Establish the allowed implementation APIs

**What to do**

Read the package contract set completely. Re-read the source locations listed
below and verify the exact installed/public APIs rather than relying on this
plan's recollection. Record `docs/allowed-apis.md` containing the exact supported
versions and signatures selected for the first release.

Required discovery:

- React: component, context, `useId`, effect/hydration, and React DOM server
  rendering APIs from the official versioned declarations/docs for both
  supported major fixtures.
- Zod: strict objects, discriminated unions, recursive schemas, error issue
  paths, and inferred input/output types.
- Data.Json: `Validator<T>`, `JsonResult<T>`, `JsonLoader`, `JsonProvider`,
  `useJson`, `useJsonLoaderContext`, `loadById`, `preload`, `invalidate`, and
  `dispose` from the exact release selected.
- Docusaurus: public Link, location/router, base URL, and color-mode APIs. A path
  containing `/lib/client/exports/` is specifically not allowed.
- Giscus React: exact prop types and SSR behavior.
- the chosen bundler's package exports, CSS export, declarations, side-effects,
  and optional-peer behavior.

The locally inspected Data.Json 0.2.0 declarations establish these currently
allowed facts, subject to re-verification: `useJson<T>(id)` accepts no validator;
`JsonProvider` accepts a caller-created loader; `useJsonLoaderContext` exposes
that loader; `JsonLoader` has `preload`, `invalidate`, and `dispose`; and
`Validator<T>` accepts `unknown` and returns an `ok` result.

**Documentation/evidence references**

- `design/00-brief.md`
- `design/10-design.md` §§ Architectural position, Module boundaries
- `design/20-contract.md` §§ Public export map, Peer dependencies
- `/Users/ben/Dropbox/Projects/SubZeroDev.Platform.UI.LandingPage/test/packed.test.ts`
- `/Users/ben/Dropbox/Projects/Docusaurus-Template/node_modules/subzerodev-data-json/dist/core/types.d.ts`
- `/Users/ben/Dropbox/Projects/Docusaurus-Template/node_modules/subzerodev-data-json/dist/react/*.d.ts`
- official package documentation for the exact versions selected

**Acceptance**

- **S0.1** `docs/allowed-apis.md` names exact versions, signatures, source links,
  and import paths for every implementation dependency/peer.
- **S0.2** It explicitly lists forbidden private/deprecated paths and APIs that
  do not exist, including a validator argument to Data.Json `useJson`.
- **S0.3** React 18 and 19, Docusaurus, Giscus, and Data.Json version ranges are
  decisions supported by fixtures or narrowed to exact tested versions.
- **S0.4** No application source has been copied and no consumer repository has
  changed.

**Anti-pattern guards**

- Do not invent a `useJson(id, validator)` overload.
- Do not import Docusaurus private paths.
- Do not infer peer ranges from the latest registry version.
- Do not treat current implementation comments as upstream API documentation.

## Phase 1 — Repository and contract scaffolding

### S1 — Create the publishable package skeleton

**What to implement**

Create the TypeScript/React library, deliberate export map, test harness,
declaration build, CSS exports, files allowlist, license/readme, and packed
consumer fixtures. Copy the packed-artifact verification pattern from the
LandingPage test, adapting paths rather than copying its Node/Vite architecture.
Add import-graph checks before feature code exists.

**References**

- `design/20-contract.md` §§ Package identity, Public export map, Peer dependencies
- LandingPage `package.json`, `tsconfig.json`, `test/packed.test.ts`
- `docs/allowed-apis.md` produced by S0

**Acceptance**

- **S1.1** Root, browser, data-json, docusaurus, giscus, and two CSS exports
  resolve from a packed tarball; unimplemented optional exports may expose typed
  placeholders that throw only when invoked, never during import.
- **S1.2** Root imports and bundles with only required peers installed.
- **S1.3** Import-graph tests enforce P1 and P3.
- **S1.4** `npm pack --dry-run` contains only intended runtime files,
  declarations, CSS, license, and readme.
- **S1.5** No npm publish occurs.

**Anti-pattern guards**

- No wildcard subpath exports.
- No source-directory deep imports in tests.
- No JavaScript entrypoint auto-imports CSS.
- No generated consumer content in fixtures outside explicit test data.

## Phase 2 — Contracts, models, and deterministic selectors

### S2 — Implement public validation and error contracts

**What to implement**

Implement the shared result/error types and all strict version-1 view-model
schemas. Use the current component models and authored YAML only as behavior
evidence; do not copy their drifted shapes wholesale. Separate serialized icon
keys from resolved React icons and exclude every admin/sync field.

For each model, create one minimal valid fixture, one representative complete
fixture, and a table of rejection branches. Copy the validator-result convention
from Data.Json/LandingPage (`unknown` in, discriminated result out), while using
the public error model defined here.

**References**

- `design/10-design.md` §§ Entities, Closed extraction inventory
- `design/20-contract.md` §§ Public model layers, Error contract, P4–P8
- Docusaurus source models/schemas identified in `10-design.md` evidence
- LandingPage `src/data.ts` strict versioned-validator pattern

**Acceptance**

- **S2.1** Every `*ViewModelV1` and schema/validator/helper is exported exactly
  as contracted.
- **S2.2** Unknown fields and unsupported versions reject at every model root.
- **S2.3** Every validator has positive and branch-complete negative tests.
- **S2.4** Error codes, issue order, cause preservation, and redaction are tested.
- **S2.5** Export/API snapshots contain no consumer raw, FontAwesome, admin,
  Docusaurus, Giscus, or Data.Json type.

**Anti-pattern guards**

- No `any` at public boundaries.
- No validator accepts an already asserted model instead of `unknown`.
- No source id, feature flag, cache policy, route default, plugin name, or
  credential enters a view model.
- No Zod default silently invents consumer copy or URLs.

### S3 — Implement deterministic selectors

**What to implement**

Copy the useful algorithms—not their consumer hooks—from CV period sorting,
Portfolio technology flattening, Projects processor helpers/search calculations,
Badges placeholder substitution, and theme selection. Normalize invalid date
handling explicitly. Accept a clock and caller formatter wherever output can
vary with time or locale.

**References**

- Docusaurus `src/components/CV/CVTimeline.tsx`
- `src/components/Portfolio/hooks/*`
- `src/components/Projects/hooks/useProcessor.ts`
- `src/components/Projects/utils/*`
- `src/hooks/{usePortfolio,useProjects}.ts`
- `src/components/Badges/Badges.tsx`
- `src/components/ThemeSwitcher/themes.ts`
- `design/20-contract.md` §§ SSR, hydration, and determinism; P11, P14

**Acceptance**

- **S3.1** Selectors are pure and deterministic under a fixed clock.
- **S3.2** Date/null/empty/recursive technology fixtures cover the shapes the
  current source validators accept.
- **S3.3** Link eligibility returns inert/no destination without a consumer
  capability and never creates `/projects`.
- **S3.4** Consumer arrays/objects are not mutated.
- **S3.5** Search/filter failure cases return typed validation/processing errors,
  not console output.

**Anti-pattern guards**

- No hook, DOM global, implicit locale, generated data, or feature flag in
  selectors.
- No current-date version generation.
- No fuzzy schema widening through casts.

## Phase 3 — Pure renderers and governed CSS

### S4 — Land low-coupling renderers

**What to implement**

Implement Badges, VersionDisplay, NavBarLinks/GitHubLinks, GitHubInfo, and the
controlled ThemeSwitcher first. Move current inline styles into namespaced CSS.
Use icon/link/label slots rather than framework or branding dependencies.

**References**

- current component files listed in `design/10-design.md` inventory
- `design/20-contract.md` §§ Renderer safety, DOM, CSS, Accessibility
- current Badges schema tests as the only existing positive/negative component
  validator pattern

**Acceptance**

- **S4.1** Each renderer passes minimal, complete, empty, and invalid-boundary
  fixtures.
- **S4.2** No generated data, feature config, current path, clock, or optional
  peer is imported.
- **S4.3** Dropdown/menu keyboard and accessibility tests pass.
- **S4.4** DOM and CSS manifests contain only package-prefixed owned names.
- **S4.5** GitHubLinks delegates NavBarLinks and emits no second CSS dialect.

**Anti-pattern guards**

- No hard-coded setup/product copy.
- No FontAwesome type in models.
- No external-link sprite id owned by Docusaurus.
- No fallback `v1.0.0` or current date.

### S5 — Land CV, Portfolio, and viewer-only Projects

**What to implement**

Copy the presentational structure from the current source into pure renderers,
then replace every consumer/framework edge with explicit props or selectors.
For Projects, start from the non-admin filter/results seam and copy no admin
facade. Build package CSS from the visual behavior while rewriting every class,
token, and keyframe to the governed namespace.

**References**

- Docusaurus CV `CV.tsx`, `CVTimeline.tsx`, `TechTags.tsx`
- Portfolio `Portfolio.tsx` and `components/*`
- Projects `components/*`, `hooks/useProcessor.ts`, and `utils/*`
- `design/10-design.md` renderer composition sections
- `design/20-contract.md` P10–P18

**Acceptance**

- **S5.1** CV ordinary strings are escaped; explicit rich-text slots are the
  only raw-render seam and injection tests prove the default safe.
- **S5.2** Portfolio and CV emit no cross-route anchor without an explicit
  consumer link result.
- **S5.3** Projects public exports contain no admin/edit/auth/API/storage type or
  import.
- **S5.4** Two instances of every renderer have no id collision.
- **S5.5** SSR under React 18 and 19 produces deterministic markup and hydrates
  without warnings.
- **S5.6** CSS parser and rendered-DOM namespace tests cover every selector and
  class, including additions.
- **S5.7** Accessibility checks pass for representative empty, complete, and
  interactive states.

**Anti-pattern guards**

- Do not copy `Projects`, `ProjectsManager`, or current `ProjectsDisplay` whole.
- Do not import `@theme/Heading` or `@docusaurus/Link`.
- Do not emit generic host classes or raw Infima dependencies.
- Do not retain `DebugInfo` or console logging in production render paths.

## Phase 4 — Optional runtime integrations

### S6 — Implement browser controllers

**What to implement**

Move URL query synchronization, search persistence, scrolling, stylesheet
application, and storage behind injected browser ports/effects. Preserve useful
behavior from the source hooks but make initial state explicit and hydration-safe.

**References**

- Docusaurus Projects `hooks/{useSearch,useScrollRefs,useUrlFilter}.ts`
- `src/components/ThemeSwitcher/ThemeSwitcher.tsx`
- `src/hooks/useThemeInitialization.ts`
- `design/20-contract.md` Browser export and SSR sections

**Acceptance**

- **S6.1** Import and server render succeed with poisoned/missing DOM globals.
- **S6.2** history, popstate, storage failures, unknown saved themes, and cleanup
  are tested through ports.
- **S6.3** Theme application mutates only package-marked link elements.
- **S6.4** First server/client markup matches before effects.
- **S6.5** Browser entry remains independent of Docusaurus.

**Anti-pattern guards**

- No module-level access to browser globals.
- No fixed consumer storage key without an override.
- No retry loop that hides URL/history failure.
- No feature-config dependency.

### S7 — Implement Data.Json and Giscus entrypoints

**What to implement**

Implement the validated single/multi-source state machine against only the APIs
approved in S0. Use the nearest consumer provider; accept explicit invalidation
for refresh. Implement Giscus as an explicit-prop optional renderer.

**References**

- `docs/allowed-apis.md`
- current `src/components/DataProvider/DataProvider.tsx`
- current `src/hooks/{usePortfolio,useProjects,useAppInitialization}.ts`
- current two Giscus implementations
- `design/20-contract.md` Data source, Error, Fallback, and optional export sections

**Acceptance**

- **S7.1** Call-order tests prove raw validation → projection → view validation
  → render.
- **S7.2** Multi-source failures are complete and declaration-ordered despite
  out-of-order resolution.
- **S7.3** Explicit fallback remains distinguishable and invalid fallback fails.
- **S7.4** Manual-cache refresh invalidates only through the supplied capability.
- **S7.5** Missing provider produces `adapter.missing_provider`; no ambient
  loader or empty source id is used.
- **S7.6** Giscus missing/invalid configuration does not mount the third-party
  component and renders only caller-owned slots.
- **S7.7** Root packed fixture still installs without Data.Json or Giscus.

**Anti-pattern guards**

- No generated source map or hard-coded `cv`/`portfolio`/`projects` ids.
- No package retry or cache policy.
- No untyped metadata tuple.
- No instructional Giscus copy or fixed giscus.app link.

### S8 — Implement Docusaurus wrappers and compatibility fixtures

**What to implement**

Use only public Docusaurus APIs approved in S0. Compose core components with
Link/location/base-path/color-mode capabilities. Add the scoped legacy class
manifest and compatibility stylesheet. Build two Docusaurus fixtures: one
parity fixture with explicit template routes and one downstream-safe fixture
with only `/`.

**References**

- `docs/allowed-apis.md`
- current NavBarLinks, TechTags, ProjectsLink, GiscusComments, ThemeSwitcher
- `Docusaurus-Template/AGENTS.md` § Downstream Consumers
- `design/20-contract.md` Docusaurus and compatibility sections

**Acceptance**

- **S8.1** No wrapper imports `@site/data`, feature config, consumer singleton,
  or a private Docusaurus module.
- **S8.2** Only explicit consumer link factories produce non-root routes.
- **S8.3** The `/`-only fixture builds with broken links configured to throw.
- **S8.4** Parity fixtures document intentional differences and match intended
  current behavior for every included renderer.
- **S8.5** Legacy classes are isolated to wrappers/legacy CSS and captured in a
  generated manifest.
- **S8.6** Optional-peer missing/success packed fixtures behave as contracted.

**Anti-pattern guards**

- Do not copy YAML or generated JSON into the package.
- Do not turn template feature flags into package policy.
- Do not preserve dead GitHubLinks CSS, shadowed Giscus files, unsafe HTML, or
  schema/type bugs as parity.

## Phase 5 — Release verification and consumer handoff

### S9 — Verify the package and prepare migration without changing the template

**What to implement**

Run the complete release matrix, inspect the packed artifact, and write a
consumer-owned migration guide containing explicit projections for the current
template shapes. Do not publish and do not edit the template.

**References**

- `design/00-brief.md` Definition of done
- every invariant P1–P21 in `design/20-contract.md`
- LandingPage packed-consumer pattern
- S8 fixture manifests

**Acceptance**

- **S9.1** Typecheck, unit, validator, SSR/hydration, interaction, accessibility,
  CSS namespace, DOM contract, import-graph, tree-shaking, and packed-fixture
  suites pass.
- **S9.2** React 18 and 19 fixtures pass; Docusaurus and optional-peer versions
  match `docs/allowed-apis.md`.
- **S9.3** Tarball inspection proves the files/export/dependency contract.
- **S9.4** Migration guide maps every current direct/indirect JSON consumer to a
  consumer projection/wrapper and names every intentionally rejected legacy
  behavior.
- **S9.5** `git diff --check` passes and no source consumer repository changed.
- **S9.6** The verification report lists every gate that did not run; no publish
  or deploy is implied.

**Anti-pattern guards**

- Do not report tests that were not run.
- Do not publish, tag, deploy, or change the template.
- Do not use document size or export inspection as a substitute for runtime
  fixture validation.

## Later consumer migration — separately authorized

After S9, a separate plan may migrate `Docusaurus-Template` in this order:

1. add package dependency, explicit stylesheet, and consumer projection module;
2. replace low-coupling wrappers (Version, Badges, Nav/GitHub links);
3. replace Giscus and Theme wrappers;
4. replace CV and Portfolio;
5. replace viewer-only Projects while leaving administration in the consumer;
6. convert old module paths to re-export shims;
7. validate every downstream route mode and visual fixture;
8. remove shims/legacy CSS only in an announced breaking template release.

That work is out of scope for this repository-design task and is not authorized
by this plan.

## How this document is kept

The S0-S9 plan above is retained as retired planning evidence. It predates the
approved Portfolio-builder reset recorded in `design/90-decisions.md`, none of
its slices was tracked as an issue, and its ids remain unavailable. The
builder work S10-S21 has landed. The authoritative unimplemented work begins at
S22 under `## Outstanding`.

An outstanding slice keeps its complete body here. When its issue closes, its
body is retired and `## Landed` keeps only its stable id, name, issue, criterion
range, and the commit at which the body was complete. A re-run appends new
slices under `## Outstanding`; it never rewrites a landed row or reuses an id.

## Outstanding

These slices build the composable UI. They are the seven slices of the reviewed
Round 4 plan. S22 is plan slice 1 and S28 is plan slice 7. S22 and S23 form
the decision gate. S24 and later work require a passing gate and the owner's
explicit go. A failing item is repaired within S22–S23 or the scope is revised
for review. Full parity, remaining features and release verification follow
the gate. The gate already covers a meaningful part of Projects engineering.

Case ids (U, D, B, C, H, G, L, N, M) refer to the
[fixed acceptance cases](20-contract.md#fixed-acceptance-cases). `Blocked by:` names a decision only the owner can make.
Every slice also runs `npm run check` and reports its result.

Visual sign-off in S24–S27 compares paired captures at 1440×900 and 390×844
in light and dark modes, using the same data, font assets and content state.
Check that CSS and assets load, sections appear in the intended order, links
and focus work, and controls neither overlap nor clip or cause horizontal
overflow. Review typography, colors, spacing and layouts. Missing captures
and failed assertions block sign-off, as do differences without an approved
exception.

## S22 — Pin the baseline and record what must match
Status: todo
Delivers: The owner can see which version of the Portfolio site the components will be
          compared with, and review the exact result every link and date must give.
Touches: fixture harness, evidence records
Depends on: none
Blocked by: the owner's authorization to start plan slices 1 and 2
Acceptance:
  - S22.1 Start with the serving container at `portfolio.subzerodev.com`. Record the revision at `/__health.json`, producing workflow run and attempt, deployed image digest, resolved build image digest, template commit and effective overlay digest. If the deployed image or provenance cannot be recovered, record gaps, mark deployed-site parity unverified, and use a reproducible container reference with its own pinned revision, template commit, overlay digest and image digests. Label that result `pinned reference parity`. Fail if neither reference is reproducible.
  - S22.2 A snapshot record holds the source URL, checksum and capture time of `projects.json`, `portfolioData.json` and `cvData.json`.
  - S22.3 Run the pinned reference from a fresh browser context with caches cleared or disabled. Each consumed public or synthetic input passes only if its observed checksum matches the named snapshot entry. Record the host, case, run, input name, snapshot ID and observed checksum.
  - S22.4 Missing checksum evidence, a stale response or a fallthrough to live data fails the case and names the host and input. Apply this rule to both hosts once the Portfolio fixture is available.
  - S22.5 Screenshots exist for Home, CV and Projects at 1440×900 and 390×844, light and dark, each naming the manifest and snapshot. They cover the default and open mobile header, CV side dates and section navigation, Projects default, selected, empty and expanded states, and Home category and technology cards.
  - S22.6 The cause of the reported timeout in test `S18.5` is recorded with evidence, or recorded as not reproduced with the number of runs.
  - S22.7 Capture L1-L6 at every checkpoint from the reference. Record ordered ids, visible and total counts, displayed and effective state, disabled controls, exact heading or empty-state text, grid visibility, URL, history length and writes. Record the real link destinations and same-document legacy history separately from harness setup.
  - S22.8 Capture B1-B7, N1-N3 and the reference halves of G1-G4. Use the same identified synthetic input bytes as the package fixture. For G1, capture both child links and the Frontend Updated change. For G2, confirm both tags remain under Most Recent. For G3, capture the in-place action, the resulting legacy URL on load and reload, toggle-off, and the search-time controls and tag change. For G4, record the reference writes and restoration in the same document. Confirm the two unmatched empty presentations and the shared Tags All label.
  - S22.9 Save independent canonical expectations for U1-U16, D1-D5, C1-C14, H1-H8 and the canonical halves of G1-G4 before running package code. Record both hosts' expected history URLs and timer deadlines. Record supported runtimes.
  - S22.10 Pass when each checkpoint names its comparison under [Evidence records](20-contract.md#evidence-records), and all mismatches with provisional legacy expectations are resolved and documented. Score reference URL and history observations as evidence for the legacy behavior carried over. Record the intentional differences for canonical search, Updated, initial load, reload and traversal in the independent expectations. A missing comparison or unresolved legacy mismatch fails this slice. A specified canonical difference requires its own fixture assertion.
  - S22.11 Removing one checkpoint, or changing one id, makes the comparison fail and name the case.
  - S22.12 Capture the M1 outline tree of the whole reference Home and CV page content: section ids or keys, entries, headings with levels, text and links, in order. Save the client payload with its checksum, every M6 and M8-M11 input, and the expected record for each M2-M11 run before running package code.
  - S22.13 Freeze M1's approved orders before any fixture is scored. The comparison fails and names the case when one item is removed or swapped, when an empty section wrapper replaces an omitted section, when an entry moves to another section, and when parts of an entry are in an order that is not approved for that entry kind.
Out of scope: package source changes, and approving visual exceptions.

## S23 — Prove one working composition in two sites
Status: todo
Delivers: A developer can use the same package in two unrelated sites, with a shared
          timeline and working project links, filters and history, and can combine an
          intro, project cards and single CV entries on one page from a file or a
          URL. A client can reorder that page in JSON. The owner gets one record to
          decide from.
Touches: link rule, filter engine, location controller, view models, public blocks, page templates, composed page, thin controls, both fixtures, Portfolio adapter, evidence records
Depends on: S22
Blocked by: the owner's authorization to start plan slices 1 and 2
Acceptance:
  - S23.1 Both hosts resolve the same packed tarball and record its checksum. Copy the client fixture, manifest, lockfile and tarball to a directory outside the repository. Install and serve the production output there.
  - S23.2 The client supplies its full independent catalog, route map and location port to the public API. Its imports and installed dependency tree show no private entry points, Docusaurus, workspace aliases, repository symlinks or Portfolio modules. It uses the generic policy without copied markup or query and filter logic. The archive contains neither fixture nor adapter.
  - S23.3 Inspect sources reached by the installed ".", "./blocks", "./browser" and "./styles.css" entries, including lazy imports and CSS assets, and record P36 evidence.
  - S23.4 The Portfolio CV page and a client Home page render `RoleTimeline` from the same module, the client under its own heading and with only the package stylesheet loaded.
  - S23.5 A role tag with a root-relative link is an anchor with that exact href through both renderers, and a tag without one is text.
  - S23.6 `/work?tags=a%2Cb#top` passes page validation. `//example.test`, `/\example.test`, and paths with a literal tab or newline fail with `view.invalid_link`, and passed straight to a block they render as text.
  - S23.7 C12-C14 pass in the isolated production install. The Home and About fixtures may use thin shells for the link checks. Require the exact Branding href and destination, selected tag, ordered IDs and counts, assets and zero filter writes on each C13 arrival. Fail if either origin, direct load, reload, the external link or the fragment is skipped. Change only host-owned routes, link inputs and data for the C12 rerun against the same archive.
  - S23.8 Every existing package test input still validates, and the builder fixture satisfies P47.
  - S23.9 Direct-load and reload the incoming portions of U1-U3, U11-U16 with the listed ids, counts, selections and zero writes. U14 proves that legacy tag aliases are derived from supplied data.
  - S23.10 C1, C2, C4, C6, C8-C10 and C12 pass in the isolated client with generic filtering. Assert the exact visible count from each expected id list.
  - S23.11 Click a real Home technology link into Projects and compare the reached subcategory with its parent view. Check selected controls, exact ordered ids and counts against the reference after click, direct load and reload. Pass the host-supplied href through page validation and the Docusaurus link slot. The base path appears exactly once.
  - S23.12 D1, D2 and the load half of D5 pass at the fixed clock.
  - S23.13 The engine passes with location, timers, `Date` and the locale poisoned (P38).
  - S23.14 An unknown policy sort id, a reserved id colliding with a real choice, and dates without a clock each fail with `view.invalid_policy`.
  - S23.15 U2, U3, U12, U13 and U15 pass their action checkpoints, including both unmatched-selection round trips and the distinct empty presentations. Use the real Updated control to force the canonical writes in U2, U3 and U15.
  - S23.16 H1-H3 and H5-H7 pass, keeping the document, controller, recorder and clock tokens. Instrument both the location port and browser history.
  - S23.17 C11 passes and the client omits the Updated control. Portfolio exposes Updated and omits the sort control.
  - S23.18 For every written query in the gate, parsing the written URL preserves the applied selection, displayed and effective dates, and ordered ids (P44).
  - S23.19 When the host's write throws, the selection stays, `location.port_failed` is reported once, and the next action writes the whole query.
  - S23.20 `createProjectsUrlController` passes its existing tests unchanged.
  - S23.21 All four gate checks pass against the same recorded tarball. G1 and G2 require an actual Updated action. G3 includes the search-time Tags action and disabled-control checks. G4 requires both hosts to prove successful delayed writing and cancellation across Back and Forward.
  - S23.22 A gate record lists reference id, snapshot ids and input checksum evidence from the reference and Portfolio fixture, tarball checksum, import-graph evidence, and expected and actual values for every item. A skipped, inconclusive or missing item makes the gate fail.
  - S23.23 The report states what the proof establishes, what remains, and every contract change the two sites needed.
  - S23.24 No work on S24 or later exists in the repository, apart from the Home and CV blocks named in S23.35.
  - S23.25 For every Portfolio checkpoint that uses a public or synthetic reference dataset, prove the fixture consumed the same recorded inputs as the reference under S22.3-S22.4. Capture checksums from actual responses in fresh browser contexts. Any mismatch or missing observation fails the gate before scoring parity for that case.
  - S23.26 M1 passes for the whole Home and CV page content, rendered by the default pages from the installed package.
  - S23.27 M2 and M3 pass in the isolated client with one tarball, one payload checksum, and unchanged page and mapping source files. Any difference in headings, text, cards, links, entries or their order fails the gate.
  - S23.28 M4 passes, proving that the HTTP run reads the served payload and the bundled run does not.
  - S23.29 M5 passes with no rebuild: the order, choice and omission of sections and items change through the served JSON alone.
  - S23.30 M6 passes for every listed run, and the validator's unit tests exercise each rejection branch with a valid counterpart.
  - S23.31 M7 passes. Import evidence and the recorded tree both show `RoleEntry`, `EducationEntry` and `ProjectCard` rendered directly, outside any list block. Replacing one with a one-item list block fails the case.
  - S23.32 `ComposedPage` and its validator accept every section kind in the contract.
  - S23.33 M8 passes: each failed load shows the bundled page with a visible notice and keeps the error, and a missing or invalid fallback shows the error state.
  - S23.34 M9 passes for every listed variation.
  - S23.35 Every CV block, and `Hero`, `StatGrid`, `CategoryGrid`, `TechStack` and `RecentProjects`, exist and meet S25.1-S25.4, S25.7, S25.8, S27.1 and S27.7. Home links carry the reference's destinations.
  - S23.36 M10 passes from the installed package. A client that resolves `ComposedPage` content only through its own loader does not satisfy it.
  - S23.37 M11 passes: a missing rich-text slot in a valid HTTP payload shows the error state, with zero page sections and no fallback notice.
Out of scope: finished styling, remaining Projects blocks and controls, full Projects
matrices, final stats, heading and scroll parity, and starting S24. Thin
fixture pages and controls are sufficient for S23's specified observations.

## S24 — Put each site's own header around the pages
Status: todo
Delivers: A visitor can navigate and adjust reading settings on desktop and
          mobile in both sites, each with its own identity.
Touches: public blocks, both fixtures
Depends on: S23
Blocked by: the owner's go decision on the S23 gate record
Acceptance:
  - S24.1 Both hosts use Masthead directly with their own identity and navigation, and the package graph does not contain it.
  - S24.2 Theme, text size and reader mode work as controlled inputs, with state and storage in the host.
  - S24.3 In both hosts the mobile menu opens, closes, works by keyboard and returns focus to its button.
  - S24.4 Header screenshots match at both sizes and in both modes, or the difference is a recorded, approved exception.
  - S24.5 `SiteChrome` tests pass unchanged, and the core package installs and passes on Node 18.15 without Masthead.
Out of scope: page content, and moving Masthead into the package.

## S25 — Complete the CV
Status: todo
Delivers: A developer can publish the full Portfolio CV or a compact version
          with only the sections they want.
Touches: view models, public blocks, page templates, composed page, stylesheet, both fixtures
Depends on: S24
Acceptance:
  - S25.1 Every CV block in the contract renders in the Portfolio fixture from the frozen snapshot, including plain-text phone, focus line, side dates, location, company link, badges, chips, impact, years and quote.
  - S25.2 A role with display `2013–2014` renders exactly that text, with and without structured dates. A role with structured dates and no display renders as it does today.
  - S25.3 Section navigation lists only rendered sections that have a navigation label, and each link reaches its section.
  - S25.4 Rich text appears only through named slots, and plain strings containing markup render as text.
  - S25.5 `/client-demo/about` shows header, selected roles and contributions in its own order, with no element, gap or link for the omitted sections.
  - S25.6 CV screenshots match at both sizes and in both modes, or the difference is a recorded, approved exception.
  - S25.7 `CVSummary`, `AchievementList` and `EducationList` are exported from "./blocks", render on a client page without a CV model, and are the modules the CV page uses.
  - S25.8 `ComposedPage` accepts and renders summary, quote, achievements, tech-overview, contributions and career-timeline sections, each with positive and negative validator tests.
Out of scope: building the CV blocks, which S23 delivers and this slice reruns, and loading CV data inside the package.

## S26 — Complete Projects
Status: todo
Delivers: A visitor can search, filter and expand projects with the controls the
          Portfolio site has today, and every existing link, date and history step
          behaves as recorded.
Touches: filter engine, public blocks, page templates, stylesheet, both fixtures
Depends on: S24
Acceptance:
  - S26.1 `SearchBox`, `FilterBar`, `ProjectHeader`, `ProjectStats`, `ResultsHeader` and `ProjectCard` render in both hosts and report actions without reading query, location or clock.
  - S26.2 Choice counts, and "found of total" counts during a search, match the recorded reference for every category and technology.
  - S26.3 In Portfolio, a search disables Categories, Technologies, Updated and card tag buttons, and leaves Tags enabled. In the client nothing is disabled.
  - S26.4 Tags are grouped as popular, common and rare by the contract's thresholds.
  - S26.5 A collapsed card shows three tags; View more shows all and exposes its state; a card stays open when filtering moves it.
  - S26.6 The statistics show total, recently updated, technologies and average age, and a search does not change them.
  - S26.7 Clear All appears in the client and not in Portfolio. A control holding several values shows the neutral label and the summary lists each value.
  - S26.8 L1-L6 pass under the comparison rules in [Evidence records](20-contract.md#evidence-records). Require the recorded legacy-visible behavior and the carried-over history behavior to match. Verify the reference and Portfolio fixture used the recorded inputs under S23.25 before scoring parity.
  - S26.9 U1-U16, D1-D5, C1-C14 and H1-H8 pass in a separate run against independent canonical expectations, including when a required canonical write differs from the reference. G1-G4 continue to pass.
  - S26.10 B1-B7 pass, checking range, badge, all four catalog statistics and individual age independently.
  - S26.11 Changing the time zone to one where local midnight differs from UTC moves the date filter cutoff and leaves the badge cutoff unchanged.
  - S26.12 Projects screenshots match for default, selected, empty and expanded states at both sizes and in both modes, or the difference is a recorded, approved exception.
  - S26.13 N1-N3 pass against the recorded reference. A scroll action passes only when the target starts offscreen, the offset changes and the target enters the viewport. The recorded focus, Back to Filters visibility and history assertions must also pass.
Out of scope: filter features the site and the plan do not have.

## S27 — Complete Home
Status: todo
Delivers: A visitor can go from Home to the right projects, and a developer can
          build a different Home from the same pieces.
Touches: view models, public blocks, page templates, composed page, stylesheet, both fixtures
Depends on: S25, S26
Acceptance:
  - S27.1 `Hero`, `StatGrid`, `CategoryGrid`, `TechStack` and `RecentProjects` render in the Portfolio fixture from the frozen snapshot, with icons, descriptions and category labels.
  - S27.2 Every category, technology and recent-project tag link in the snapshot opens the recorded view.
  - S27.3 Sub-technologies are readable by pointer, keyboard and touch.
  - S27.4 The client Home shows an introduction, selected case studies in a grid and a brief timeline with its own theme, and reflows at 390 px with no horizontal overflow.
  - S27.5 Home screenshots match at both sizes and in both modes, or the difference is a recorded, approved exception.
  - S27.6 Before enabling the client theme, render the client Home's `ProjectCard` grid and `RoleTimeline` from the installed public blocks with only the package stylesheet applied. At 1440 and 390 px, require a visible client-owned timeline heading, the expected headings, links and role entries in the accessibility tree, and no overlapping or clipped content. At 390 px, require every card to fit within the layout, with the same count and order as desktop and no horizontal page overflow. Record the active stylesheets, DOM assertions and screenshots at both widths. Missing evidence, a layout or markup failure, or client theme CSS in this run fails S27.6. S27.4 separately checks the same composition with the client theme.
  - S27.7 `ComposedPage` accepts and renders statistics, categories and technologies sections, each with positive and negative validator tests. M2-M11 still pass.
Out of scope: building the Home blocks, which S23 delivers and this slice reruns, and deriving Home links inside the package.

## S28 — Verify the consumers and release
Status: todo
Delivers: A developer can install the package from its registry under clear terms, and
          the owner can see that the released file passed every check in both sites.
Touches: both fixtures, package metadata, delivery assets, package documentation
Depends on: S27
Blocked by: the owner's decisions on licence, distribution and package ownership, registry access, and explicit authorization to publish
Acceptance:
  - S28.1 One release tarball passes S23.1-S23.3, S23.25, all fixed acceptance cases and the visual checks, including the package-stylesheet-only run in S27.6. Record its checksum on every result. Missing or failing evidence blocks release.
  - S28.2 The package checks pass on React 18 and 19 and on Node 18.15, separately from the fixtures.
  - S28.3 The builder fixture satisfies P47, reported separately from the React results.
  - S28.4 The report uses the manifest's label, `deployed-site parity` or `pinned reference parity`.
  - S28.5 Documentation lists the supported blocks, props, slots and tokens, documents the JSON section list with a complete example, and marks "./blocks" as prerelease.
  - S28.6 The package carries the approved licence text and metadata, a real prerelease version, and a prerelease dist-tag.
  - S28.7 A dry run lists the files of the tarball that passed S28.1-S28.5.
  - S28.8 The published archive's checksum equals the verified one.
  - S28.9 A clean directory installs that exact version and renders one block and one page.
Out of scope: moving the live Portfolio site, and real client adoption.

## Landed

- **S10** — Render a validated Portfolio overview from the packed root. Issue #3.
  Criteria S10.1–S10.6. Landed at `e48754f5a0af7ae850efa726797fb649ccc47a54`.
- **S11** — Produce one crash-safe static Portfolio artifact. Issue #4.
  Criteria S11.1–S11.7. Landed at `ffd676d2f79cecce9188dbdf190f0f108c6d9af9`.
- **S12** — Hydrate browser-timed routes without exposing partial data. Issue #5.
  Criteria S12.1–S12.6. Landed at `2bcad9d53433ddbed9031db4df73fb6d7947da58`.
- **S13** — Render the complete non-Projects presentation surface. Issue #6.
  Criteria S13.1–S13.6. Landed at `9b0ca0a9e48360ec3459055487f25644f466358f`.
- **S14** — Browse Projects with controlled preferences. Issue #7.
  Criteria S14.1–S14.6. Landed at `3f20ed8153c6cd354cd0e6db0711938ef2c441af`.
- **S16** — Resolve declared sources through Data.Json. Issue #9.
  Criteria S16.1–S16.5. Landed at `e2fdd0f196f35a8092a156024892317db0d52097`.
- **S15** — Plan every declared route, style, and public asset. Issue #8.
  Criteria S15.1–S15.6. Landed at `326e61a`.
- **S17** — Check a site without replacing its artifact. Issue #10.
  Criteria S17.1–S17.5. Landed at `75fc20c`.
- **S18** — Regenerate a development site without partial generations. Issue #11.
  Criteria S18.1–S18.5. Landed at `864957b`.
- **S19** — Preview the exact promoted artifact. Issue #12.
  Criteria S19.1–S19.4. Landed at `8a58770`.
- **S20** — Merge an artifact without risking protected content. Issue #13.
  Criteria S20.1–S20.6. Landed at `6ada500`.
- **S21** — Ship reusable delivery mechanics with release evidence. Issue #14.
  Criteria S21.1–S21.6. Landed at `b48607e`.
