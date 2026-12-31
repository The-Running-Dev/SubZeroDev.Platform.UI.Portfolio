# Decisions

### 2026-08-20 — Preserve the populated design chain during AgentKit installation

Context: the repository already held complete brief, design, contract, slice,
and decision documents at the paths where AgentKit supplies empty seeds.

Chosen: retain the existing content of all five repository documents, add only
the required installation decisions to this log, and treat the seed's
scaffolding role as already fulfilled.

Rejected: **replace the documents with the kit seeds** — it destroys the
authoritative project design. **merge seed placeholders into the documents** —
it duplicates structure without adding project information.

Reversibility: expensive. Lost design reasoning cannot be reconstructed from
empty scaffolding.

### 2026-08-20 — AGENTS.md remains the project contract and receives kit operations

Context: `AGENTS.md` already held the Portfolio-specific ownership, public
surface, safety, and release rules, while the kit commands depend on operational
rules that were absent.

Chosen: preserve the project-specific contract verbatim, add the missing kit
operational sections, keep the target wording where subjects overlap, and use
`CLAUDE.md` only as the kit's pointer to `AGENTS.md`.

Rejected: **leave AGENTS.md unchanged** — installed commands would lack their
operating contract. **replace it with the kit copy** — it discards rules written
against this package. **make CLAUDE.md the content owner** — it reverses the
existing direction without a project reason.

Reversibility: moderate. The merge is textual, but every agent session depends
on the resulting contract.

### 2026-08-20 — Enable both AgentKit session-measurement hooks

Context: PowerShell 7 is available and no target settings file or existing hook
occupies either supported event.

Chosen: create `.claude/settings.json` with only the approved `SessionEnd` and
`UserPromptSubmit` hooks for `tools/Measure-Session.ps1`.

Rejected: **install the tool without hooks** — measurement and prompt-size
warnings would require manual invocation and would usually be missed.

Reversibility: cheap. Removing the two hook keys disables the behavior.

### 2026-08-20 — Skip Codex profiles without repository evidence

Context: the first-install tree had no `.codex/` directory or profile reference,
and AgentKit treats profiles as opt-in.

Chosen: do not install `codex/PROFILES.md`.

Rejected: **install profiles by default** — it adds configuration for a usage
mode the repository has not declared.

Reversibility: cheap. A later install can add the file when the repository
declares Codex profile use.

### 2026-08-19 — The package owns view models, not consumer product models

Context: the embedded views need stable inputs, while the LandingPage identity
and this task keep product JSON, copy, and branding consumer-owned. Copying the
current CV/Portfolio/Projects TypeScript types would also canonize known drift
against their validators.

Chosen: consumers validate their raw types and project them into strict,
versioned package view models. The package validates that projection and owns
only the semantics required to render it.

Rejected: **copy the authored YAML schemas into the package** — it turns one
consumer's content organization into the shared product contract. **Accept any
object and let renderers probe fields** — it reproduces unchecked casts and
runtime crashes. **Make the view props wholly generic** — React markup still
needs a stable semantic structure, so it hides rather than removes the model.

Reversibility: expensive. Model ownership determines every adapter and export.

### 2026-08-19 — Validation has two mandatory boundaries

Context: Data.Json resolves `unknown` and has no validator parameter in the
React hook. Existing hooks validate afterward but cast results into models that
do not match the schemas. A consumer type and a package view contract answer
different questions.

Chosen: the required consumer validator earns `TRaw`; projection returns
`unknown`; the package validator earns the view model. Both complete before
render. Every exported validator has positive and branch-complete negative
tests.

Rejected: **package validation only** — it forces the package view model to
become the consumer's source model. **consumer validation only** — a projection
bug can still create an invalid render input. **optional validators/casts** — a
generic type would become a promise no runtime check earned.

Reversibility: expensive. Removing either boundary weakens the public safety
contract.

### 2026-08-19 — Pure renderers are the root package surface

Context: every current top-level view mixes rendering with at least one of
generated data, feature flags, remote hooks, Docusaurus APIs, browser state, or
admin code. Those dependencies prevent reuse and make failure semantics differ
by component.

Chosen: root renderers receive validated view models and explicit capabilities.
They do no I/O and are SSR-safe. Optional behavior lives in separate entrypoints.

Rejected: **copy current facades and configure them** — importing them still
pulls the consumer application into the library. **publish only hooks and leave
views in Docusaurus** — it extracts loading but not the reusable rendering the
task exists to own.

Reversibility: expensive. This is the dependency direction of the repository.

### 2026-08-19 — Data.Json integration is optional and loader-neutral

Context: the template constructs a singleton loader from generated
`sourcesPublic`, falls back to an empty map on configuration failure, hard-codes
three feature/source mappings, and exposes no construction port. Portfolio and
Projects already bypass its generic DataProvider for direct hooks.

Chosen: `./data-json` requires explicit source declarations and uses the
consumer's provider. It never imports a generated map, constructs a singleton,
or assumes source ids. Refresh requires an explicit invalidator capability.

Rejected: **move `getJsonLoader` into the package** — source maps, ports, and
cache policy are consumer-owned. **make Data.Json a root peer** — pure renderer
consumers would pay for an integration they do not use. **silently substitute an
empty map** — a configuration defect would look like unrelated unresolved data.

Reversibility: moderate. The optional adapter can grow, but moving ownership
back to a singleton would be breaking.

### 2026-08-19 — Resolution exposes tagged states and explicit fallback

Context: the current DataProvider can pass fallback data and an error together,
and callers interpret the pair differently. The loader's empty-map fallback is
silent except for console output. VersionDisplay invents a separate hard-coded
error value.

Chosen: use `idle`, `loading`, `ready`, `fallback`, and `error` states. Only
explicit, validated fallback yields `fallback`, and the primary error remains
attached. Default loading/error/empty UI is `null` because copy is consumer-owned.

Rejected: **retain the render-prop tuple** — invalid combinations remain
representable. **always prefer fallback data** — failure becomes invisible.
**always fail even with declared fallback** — it removes a useful explicit
policy the consumer can own.

Reversibility: expensive once consumers branch on stable states and codes.

### 2026-08-19 — Viewer-only Projects is extracted; administration is not

Context: the current Projects and ProjectsManager files combine browsing with
authentication, admin detection, API mutation, editing, bulk delete, storage,
keyboard shortcuts, drag/drop, and admin CSS. Even `ProjectsDisplay` delegates
to that mixed facade.

Chosen: extract only viewing, deterministic processing, filtering, search,
sorting, and optional URL state. No admin prop or type exists in the package.

Rejected: **keep `isAdmin` but omit implementation** — it reserves an
unsupported public seam. **extract admin into another optional entrypoint** —
administration, authentication, API, and storage are explicit non-goals.
**treat current ProjectsDisplay as pure** — its only child imports the mixed
manager graph.

Reversibility: cheap to remain excluded; adding administration later would
require a new brief and contract.

### 2026-08-19 — Cross-route navigation is an explicit consumer capability

Context: Portfolio and CV generate `/projects?filter=...`, and default navbar
data names `/demos/*`. `Docusaurus-Template/AGENTS.md` says only `/` is
guaranteed for downstream consumers and broken links fail builds.

Chosen: core renders inert content unless the caller supplies an href/link
factory. Docusaurus wrappers also require that capability. In-page fragment
navigation remains allowed and instance-scoped.

Rejected: **default to `/projects` for compatibility** — it breaks consumers
without that route. **default to `/`** — safe as a destination but semantically
false for a technology filter. **hide the item entirely** — non-link content is
still useful and preserves information.

Reversibility: expensive in the unsafe direction; adding an inferred route
later would violate P11.

### 2026-08-19 — Giscus, browser behavior, and Docusaurus use separate exports

Context: Giscus brings `@giscus/react`; theme and projects controllers use DOM
state; Docusaurus wrappers need framework APIs. The existing Giscus directory
has shadowed competing implementations and ThemeSwitcher imports a private
Docusaurus path.

Chosen: publish `./giscus`, `./browser`, and `./docusaurus` separately. Root has
no imports from them. Docusaurus uses public APIs only.

Rejected: **one root barrel exporting everything** — ordinary imports may pull
optional peers into resolution/bundles. **leave wrappers only in the template**
— repeated Docusaurus mechanics would remain duplicated, though consumer data
imports still correctly remain in the template. **use private Docusaurus
exports** — patch releases may move them without public compatibility promises.

Reversibility: moderate. New optional exports can be added, but merging them
into root is breaking for dependency isolation.

### 2026-08-19 — FontAwesome is a consumer icon adapter, not a core type

Context: Badges conflates serialized icon strings with `IconDefinition`, and
NavBar dynamically imports complete solid/brand registries. Raw JSON cannot
contain React library objects.

Chosen: models carry stable consumer icon keys and renderers accept an icon
resolver returning React content. Docusaurus/template wrappers may resolve
FontAwesome names.

Rejected: **make FontAwesome a required peer** — it dictates consumer branding
and enlarges the root graph. **ship a fixed internal registry** — the list and
tree-shaking become package policy. **drop icons** — it loses a supported visual
capability unnecessarily.

Reversibility: moderate. An optional icon adapter can be published later.

### 2026-08-19 — Safe text is the default; legacy HTML is an explicit renderer

Context: CV currently injects `about.body`, `quote`, role summaries, and
achievements with `dangerouslySetInnerHTML`, including data that may arrive over
HTTP. Ordinary string types carry no trust/sanitization evidence.

Chosen: core renders strings as text. A consumer can supply a rich-text renderer
through an explicit prop; the legacy template wrapper may opt into its existing
trusted behavior during migration.

Rejected: **continue raw injection** — remote content becomes an implicit HTML
execution surface. **sanitize inside core** — it adds a policy/dependency and
changes supported markup without a product requirement. **remove rich text
entirely** — an explicit seam preserves the capability and its ownership.

Reversibility: moderate. A package-owned rich-text policy could be added only as
a separately contracted mode.

### 2026-08-19 — Core DOM and CSS are fully namespaced and semver-governed

Context: current CSS uses generic `.container`, `.stats`, `.projectCard`,
`.active`, shared Portfolio/Projects names, inline styles, and Infima tokens.
GitHubLinks CSS is dead. LandingPage already treats owned DOM/CSS as public API.

Chosen: all owned classes/tokens/keyframes use `szd-portfolio-`; core CSS has no
global selectors or Infima requirement. Complete generated DOM and CSS manifests
govern additions as well as removals.

Rejected: **preserve old class names in core** — collision risk becomes the new
package contract. **CSS Modules with opaque hashes** — consumers lose a stable
theming API. **tokens only, DOM private** — consumers and accessibility tests
still depend on the emitted structure.

Reversibility: expensive after publication.

### 2026-08-19 — Legacy Docusaurus parity is opt-in and temporary

Context: compatibility-preserving migration is required, but preserving old
classes in core would freeze accidental global structure. Existing consumers
need time to move without a single large template rewrite.

Chosen: Docusaurus wrappers may append documented legacy classes and consumers
may import `legacy-docusaurus.css`. Old template modules become re-export shims
for at least one template release after migration begins.

Rejected: **instant cutover to new DOM** — creates a high-risk visual migration.
**permanent legacy aliases in core** — every accidental selector becomes an
eternal package obligation. **copy old CSS unchanged** — it retains global
collisions and admin leakage.

Reversibility: moderate before consumer migration; expensive after consumers
adopt the compatibility surface, so removal requires a breaking template
release.

### 2026-08-19 — CSS is imported explicitly and JavaScript stays side-effect-free

Context: embedded components import CSS implicitly, which is convenient inside
one Docusaurus build but removes ordering/control from library consumers and
complicates server rendering.

Chosen: publish explicit `styles.css` and `legacy-docusaurus.css` exports.
JavaScript does not auto-import either. CSS exports alone are marked as side
effects.

Rejected: **auto-import core CSS from each component** — duplicate/order
behavior depends on bundler traversal. **CSS-in-JS** — introduces runtime style
ownership and a new dependency. **unstyled-only components** — gives up the
reusable rendering contract being extracted.

Reversibility: moderate; auto-importing later would add a surprising side
effect.

### 2026-08-19 — Time and locale dependencies are explicit

Context: VersionDisplay uses today's date, CV treats the current year as
“Present”, and Projects computes recency/relative text from `new Date()` and
implicit locale behavior. Snapshot and SSR results can drift by day and locale.

Chosen: version has no clock fallback. Date-sensitive selectors accept a clock;
labels and relative-time formatting are caller values/functions. Browser
controllers sample their default clock once.

Rejected: **document nondeterminism** — it remains a hydration/test hazard.
**force UTC English formatting in core** — locale and copy are consumer-owned.

Reversibility: moderate. Convenience formatters can be added as explicit
utilities later.

### 2026-08-19 — First release has a small, fixed export map

Context: the component tree contains many barrels exposing internal helpers
“for external use if needed,” duplicate implementations, and dead CSS. Each
subpath is a compatibility obligation.

Chosen: publish root, browser, data-json, docusaurus, giscus, styles, and legacy
styles only. Per-component internal paths are blocked by package exports.

Rejected: **one subpath per current component directory** — it preserves file
layout rather than a deliberate API. **root only** — optional peers cannot be
isolated cleanly. **export every tested helper** — tests do not define consumer
need.

Reversibility: cheap to add a justified export; removing one is breaking.

### 2026-08-20 — Reframe the package as a Portfolio-specific static builder

Context: the original design targeted a reusable React view library with no
deployment surface. The approved implementation direction instead transfers the
clean LandingPage delivery process into this repository, replaces its generic
README/changelog model with Portfolio rendering, and ports the effective
Portfolio overlay from Docusaurus to React/Vite.

Chosen: retain external ownership of Portfolio content, copy, routes, branding,
credentials, hosting, and deployment choice; add an auditable builder and
delivery surface; and use a pure React root with Node/Vite, browser, and
Data.Json integrations outside that graph. The clean LandingPage `origin/main`
commit after UI12 and a recorded effective Portfolio overlay are the required
implementation evidence.

Rejected: **keep the view-library-only brief** — it cannot own the requested
build and delivery process. **copy Portfolio content into the package** — it
would make current consumer data and branding a package default. **retain
LandingPage's generic README/changelog modes** — it expands the public contract
instead of replacing it with the requested Portfolio model. **retain
Docusaurus at runtime** — it would couple the new builder to the framework the
port is meant to remove.

Reversibility: expensive. The product identity determines exports, dependencies,
documentation, test fixtures, and the repository's delivery responsibility.

### 2026-08-20 — Version one is the effective enabled Portfolio surface

Context: the reset replaces a broad reusable-view inventory with the effective
Portfolio presentation. The clean consumer configuration enables the masthead,
Portfolio, CV, viewer-only Projects, version display, text sizing, and reader
mode while disabling several components the previous design intended to
publish.

Chosen: version one contains site chrome, Portfolio, CV, viewer-only Projects,
version display, controlled text sizing, controlled reader mode, and the fixed
declared Portfolio style capability. Docusaurus, Giscus, Badges, GitHub panels,
theme switching, template documentation/demo pages, and administrative surfaces
are excluded. This supersedes the 2026-08-19 Docusaurus/Giscus export, legacy
parity, and fixed export-map decisions, plus the explicit-CSS decision's legacy
stylesheet portion, only where they name the old first-release surface; their
dependency-isolation and explicit-core-style reasoning remains retained.

Rejected: **keep every old planned renderer** — it expands the reset beyond the
effective enabled site. **copy every route inherited from the template image** —
incidental template pages become product contract. **drop reader mode and text
sizing** — it fails parity with controls the current Portfolio enables.

Reversibility: moderate. A later feature can be added through a new brief and
contract, but removing a published renderer is breaking.

### 2026-08-20 — Site configuration is executable, closed, and route-explicit

Context: one configuration must declare raw validators, projections, render
capabilities, routes, styles, navigation, and branding. Validators and
projections are executable, while source data may be remote and untrusted.

Chosen: load one eagerly validated consumer module with a closed
Portfolio-specific capability set. Emit one static document per explicit route;
the package infers no route and accepts no arbitrary Vite plugin in version one.

Rejected: **a remote JSON/YAML model naming adapters** — fetched data would
select executable code. **an inferred client router** — route existence and
metadata stop being build-time facts. **unrestricted Vite plugins** — plugins
can redirect output, widen filesystem access, and bypass public DOM guarantees.

Reversibility: expensive. Configuration shape and route identity govern every
consumer and artifact.

### 2026-08-20 — Browser sources settle before matching-shell hydration

Context: the brief requires per-source build/browser timing, validation before
render or hydration, no partial source sets, and React hydration parity. A
browser value cannot be known during static rendering.

Chosen: build-timed sets settle before SSR. A browser-dependent composition
server-renders a deterministic unresolved boundary; the browser settles and
validates the complete set before hydrating that same boundary, then publishes
the settled ready, explicit-fallback, or error result immediately after the
hydration commit. Refresh generations are ordered, and only the newest may
publish.

Rejected: **progressive per-source rendering** — completion order becomes
visible and composition sees partial input. **hydrate first and validate later**
— it violates the required validation boundary. **client-only mounting** — it
abandons the hydration proof. **fetch during SSR** for browser-timed data — it
silently changes the consumer's timing policy.

Reversibility: expensive. The bootstrap and resource-state lifecycle are public
runtime behavior.

### 2026-08-20 — Provenance is an immutable three-role manifest

Context: the effective Portfolio is produced from a consumer overlay and
mutable container tags, while the builder mechanics come from another
repository. Names, branches, and latest tags cannot reproduce the bytes used for
parity.

Chosen: record delivery mechanics, consumer overlay, and effective
template-overlay roles with immutable commits or image digests, clean-tree
proof, file inventories, content digests, ordered overlay/exclusion rules, and
the resulting tree digest. The clean LandingPage delivery baseline is commit
77209c6. Parity fixtures bind to the manifest identity.

Rejected: **repository names and mutable tags only** — the same record can later
resolve to different content. **copy evidence without a manifest** — origin and
exclusions become unauditable. **embed product data in provenance** — it crosses
the consumer ownership boundary.

Reversibility: moderate. A deliberate new baseline creates a new manifest
identity; an old artifact remains attributable to the old identity.

### 2026-08-20 — Build and merge promote verified staging trees

Context: the LandingPage baseline clears output before building and detects a
protected merge change after copying. Both approaches can leave the last
known-good tree partially destroyed, and neither prevents two writers racing.

Chosen: build and merge use sibling staging trees, complete verification, a
single-writer lease, and promotion with explicit rollback/recovery state. The
authoritative target changes only at promotion; an ambiguous interrupted
promotion blocks later writers instead of being cleaned automatically.

Rejected: **clear and write in place** — a late failure destroys the prior
artifact. **copy then fingerprint** — detection occurs after mutation.
**unguarded concurrent writers** — interleaving can make an artifact no
invocation produced.

Reversibility: moderate. Removing staging is mechanically simple but weakens
the failure and concurrency guarantees; the retained cost is disk space and
copy time.

### 2026-08-20 — Reader mode and text size are controlled browser capabilities

Context: both controls are enabled in the current Portfolio, but their
Docusaurus implementations own global Infima selectors, hard-coded storage
keys, DOM polling, and history monkey-patching.

Chosen: pure controlled renderers own accessible UI and package-namespaced
states. The browser entrypoint applies declared tokens and persists stable
choice ids through caller-supplied DOM/storage ports after hydration.

Rejected: **copy the global implementations** — Docusaurus mechanics and
host-global CSS become package behavior. **remove the controls** — the port
loses enabled presentation. **put DOM/storage access in root** — SSR and
dependency isolation fail.

Reversibility: moderate. New browser adapters are additive; moving effects into
root would be breaking.

### 2026-08-21 — Command paths and local addresses are explicit

Context: the builder requires one explicit configuration per invocation and
leaves host and deployment policy with the consumer. Conventional working
directory, configuration filename, output directory, host, or port defaults
would become public behavior that varies across consumers and tools.

Chosen: every CLI path, host, and port option is required. The repeatable
protected-path option remains optional because an empty protected set is an
explicit merge policy. Relative paths follow the resolution rules in the
public contract; no working-directory discovery selects configuration or
output policy.

Rejected: **conventional path defaults** — current-directory, configuration
filename, and output-directory assumptions become semver-governed policy.
**loopback and fixed-port defaults** — they improve local brevity but silently
select a host and may collide with another service. **environment-derived
defaults** — invocation behavior depends on ambient state not named by the
caller.

Reversibility: moderate before publication and expensive afterward. Adding a
default later changes accepted invocation behavior; removing a published
default is breaking.

### 2026-08-21 — Pre-publication exports materialize incrementally

Context: the version-one contract describes the complete first published
surface, while each implementation slice must leave the package buildable and
testable without absorbing later slices. S10 needs a real packed root and core
stylesheet to verify the Portfolio surface, but it does not implement the
builder, browser, Data.Json, or remaining root declarations.

Chosen: before the first publication, the export map contains only entrypoints
materialized by completed slices. Unmaterialized declarations remain canonical
contract scaffolds rather than runtime placeholders. S10 exposes only `.` and
`./styles.css`, with the root limited to its contracted Portfolio subset.

Rejected: **materialize the complete version-one surface in S10** — it moves
later slices into the first rendering slice and defeats the accepted slice
boundaries. **publish throwing placeholders for later entrypoints** — an export
would exist without usable behavior and could be mistaken for implemented API.
**withhold all package exports until version one is complete** — it prevents
packed-consumer and dependency-isolation evidence from being established
incrementally.

Reversibility: cheap before S10 lands. Afterward, reversing requires either
invalidating its accepted package evidence or moving later-slice work into S10;
the policy creates no compatibility promise after the first publication.

### 2026-08-21 — Link destination selection is capability-local

Context: S10 requires deterministic Portfolio selectors to emit no destination
for a technology or project whose link capability has no `href`. The contract
defined that behavior but no public selector signature.

Chosen: expose `selectLinkDestination`, accepting a `LinkCapabilityV1` and
returning `string | undefined`. It returns the already-validated href unchanged
or `undefined` and does not traverse a Portfolio model, normalize a destination,
or infer a route.

Rejected: **select every destination from a complete Portfolio model** — it
couples a small eligibility rule to one renderer's traversal and produces a
larger projected result. **leave eligibility inside renderers only** — it does
not satisfy the contracted selector criterion and invites duplicate behavior.

Reversibility: cheap before publication and breaking afterward because the
function name and signature are part of the root export.

### 2026-08-21 — Builder provenance is selected by the package version

Context: S11 requires every build to validate the recorded extraction
provenance, but neither the public configuration nor the explicit command
arguments identify a manifest. Allowing implementation to invent a lookup rule
would make artifact identity depend on uncontracted process state.

Chosen: each installed builder package carries one tracked three-role manifest
and resolves it relative to its own implementation. The executing package
version selects that evidence; consumer configuration, command arguments, the
working directory, the consumer root, and environment variables cannot replace
it. Normal operations validate the bundled record offline, while deliberate
maintainer capture produces a new record for a later package build.

Rejected: **add a manifest path to consumer configuration** — it assigns the
package's implementation provenance to the consumer and lets equal package and
configuration versions select different derivation evidence. **add a required
CLI argument** — it creates the same substitution seam and expands every
provenance-validating command. **discover a path from the working directory or
consumer root** — invocation location becomes hidden policy and a packed
consumer can resolve different evidence from the same package.

Reversibility: moderate. A future consumer-selectable provenance input would
add public configuration or command surface and would require artifacts to
distinguish package evidence from caller-supplied evidence.

### 2026-08-21 — The browser entrypoint owns the route hydration transition

Context: S12 requires browser sources to settle before matching-shell hydration
and permits publication only after that hydration commits. The existing
browser-source gate scaffold exposed snapshots, refresh, subscription, and
disposal but no operation that could own or prove the settle, hydrate, and
publish ordering.

Chosen: `./browser` exposes one route-level coordinator that validates the
shared root bootstrap contract, matches its ordered browser source ids to
explicit source definitions, settles the complete set, hydrates the compiler's
unresolved boundary, combines the revalidated build models with the settled
browser models in declared composition order, and publishes one aggregate
result from the hydration commit. The coordinator also owns refresh generations
and disposal. Builder and browser remain sibling entrypoints; the bootstrap
schema and validator live in root rather than making either optional entrypoint
import the other.

Rejected: **expose only a low-level source gate** — generated client code would
own the critical ordering and could publish before commit. **put the complete
coordinator only in generated code** — the lifecycle would have no reusable or
directly testable package surface. **make browser import builder for bootstrap
validation** — Node/Vite dependencies could enter the browser graph and the
optional entrypoints would no longer depend inward independently.

Reversibility: moderate before publication and expensive afterward. The
coordinator, aggregate states, bootstrap ownership, and lifecycle errors become
semver-governed browser behavior.

### 2026-08-22 — Projects sort choices are a small, package-recognized enum

Context: `ProjectsViewModelV1.sortChoices` declares `{id, label}` pairs and
`ProjectsQueryV1.sortChoiceId` selects one, but the contract left the actual
reordering behavior for a given id undefined — the type alone cannot say what
"newest" or any other id does to project order, and S14.2 requires an exact,
deterministic result.

Chosen: `filterProjects` recognizes a closed set of two sort ids it implements
itself — `"newest"` (ongoing projects first, then by declared period end/start
descending) and `"title"` (ordinal ascending, no locale comparison, per the
existing "time and locale dependencies are explicit" decision). A consumer's
`sortChoices` entry must use one of these ids or `validateProjectsViewModelV1`
rejects it as `view.unknown_sort_choice`; an unrecognized `sortChoiceId` on a
query (e.g. from a stale saved preference) falls back to declaration order
rather than throwing, consistent with S14.4's unknown-saved-choice recovery.

Rejected: **no built-in semantics** — leaves sorting entirely to the consumer
and makes `sortChoices`/`sortChoiceId` decorative rather than functional;
asked and rejected in favor of the fixed enum. **open consumer-defined sort
ids with a comparator capability** — adds a function-typed contract field and
a new capability boundary this slice's acceptance criteria do not call for.

Reversibility: moderate. Adding more recognized sort ids later is additive;
changing "newest"'s or "title"'s ordering after a release is a compatibility
break under P16.

### 2026-08-23 — Kit sync 9911712: adopt two upstream AGENTS.md changes verbatim

Context: `/kit-sync` fast-forwarded `~/.agent-kit` from `ba2fe6e` (2026-08-21) to
`9911712` (2026-08-22), 11 commits. Diffing the kit's `AGENTS.md` at both shas
isolated exactly two upstream changes not yet present in this repository's copy
(the rest of the byte-diff was this repository's own pre-existing project
content, already reconciled at the 2026-08-20 install).

Chosen: add the `/install-code-review-agent` row to the Command routing table,
and update the PR-opening carve-out sentence to name `/install` and `/kit-sync`
(via `INSTALL.md` phase 4 step 8) and exclude `/install-all`, matching the
kit's current wording verbatim.

Rejected: **skip either change** — both reflect real upstream behavior (a new
command, and this very sync command now opening PRs), so skipping would leave
the contract silently stale rather than deliberately customized.

Reversibility: cheap. Both are additive/textual with no dependents elsewhere
in this file.

### 2026-08-23 — `./data-json` is React 18 only until Data.Json's peer range widens

Context: `subzerodev-data-json@0.2.0` declares an optional `react` peer of
`^18.3.0`, and npm enforces an optional peer whenever the package is present in
the tree. Installing it beside this package on React 19 fails with `ERESOLVE`
(reproduced against `react@19.2.8`/`react-dom@19.2.8`) unless the consumer
passes `--legacy-peer-deps` or `--force`. Root `peerDependencies` cannot
express a narrower React range for one export subpath than the rest of the
package, so this cannot be fixed by editing `package.json` alone.

Chosen: state the combination as React 18 only for the `./data-json` entrypoint
specifically, as a documented fact rather than a package.json range change. No
compatibility promise changes: `design/20-contract.md` § Compatibility and
dependencies already leaves the Data.Json range as "a release input verified
against installed declarations and packed fixtures," not a fixed range stated
in the contract text, so this needs no `/contract` amendment. The S16 packed
fixture is already pinned to React 18.3.1, so the install it verifies matches
this decision.

Rejected: **widen the peer range in the Data.Json repository** — outside this
repository's control and not something this package can commit to on a
timeline. **Narrow the root React range this package advertises to `^18.0.0`
everywhere** — root, `./browser`, and `./builder` have no such constraint;
narrowing them to match `./data-json` would be a real compatibility-promise
regression for consumers who don't use Data.Json at all.

Reversibility: cheap. Lifted the moment Data.Json's own peer range widens to
include React 19 — no code or contract change required on this side to revert.

### 2026-08-25 — The Pages workflow declares the `github-pages` environment

Context: P33 and `design/20-contract.md` § Delivery assets both stated that the
reusable workflow supplies no environment, while
`.github/workflows/deploy-pages.yml` has always declared
`environment: name: github-pages` on its deploy job. The file's own header
comment and `README.md` repeated the contract's claim rather than the file's
behaviour, and `test/delivery.test.mjs` asserted the absence of a trigger and a
concurrency group but never of an environment, so nothing caught the
contradiction. A GitHub Pages deployment is gated on an environment:
`actions/deploy-pages` documents `github-pages` as the target and notes a
different name is possible but not recommended. There is no unenvironmented
form, so the blanket prohibition was unsatisfiable for a Pages deploy job.

Chosen: carve the environment *name* out of P33, S21.3, and the Delivery assets
paragraph, and state why - a platform requirement, not a policy choice. What a
caller owns about an environment is its protection rules: which refs may deploy
and under whose review. The workflow declares none of those, so the ownership
boundary the invariant exists to protect is intact; only its wording was wrong.
The correction is descriptive in `README.md` and the workflow comment, and the
missing `test/delivery.test.mjs` assertion now pins the declaration so the two
cannot drift apart again.

Rejected: **an optional `environment` workflow input defaulting to
`github-pages`** - it relocates the hardcoded name into a default rather than
removing it, adds a public input on a semver-governed asset that essentially no
caller will set, and `actions/deploy-pages` discourages a non-default name.
**Deleting the `environment:` block so the workflow matches P33 literally** - it
makes the contract true by making the delivery asset non-functional, which
inverts what the invariant is for.

Reversibility: cheap. The carve-out is four sentences and one test assertion; it
reverts by restoring the prohibition, though only alongside a workflow that no
longer deploys to Pages.

### 2026-08-25 — The Pages workflow checks its composite action out by caller-named repository and ref

Context: `.github/workflows/deploy-pages.yml` invoked its own composite action
as `uses: ./` twice, with an inline comment asserting that a relative reference
resolves against the reusable workflow's own repository. It does not. GitHub
documents that a called workflow's actions run as if they were part of the
caller workflow, with `actions/checkout` checking out the caller's repository
rather than the called workflow's; `actions/toolkit#1264` is the open issue for
the resulting gap, which includes a called workflow being unable to read the ref
it was invoked with. The workflow therefore looked for `action.yml` at the
consumer's repository root and could not have worked for any caller. Nothing
executed it - the action/workflow gate parses structure only - and
`test/delivery.test.mjs` asserted exactly two `uses: ./` references, so a
passing test pinned the defect in place.

Chosen: add `action-repository` and `action-ref` as required, undefaulted
workflow inputs, check that repository out into `.portfolio-action`, and
reference `uses: ./.portfolio-action`. Neither input may acquire a default:
defaulting the repository would embed this package's own repository identity,
which the brief's ownership boundary excludes, and defaulting the ref would
silently run an action version the caller did not select. The workflow removes
the scratch checkout before `upload-pages-artifact` runs, because `target-dir`
may legitimately be the repository root and no part of this package's own
repository may reach the deployed site.

The cost is real and accepted: the caller states the repository and ref twice -
once in the `uses:` line selecting this workflow, once in `with:` - with no
mechanism keeping them in sync, so a mismatched `action-ref` runs a different
action version than the workflow expects. That duplication is the
`actions/toolkit#1264` gap itself, not something this repository can close.
Callers must also be able to read `action-repository` with their own
`GITHUB_TOKEN`; a private action repository would need a token input this
workflow does not declare.

Rejected: **inline the install-and-invoke steps in the workflow and drop the
action reference entirely** - the action is only `setup-node` plus a global
install of the caller's exact version, so nothing it does is repository-local
and the workflow could have done it directly with no cross-repository reference
at all. Rejected because it puts the invocation logic in two places, and the
duplication it removes is between caller inputs rather than inside the package.
**Pin the action as `owner/repo@ref` inside the workflow** - it hardcodes this
package's repository identity and a version the caller did not pin. **Drop the
reusable workflow and ship only the action** - the brief's required outcome
names both assets, so this is a scope reduction rather than a fix.

Reversibility: moderate. The two inputs are public surface on a semver-governed
asset, so removing them later - which is what adopting the inlined alternative
would mean - is a breaking change for every caller that has adopted them.

### 2026-08-26 — Kit sync d2ff850: adopt five upstream AGENTS.md policy changes verbatim

Context: `/kit-sync` fast-forwarded `~/.agent-kit` from `9911712` (2026-08-22) to
`d2ff850` (2026-08-25), 15 commits. Diffing the kit's `AGENTS.md` at both shas
isolated five upstream policy changes not yet present in this repository's
copy; the rest of the byte-diff was this repository's own pre-existing
project content and reworded sections from earlier installs.

Chosen: (1) retire the "High volume" tier, folding its task list (summaries,
formatting, changelogs, commit messages, PR descriptions, mechanical triage)
into the Implementation row, and drop the now-orphaned high-volume escalation
clause; (2) `/code-review` now defaults to `high` effort unconditionally and
always passes `--fix`, committing/pushing the result under the existing
branch-delegation rule; (3) generalize branch/PR delegation from "non-default
branch" to "no work lands on the default branch, ever" — a fresh branch is
created before the first edit of any change, for any work, not only the four
named commands; (4) rename `/done` to `/clean` throughout the routing table
and the branch-cleanup delegation bullet, and delete `.claude/commands/done.md`
now that `clean.md` supersedes it (`RemovedUpstream` per `Sync-Kit.ps1`); (5)
update the Vendor model aliases section — drop the retired `Luna` row, and
reclassify `GPT-5` as a bare family prefix that must resolve via session
configuration rather than the self-reported name, per the kit's tightened
Codex tier-resolution rule. The reference to `codex/PROFILES.md` this last
change carries into the file is a dead link in this repository today, since
Codex profiles remain un-installed (2026-08-20 decision, no evidence of Codex
use) — accepted as-is because the surrounding table already documents Codex
tiers generally, and the link becomes live the moment that decision reverses.

Rejected: **skip the branch-delegation generalization** — it is the one change
with real behavioral weight, but the repository's actual practice (per the
2026-08-25 session log) already starts every change on a branch before
editing; declining to record the upstream rule would leave the written
contract behind the practice it is meant to describe. **keep `/done`'s
routing row for continuity** — the command file is gone from the kit and
`.claude/commands/done.md` was deleted in this same sync, so a routing row
for a nonexistent command would be dead documentation immediately.

Reversibility: cheap to moderate. Items 1, 2, 4, and 5 are textual/additive.
Item 3 (branch delegation) changes what "starting work" means for every
session in this repository and would need a deliberate rollback if it proves
too aggressive for small doc-only edits.

### 2026-08-30 — Kit sync 5095a55: adopt four upstream AGENTS.md additions verbatim

Context: `/kit-sync` fast-forwarded `~/.agent-kit` from the previously recorded
`d57880d` to `5095a55`, 12 commits (branch `main`, cloned/tracked all along —
no fresh clone needed). Diffing the kit's `AGENTS.md` at both shas isolated
four upstream additions not yet present in this repository's copy; each landed
in a passage this repository had not customized, so absorbing was a clean
upstream update rather than a fork against project-specific wording. The rest
of the kit sync (`.claude/commands/{clean,contract,design,kit-help,reconcile,
redteam,track}.md`, `.claude/commands/next.md` new, and nine `tools/*.ps1`
files) applied outright via `tools/Sync-Kit.ps1` as clean Added/Updated rows —
no Divergent-Skipped, Collision-Skipped, or Unmigrated-Blocked rows in its
report, so nothing else needed a decision.

Chosen: (1) tighten the Vendor model aliases section's tier-resolution order —
check the `AGENTKIT_TIER` environment stamp first (set by
`tools/Invoke-CodexCommand.ps1`, now updated in this same sync), falling back
to session configuration only when the stamp is absent or names no tier this
repository's table carries; (2) add the `/next` row to the Command routing
table, alongside `.claude/commands/next.md` (new, taken outright as a core);
(3) add the narrow default-branch exception for derived design-state records —
a commit touching only `design/state/work/`/`design/state-index.md` paths
written by `tools/Update-WorkMirror.ps1` or `tools/Update-DesignProjection.ps1`
in the same run, with `git status` showing nothing else modified and
`tools/Test-DesignState.ps1` reporting clean, may land straight on the default
branch with no pull request; (4) extend `/clean`'s branch-deletion delegation
to force-delete a squash-merged branch, gated on
`tools/Invoke-DoneHousekeeping.ps1`'s `SquashMergeCandidates`/
`TipAheadOfMergedPr` comparison (headRefOid match required); and add the new
"Writing a design-state record" section in full, since this repository's own
`design/state/` tree exists (`design/state/work/`) and the section's applicability
condition is met.

Rejected: **skip items 3–5** as not-yet-wanted — rejected because this
repository's `/track` runs already depend on exactly the mechanism these
items describe (`design/state/work/` mirroring, `Invoke-DoneHousekeeping.ps1`'s
squash-merge detection), so leaving the contract silent on rules the tooling
already assumes would widen the doc/tree gap the kit's single-ownership
principle exists to close.

Reversibility: cheap. All four are additive text in previously-unmodified
passages; none narrows or widens an existing rule this repository had already
customized.

### 2026-10-06 — Remove the per-repository SessionEnd cost hook
Context: `.claude/settings.json` ran `pwsh … tools/Measure-Session.ps1` on `SessionEnd`, but that script no longer exists — it left this repository when the kit moved to a single home install, and the kit later ported it to Node as `measure-session.ts` — so the hook failed at the end of every session. The kit's setup installs one global `SessionEnd` hook in `~/.claude/settings.json` that logs every project.
Chosen: remove this repository's `hooks.SessionEnd` entry, in the AgentKit sync to `v2026.10.06.1`. Nothing else in `settings.json` changes.
Rejected: point it at `measure-session.ts` — the global hook already runs that script, so every session would be logged twice; leave it — it keeps failing at every session end.

### 2026-12-29 — The brief becomes composable UI for client sites

Context: the CV, Projects and Home features live outside the package, and the
package cannot be used to assemble a different site.

Chosen: replace the builder brief. The builder is built and keeps its
obligations; its design and contract text stays in the documents under its own
headings.

Rejected: **a separate package for blocks** — templates and blocks must share
one implementation. **remove the builder's design text** — the code still has to
meet it.

Reversibility: moderate. Nothing is published.

### 2026-12-29 — One filter engine, simple blocks

Context: default pages and hand-assembled pages must filter identically, and
history timing must be provable.

Chosen (by the owner): one pure engine for parsing, selection, dates and
results; blocks that display values and report actions; one controller that owns
the pending write.

Rejected: **extend the current URL controller** — each host would wire
selection and dates itself. **a React provider with connected blocks** — filter
blocks would work only inside it, and timing would be tested through rendering.

Reversibility: expensive after publication, since both the blocks' props and the
engine are public.

### 2026-12-29 — Version-one models grow by optional fields

Context: Portfolio needs fields the models lack, and the validators are strict.

Chosen: optional fields, new CV section kinds, and a wider CV period. Links
attach by label to the existing string lists.

Rejected: **version-two models** — two validators and render paths for no
published consumer. **tags as objects** — it changes the type inputs use today.

Reversibility: moderate until the first release.

### 2026-12-29 — Site differences are policy options

Context: Portfolio and the client search, select, date and write history
differently.

Chosen: a closed policy with a generic default. Old-link translation is one
resolver function supplied by the host, and unmatched old links use a hidden
category that the host declares under a constant id.

Rejected: **a Portfolio mode** — a consumer's rules in shared code. **a callback
per rule** — tested logic would move into each site.

Reversibility: moderate. New options are additive; changing one is not.

### 2026-12-29 — Hosts report only navigations they did not make for the controller

Context: a delayed write must never reach a history entry the person has left.

Chosen: the port excludes the controller's own writes, so every report cancels
the pending write.

Rejected: **compare URLs to spot an echo** — neighbouring entries can share a
URL. **listen to browser history directly** — it bypasses the host's router.

Reversibility: moderate; it is part of every host's integration.

### 2026-12-29 — Descending title is a recognized sort

Context: the reviewed plan's gate cases choose descending title. The live site
has no sort control, and only `newest` and `title` were recognized (2026-08-22).

Chosen (by the owner): add `title-desc`. Only the Portfolio test site shows the
control.

Rejected: **force the same writes with a facet or Updated** — the owner
kept the plan as written.

Reversibility: cheap before publication.

### 2026-12-29 — Clear All keeps the sort choice

Context: the plan defines Clear All as a return to the clean selection and does
not mention sort.

Chosen: clear search, facets and Updated only. Sort orders results; it does not
hide any.

Rejected: **reset sort too** — a person would lose an ordering that filters
nothing.

Reversibility: cheap.

### 2026-12-29 — A go or no-go decision separates proof from extraction

Context: most cost follows the first working composition.

Chosen: S22 and S23 end in a gate record. S24 waits for the owner's decision,
and S28 waits for licence, ownership and authorization to publish.

Rejected: **run the plan straight through** — the owner would decide after the
cost was spent.

Reversibility: cheap.

### 2026-12-29 — Round 4 Portfolio parity and the decision gate

Portfolio has Updated and orders projects by last-modified date. S23 uses
Updated to force the child and colliding-tag round trips. The existing
`newest` and `title` ids remain available to hosts. This supersedes “Descending
title is a recognized sort.”

Portfolio registers distinct fixed missing-category and missing-subcategory ids
through public policy on every load. Both survive canonical reload and retain
their distinct empty presentations. This supersedes the single hidden-category
approach in “Site differences are policy options.” The case tables in the
[public contract](20-contract.md#fixed-acceptance-cases) own the expected
rendering, filter behavior and canonical history evidence.

S22 and S23 deliberately cover the high-risk Projects behavior and independent
client install before the go or no-go. The earlier gate decision remains in
effect with this scope clarification. Full Projects parity, the remaining
features and release follow only after a passing gate and the owner's go.

### 2026-12-30 — The gate proves composition from small pieces and a data-source switch

Context: S23 proved that a client can reuse a whole `RoleTimeline`. It did not
prove that a client can assemble one page from pieces of Home, Projects and CV,
or change where that page's data comes from. Summary, achievements and education
had no public block.

Chosen (proposed by the owner): add composition and data-source cases (M1-M4, M7) to S22 and S23 beside the existing
parity checks. Single roles and education entries become public blocks, and
every CV section gets one. The host loads and maps its JSON, bundled or over
HTTP.

Rejected: **`RoleTimeline` with one role as the single entry** — it brings the
list's markup with it. **blocks that load their own data** — each would need
loading and error behavior, and a page could mix data from two moments. **leave
the case to S27** — the owner would decide on the gate without knowing whether
free composition works.

Reversibility: cheap before publication.

### 2026-12-30 — Clients can choose and reorder sections in JSON

Context: the composition proposal assumed that developers own layout and JSON
supplies only content. The owner was asked who controls page layout.

Chosen (by the owner): clients too, through JSON. `ComposedPage` renders a
validated section list that selects from supplied content by kind and item id.
M5 and M6 test reordering and rejection in S23. Developers can still arrange
blocks in code. An editing interface remains a non-goal.

Rejected: **developer-owned layout only** — clients would need a code change to
move a section. **content inside each section** — reordering would edit
content. **a component tree with props in JSON** — every block prop would
become a persisted format. **skip invalid sections** — part of a page would
vanish without an error.

Reversibility: moderate; client JSON files depend on the format once published.

### 2026-12-30 — Red-team corrections to composition and JSON layout

Context: a review of the two decisions above found 18 problems. The owner
decided F1-F5 and F7-F16 one at a time. F6 and F17 are settled by F4. F18 was a
formatting error.

Chosen (by the owner):
- F1: entries keep the package's title-first markup and are styled to match
  Portfolio. The order difference is recorded.
- F2: education is titled by school, with the degree as an option.
- F3: the expected result lists all text on the client page.
- F4: S23 compares the whole Home and CV pages, so S23 builds their blocks.
- F5: the JSON layout has a required version.
- F7: category ids are checked only when the page supplies categories.
- F8: the package's source functions support the composed page.
- F9: items can be selected in every list, including achievements, badges and
  chips.
- F10: a section with empty content is left out.
- F11: a missing rich-text slot rejects the page.
- F12: the intro is first or absent.
- F13: section ids are restricted and are link targets.
- F14: the page is a neutral container.
- F15: composition cases have their own evidence record.
- F16: a failed HTTP load shows the bundled page with a visible notice. This
  also applies when the served layout or content is invalid.

Rejected: **the reference's markup order, or an order setting** (F1). **degree or
school everywhere** (F2). **checking only listed items** (F3). **comparing only
four pieces before the gate** (F4). **an optional version** (F5). **never or always
checking categories** (F7). **client-only loading** (F8). **whole-list
achievements and chips** (F9). **rejecting empty sections** (F10). **dropping the
text silently** (F11). **an intro anywhere, or always required** (F12). **ids that
only tell sections apart** (F13). **a main element in the page** (F14).
**loosening the Projects record** (F15). **an error state on every failed load**
(F16).

Reversibility: F1, F2, F5, F9 and F13 are moderate once clients publish JSON or
styles against them. The rest are cheap before publication.

### 2026-12-30 — Four gate checks closed after the owner's review

Context: the owner reviewed the corrected design and found four checks that
could pass without proving what the plan promises.

Chosen (by the owner):
- M7 requires single entries and cards imported from the installed package and
  rendered outside a list block.
- M10 requires the package's source functions to load the composed page, with a
  valid response and a validated fallback that retains the error.
- M11 makes the missing rich-text slot a gate case.
- The composition record is a tree with section ids. The orders M1 may accept
  within an entry are listed and frozen before scoring.

The list applies the title-first decision (F1) to CV projects and career
periods too, because the reference also puts their year or period first.
The owner confirmed both.

Rejected: **matching text alone** — a one-item list or an empty wrapper would
pass. **a comparator that reorders any entry** — it would hide a real move.

Reversibility: cheap; evidence is not published.

### 2026-12-30 — Filters show correct found counts during a search

Context: the contract expected the reference to confirm the found counts in G3
search. The S22 capture shows that the reference counts 0 for every category and
technology during any search, even when results are listed.

Chosen (by the owner): the package shows the correct counts, as G3 search
already states. The reference's zeros are recorded as an intended difference in
`fixtures/expected/legacy-differences.json`.

Rejected: **copying the zeros** — it matches the reference and misleads visitors.

Reversibility: cheap before publication.

### 2026-12-30 — Text size has an optional one-button form

Context: the package drew text size as one button per size, and Portfolio's
live header has a single button that moves to the next size. It was the only
difference left in the closed header (S24.4).

Chosen (by the owner): `TextSizeControl` accepts `presentation: "cycle"`. The
default stays one button per size, so existing hosts see no change. The button's
name comes from the model's own labels, so the package adds no wording.

Rejected: **three buttons in Portfolio's header** — it needs no new prop and
changes how the header looks. **a button of the site's own** — each site with
this header would repeat it.

Reversibility: cheap before publication.

### 2026-12-30 — Two differences from the live CV are accepted

Context: S25.6 asks for matching CV screenshots or a recorded, approved
exception. Two differences remained, named in `fixtures/evidence/cv-record.json`.

Chosen (by the owner): both stay. On a phone, a place that does not fit beside
its dates moves to the next line whole, where the live page breaks it after the
slash. The label "Impact:" is not bold, because the package takes the impact as
plain text.

Rejected: **a bold label only** — it adds to the public interface. **matching
both exactly** — it also changes the entry's markup for one line break.

Reversibility: cheap before publication.

### 2026-12-30 — A closed card says how many tags it hides and always has View more

Context: the contract gave a card View more only when it hides tags, and no
sign of how many. The live Projects page shows "+2" after the visible tags and
has the button on every card, where it also opens a shortened summary.

Chosen (by the owner): with `collapsedTagCount` a closed card ends its tag list
with the hidden count, and every card has View more. Without it, nothing
changes.

Rejected: **the count alone** — the one project with fewer than four tags could
not open its summary. **neither** — a visitor can't see that there is more.

Reversibility: cheap before publication.

### 2026-12-30 — The names under a technology are a list in a box
Context: `TechStack` showed the names under a technology, such as Dapper under
ORM, as one line of text separated by commas. The live Home page shows them as
labels in a box titled with the technology's name. The live box opens only on
hover, and tapping a linked technology on a touch screen leaves the page.
Chosen: a list in a box that opens on hover and on keyboard focus, with the
technology's name repeated at the top for the eye only. A device without hover
lists the names under the technology all the time. The owner chose this.
Rejected:
- **A separate arrow button that opens the box on touch screens** — the phone
  page would keep the live length, but the arrow would have to leave the link
  and every technology would gain a second control.
- **The line of text** — it does not match the live page.
Reversibility: moderate. The markup under a technology changes, in an entry
point that is still a prerelease.

### 2026-12-30 — A long project title on Home wraps, unlike the live page
Context: S27.5 asks for matching Home screenshots or a recorded, approved
exception. On the live page a long title in Recent Projects stays on one line
and pushes the round GitHub link out of the card, where it is cut off.
Chosen (by the owner): the title wraps, so the whole title and the link stay
visible at desktop and phone widths. It is named `long-title` in
`fixtures/evidence/home-record.json`.
Rejected: **match the live page exactly** — the first recent project's GitHub
link can't be seen.
Reversibility: cheap. It is the Portfolio's own styling.

### 2026-12-30 — Projects matches the live page exactly
Context: S26.12 asks for matching Projects screenshots or a recorded, approved
exception. Two differences were offered: a readable Back to Filters in the dark
theme, and View more on one line beside a long date.
Chosen (by the owner): neither. The Portfolio fixture copies the live button,
whose dark text has the colour of its background, and lets View more break in
two. To lay out both as the live page does, a card's date and View more now
share a `szd-portfolio-project-footer` element. The package's own stylesheet
gives it no layout.
Rejected:
- **Accept both** and **only the readable button** — the page would differ from
  the live one.
- **Style the two siblings without the element** — a grid does not shrink the
  date and the button in the live proportions, so they break at other widths.
Reversibility: cheap before publication. The colour and line break are the
Portfolio's own styling.

### 2026-12-30 — The package is released like Masthead
Context: S28 waited for the licence, the registry and the owner of the package
name. The package was marked `UNLICENSED` and had no licence file. Masthead and
Presentation are on public npm under MIT, owned by the npm account
`therunningdev`.
Chosen (by the owner): the same for this package. The first version is
`0.1.0-beta.1` under the `beta` tag, because the design asks for a prerelease.
Publishing still needs the owner's approval of the exact checked file.
Rejected: **private or restricted distribution** — a client site would need to
sign in to install it. **a stable first version** — "./blocks" is prerelease
API, and no real site uses it yet.
Reversibility: expensive once published. A public version can't be fully taken
back, and copies keep the MIT terms.

### 2026-12-30 — The builder records the version it is
Context: the artifact record's `packageVersion` was the fixed text
`0.0.0-development`, so every release would have named the wrong version.
Chosen: the builder reads its own `package.json`.
Rejected: **write the version in the source at each release** — two copies that
can differ.
Reversibility: cheap.

### 2026-12-31 — A tag link needs the exact tag
Context: the Portfolio adapter copied the live site's rule, which links a name
when any tag contains it. The Projects filter matches a whole tag. `Ops` opened
an empty page, and names of several words had no link. Projects matches the live
page, with this link kept broken on purpose for parity.
Chosen (by the owner): correct the link rule in Docs-Template and in the
adapter, with the same tag key on both sides. The corrected state is a second
baseline: a locally built reference, labelled pinned reference parity, on the
data published on 2026-12-30. The first baseline is left as recorded.
Rejected:
- **Keep parity with the deployed site** — it keeps links that open nothing.
- **Re-record the first baseline** — P49, and it would hide what the deployed
  site did.
- **A SQL alias or fuzzy matching** — a link would promise projects that do not
  carry the tag.
Reversibility: cheap.

## Open
