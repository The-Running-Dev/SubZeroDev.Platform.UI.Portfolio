# Portfolio package architecture: composable UI and static builder

This design follows the brief's reset to composable UI for client sites. It
adds one filter engine and a set of simple display blocks, and builds the
default pages from those same blocks. The approved approach is recorded in
`design/90-decisions.md` (2026-12-29).

The static builder that this document previously described alone is built and
keeps its obligations. Its architecture is retained below in the subsections
marked *Standing builder*. Where the two meet, the composable UI text governs
the presentation surface and the builder text governs building, artifacts and
delivery.

Two consumers prove the design. The **Portfolio fixture** is a Docusaurus host
using the default pages, compared with a pinned reference. The **client
fixture** is a plain React host for a fictional designer, assembled from
blocks. Both resolve the same tarball. The client maps its own complete
catalog, uses the generic Projects policy, and provides routes and history
through documented inputs. It runs from an independent production install
outside the repository. Neither fixture nor its adapter is part of the package.

## Data model

### Composable UI: what grows

Existing version-one models gain optional fields. No existing field changes
meaning, and every input the builder accepts today stays valid.

| Entity | Added | Ownership and notes |
| --- | --- | --- |
| link | root-relative site paths, with query and fragment | The host supplies the final path, including any base path. The package never adds one. |
| project card | subcategory ids, an updated instant, links for its existing tags | Host data. The updated instant drives filtering, badge, statistics and age. |
| Projects catalog | subcategories, tag choices, date choices | Host data. A subcategory names its parent and has an id unique across the catalog, such as `frontend/react`. The package never parses that id. |
| CV period | an optional display string, or a display string alone | The display string is printed exactly. Without it, current formatting applies. |
| CV role, project, contribution | location, company site, year, links for technologies | Host data. |
| CV sections | technology overview, contributions, career timeline, quote | New section kinds next to the existing five. |
| Home categories and technologies | icon, description, link, category label, sub-technologies | Host data. |

A tag stays a plain string. A link is attached to a string that is already in
the list, so there is never a second list of tags that could disagree with the
first.

### Projects query

The query is the complete filter state. It is held in memory and its only
persisted form is the URL.

| Field | Type | Meaning when absent or empty |
| --- | --- | --- |
| search | text | no search |
| category ids | list of catalog ids | no category filter |
| all categories | flag | the clean view; when set, the person chose All explicitly |
| subcategory ids | list of catalog ids | no subcategory filter |
| tags | list of strings | no named-tag filter |
| tagged | flag | not limited to tagged projects |
| updated | one known date-range id | the contextual default applies |
| sort choice | one known sort id | the configured default, else input order |

Named tags and the tagged flag are exclusive: named tags win.

### Projects policy

A policy is a host-owned, in-memory value that selects among behaviours the
package implements. It holds no Portfolio names. The generic policy is the
package default; Portfolio's adapter supplies a different one.

| Choice | Generic | Portfolio |
| --- | --- | --- |
| search scope | search and facets intersect | search covers the whole catalog; facets are kept but not applied |
| search matching | today's package matching | each field on its own, as today's site does |
| disabled during search | nothing | Categories, Technologies, card tag buttons and Updated. Tags stays enabled. |
| facet selection | each facet is separate | a new dropdown option replaces all facets. Only the active card tag button toggles off. |
| dates | off; `updated` is not the package's key | on, with contextual defaults and the named-tag bypass |
| explicit All | same as clean | kept as `categoryIds=` |
| old links | none | a data-derived resolver for `filter` and two reserved zero-member ids supplied by the adapter before parsing |
| order | the host may configure an existing sort | last modified descending (`newest`), with no sort control |
| URL writes | push for facets and clear, delayed replace for search | delayed replace for facets and search, immediate replace for Updated |

During Portfolio search, changing Tags replaces the stored facet but keeps
catalog-wide search results. Clearing search applies the new tag. Disabled
facets display their found-of-total counts, including zero, and cause no URL
writes. The clean and any-tag states share the Tags dropdown's All label and
tagged count. They differ in whether untagged results are eligible.

Register the two missing-facet ids before both legacy and canonical parsing.
They represent distinct missing category and missing subcategory views and
never enter the real choices or catalog statistics. The policy supplies the
ids and the renderer uses the selector's outcome to choose the reference empty
presentation.

### Derived results

Results are never stored. They derive from catalog, query, policy and clock:
ordered projects, visible and total counts, choices with counts and selected
state, active-filter summary, displayed date range, effective date range,
disabled controls, and catalog statistics. Statistics always describe the full
catalog: total, recently updated, technologies (subcategory buckets) and
average age.

The displayed and effective date ranges are separate values because they
differ: a search shows All Time, and named tags on their own show the chosen
range while ignoring its cutoff.

### Clock

A clock is one instant plus one named time zone, supplied by the host.
Five rules read it independently:

| Rule | Cutoff |
| --- | --- |
| date filter | calendar months or years back, at midnight in the zone, inclusive |
| recent badge | less than 180 days old |
| recently updated count | six calendar months back at the same time of day, inclusive |
| average age | mean elapsed age in 365-day years, rounded to the nearest integer, ignoring undated records. Zero with no dated records. |
| age label | whole elapsed days, then weeks, months and years |

### Location and pending write

The location is one relative URL owned by the host. The package holds at most
one pending write in memory. It belongs to the history entry on which it was
created and carries the whole query, not a difference.

### Evidence records

The reference manifest, frozen data snapshot, expected results and gate record
are tracked repository files owned by the fixture harness. They are inputs to
tests and are never shipped. A refresh creates a new identity rather than
editing an old record. The [contract's evidence rules](20-contract.md#evidence-records)
govern comparison with the reference and independent canonical expectations.
The gate record ties both package consumers to one tarball and includes
observed input checksums from the reference and Portfolio runs, public
import-graph evidence, and expected and actual values for each mandatory check.

### Standing builder: site configuration, sources and artifacts

The subsections from here to the end of this section describe the builder.

Exact declarations become canonical in the implementation. The fields below
state the semantic information the architecture requires while no declaration
yet exists.

### Portfolio site configuration

One executable, consumer-owned configuration describes one site invocation. It
is loaded as code because validators, projections, render capabilities, and
icon/link adapters are functions; it is not fetched as JSON and never names a
module to execute from remote data.

| Field | Semantic type | Ownership and lifecycle |
| --- | --- | --- |
| configuration version | positive integer | Package-owned compatibility discriminator; validated at load and held in memory |
| routes | ordered, non-empty route declarations | Consumer-owned; order is retained for deterministic diagnostics and artifact records |
| sources | ordered source declarations | Consumer-owned identifiers and policies; package-owned validation and orchestration |
| metadata | explicit site and route metadata | Consumer-owned copy and URLs; absence stays absent |
| presentation | enabled renderer and control declarations | Consumer-owned feature choice using package-owned view contracts |
| styles | ordered style and token capabilities | Consumer-owned branding values and assets; package-owned namespace and cascade rules |
| navigation | explicit link and route capabilities | Consumer-owned destinations; the package derives no cross-route URL |
| public assets | declared asset capabilities | Consumer-owned bytes and identities; validated and contained before use |
| deployment values | optional base path, canonical address, and documentation destination | Consumer-owned and invocation-scoped; no host or deployment decision is defaulted |

Exactly one configuration exists per command invocation. It has no persisted
identity of its own. A canonical digest of its serializable declarations and
the package contract version identifies the configuration in a built artifact;
functions, secrets, headers, and raw source payloads are excluded from that
digest record.

The configuration admits only Portfolio-specific capabilities. It does not
accept arbitrary bundler plugins in version one. A plugin is executable build
policy and could redirect output, widen filesystem access, or mutate the public
DOM outside the package contract; any future plugin seam therefore needs its
own contract and decision.

### Route declaration

A route is the addressable unit of a built site. Its normalized path is its
identity, uniqueness key, navigation target, and output-document location.

| Field | Semantic type | Derivation and persistence |
| --- | --- | --- |
| path | normalized absolute site path | Consumer-declared; validated for uniqueness and containment; persisted as one static document |
| metadata | title, description, and optional explicit social metadata | Consumer-declared; emitted only when present |
| presentation | one package-owned route renderer with validated options | Consumer-declared capability; retained in the client bundle when hydration is enabled |
| required sources | ordered source-identity list | Consumer-declared; resolved to declarations before rendering |
| hydration policy | build-only or browser-gated | Derived from source timing and renderer needs; cannot weaken source validation |

Only declared routes are emitted. The root route is the only path the package
may require; the current Portfolio route set is a consumer fixture, not a
package default. No inherited template page, demo route, documentation route,
Portfolio route, Projects route, or CV route exists unless that fixture
declares it.

### Source declaration

A source declaration is identified by a consumer-owned id unique within the
configuration.

| Field | Semantic type | Ownership and lifecycle |
| --- | --- | --- |
| id | non-empty stable string | Consumer-owned identity; safe diagnostic context, never a URL inference |
| timing | build or browser | Consumer-owned resolution choice; immutable for one invocation |
| resolver input | provider-owned source capability | Consumer-owned map, URL, cache, and refresh policy; credentials never enter public output |
| raw validator | unknown to consumer validation result | Consumer-owned; earns the raw type without throwing |
| projection | validated raw value to unknown candidate | Consumer-owned; package catches a thrown projection |
| view validator | unknown to package validation result | Package-owned; earns the renderer's versioned view model |
| fallback | absent or an explicit view-model candidate | Consumer-owned policy; package-validated and never implicit |

Declarations persist only as consumer source. During a build they become
in-memory resolution records. Browser declarations are compiled into the
browser entry as code; only a public, credential-free provider description may
be serialized into a document.

### Portfolio view models

Package-owned view models are strict, versioned objects. Their identities are
their model family plus version, not the source that produced them. Unknown
fields and unsupported versions fail. Their values live in memory during
resolution and rendering; validated build-time models may be serialized into a
document bootstrap record so the client hydrates the exact server value.

Version one has these presentation families:

- site chrome: masthead identity, desktop and mobile navigation, footer, and
  explicit link capabilities;
- CV: header, section ordering, roles, achievements, projects, education,
  timeline presentation, and safe rich-content slots;
- portfolio overview: header, statistics, categories, technologies, recent
  projects, and consumer-supplied cross-view links;
- viewer-only Projects: categories, subcategories, project cards,
  search/filter/sort/date inputs, statistics, and controlled query state;
- version display: explicit version text, prefix, optional destination, and
  presentation state, with no clock-derived fallback;
- text-size control: declared choices, stable choice ids, labels, scale tokens,
  and the declared default; and
- reader-mode control: controlled enabled state, accessible labels, and a
  package-namespaced presentation variant.

The default Portfolio theme is a declared style capability rather than a theme
switcher model. A controlled theme toggle block exists; theme state and
persistence stay with the host. Giscus, GitHub information and link panels,
administration, authentication, editor controls, the debug panel, and template
documentation/demo surfaces are outside version one.
Adding one is a brief, contract, and decision change rather than an inventory
discovery during implementation.

Consumer copy, icons, assets, raw HTML, URLs, and feature policy are not derived
view-model defaults. Ordinary strings render as text. A rich-content capability
is explicit and owns its own trust boundary.

### Resolution record

Each declaration produces one tagged in-memory record:

    idle -> loading -> ready
                    -> fallback
                    -> error

Ready carries data that passed raw validation, projection, and package
validation. Fallback carries package-validated fallback data plus the primary
error. Error carries no renderable data. Records include the source identity,
ordered validation issues, provider metadata safe for diagnostics, and the
original cause when available. They never include credentials, request
headers, or raw rejected payloads.

For a route, a resolved-source set is identified by the ordered identities in
that route declaration. It exists only when every required declaration has
settled. Composition receives the complete set or does not run.

### Render plan and browser bootstrap

After configuration and build-time resolution, the builder derives an
in-memory render plan. It pairs each route with normalized metadata, its
complete validated build-time model set, a browser-source gate when required,
style order, public assets, and the one presentation composer that owns its
document.

A build-only route is server-rendered from its complete model and embeds the
same validated value for hydration. A browser-gated route server-renders a
deterministic unresolved boundary for the composition that needs browser data.
The browser resolves and validates the whole required set before hydration,
hydrates that same unresolved boundary, and publishes the already-settled
result immediately after the hydration commit. The data renderer therefore
never sees a partial set, and the first hydrated tree matches the static HTML.

### Presentation preferences

Reader mode and text size are browser-owned state over pure controlled
renderers. Each preference has a declared default and a stable choice id. The
browser integration may persist the chosen id through a caller-supplied storage
port and applies only package-prefixed attributes and tokens. Invalid or absent
saved values recover to the declared default after hydration. No package code
patches history methods, polls the DOM, or owns Docusaurus/Infima classes.

### Extraction provenance manifest

The package persists a tracked, immutable manifest for the evidence used to
derive the port. Its identity is the digest of its canonical contents. It
records three baseline roles:

- delivery mechanics: repository identity, immutable commit, relevant file
  inventory, and content digests from the clean LandingPage baseline;
- consumer overlay: repository identity, immutable commit, clean-tree proof,
  and the inventory and digests of Portfolio-owned inputs; and
- effective template overlay: immutable container-image digest, template tree
  inventory and digests, the ordered overlay/exclusion rules, and the digest of
  the resulting clean effective tree.

Mutable tags such as latest may be recorded as observations but never as
baseline identity. The manifest contains no consumer credentials or embedded
product data. Visual, DOM, accessibility, route, and interaction fixtures point
to the manifest identity so a later baseline refresh cannot silently rewrite
what “parity” meant.

### Built artifact

The built output tree is package-owned persisted state. It contains one static
document per declared route, bundled browser assets, explicitly declared public
assets and styles, and an artifact record. The artifact record derives its
identity from package version, provenance-manifest identity, configuration
digest, normalized route order, and emitted file digests. It records source ids,
timing, model versions, and fallback status, but not raw values or secret
provider configuration.

Build staging state and a single-writer lease are temporary persisted state
adjacent to the target. They are removed after success or an ordinary failure.
An interrupted promotion may leave a named staging or recovery tree; the next
writer detects and reports it rather than guessing which tree is authoritative.

## Module boundaries

### Composable UI

    contracts and link rule --> versioned view models --> filter engine (pure)
            |                          |                    |            |
            v                          v                    |            v
    internal primitives --------> public blocks             |    location controller
                                       |                    |    (browser entry)
                                       v                    |            |
                                  page templates <----------+            v
                                                               host location port

| Module | Owns | Depends on | Exposes |
| --- | --- | --- | --- |
| link rule | which destinations may become clickable | nothing in-package | one classification used by validators, blocks and templates |
| filter engine | parsing, precedence, selection, date rules, actions, serialization, results | view models | pure functions |
| internal primitives | section, row, card, tag list, link list, statistic and empty-state layout | link rule, React | nothing public |
| public blocks | one section or control each, its markup, accessibility and class names | primitives, view-model types, React | individually importable components |
| host data source (host-owned) | where the client's JSON comes from, its validation, and the mapping to block props | host loader | typed content for the host's page |
| composed page | rendering the sections a layout lists, in its order; layout validation | public blocks, view-model types | one page component and its validator |
| page templates | default order and composition of Home, CV and Projects; model validation | blocks, engine, validators | the three existing page components |
| location controller | current query, the pending write, incoming navigation, subscriptions | engine, host ports | one controller in the browser entry |
| package stylesheet | block layout defaults and tokens | public class names | the existing stylesheet entry |

The arrows run one way. Blocks do not import the engine: they receive values
and report clicks. The engine does not import React. The location controller
does not import blocks. Templates join engine and blocks but never touch the
location. The root and blocks entries publish the same block implementations;
neither imports the builder, browser or Data.Json entries.

The host owns routes, base path, history integration, theme state, header,
footer, mobile navigation and data mapping. Masthead is a host dependency and
does not appear in the package graph. Inspect installed page, block, browser
and stylesheet graphs, including lazy imports and CSS assets. The browser
entry retains its supported integrations. Each graph must be independent of
either fixture and their private data, routes, aliases and theme. Existing
builder provenance remains compatibility metadata outside the React graph.

### Standing builder

The runtime graph is deliberately layered:

    contracts and validation
            |
            +--> versioned view models --> deterministic selectors
            |                                  |
            +--------------------------------> pure React presentation --> namespaced styles
            |
            +--> resolution kernel <---------- source declarations
                        |                              |
                        +--> browser integration      +--> Data.Json integration
                        |
    configuration declaration ------------------------+
            |
            v
    Node configuration loader --> route planner --> document compiler --> artifact writer
                 |                    ^                    ^                 ^
                 +--> provenance -----+                    |                 |
                 +--> source orchestration ---------------+-----------------+

    static server --> built artifact
    merge engine  --> built artifact + caller deployment tree
    command surface --> loader, planner, compiler, writer, server, merge
    delivery assets --> command surface

| Module family | Owns | Depends on | Exposes |
| --- | --- | --- | --- |
| contracts and validation | validation results, issue paths, stable error categories, tagged resolution states | nothing in-package | framework-neutral contracts |
| versioned view models | strict rendering semantics and package validators | contracts | models and validators accepted by presentation |
| deterministic selectors | sorting, filtering, joins, eligibility, and time-dependent projection through explicit clocks | view models | pure functions |
| pure React presentation | site chrome, page templates, blocks, supporting controls, DOM and accessibility structure | view models, filter engine, React | data-prop renderers and controlled components |
| namespaced styles | package classes, tokens, states, responsive and reader/text-size variants | public presentation contract | explicit style asset; no JavaScript side effect |
| resolution kernel | validation order, projection, fallback, aggregation, and cancellation-independent outcomes | contracts, view models | provider-neutral single- and multi-source operations |
| browser integration | pre-hydration source gate, hydration transition, URL/search state, storage and DOM ports | root public modules, resolution kernel | SSR-safe browser controllers |
| Data.Json integration | provider translation for build and browser source capabilities | resolution kernel and Data.Json public APIs | explicit adapter functions; no global loader or inferred ids |
| configuration declaration | eager structural validation of executable site configuration | contracts and public model types | one Portfolio-specific definition seam |
| Node configuration loader | contained module loading and configuration classification | configuration declaration | one validated configuration per invocation |
| provenance verifier | immutable baseline identities, canonical manifest validation, evidence capture, and fixture linkage | Node filesystem plus maintainer-only repository/registry inspection ports | verified manifest or ordered capture failures |
| source orchestrator | build-time provider execution and ordered aggregation | resolution kernel, configured provider adapters | complete validated source sets |
| route planner | path normalization, uniqueness, route/source joins, style and asset plans | validated configuration, source orchestrator, provenance | deterministic render plans |
| document compiler | the single Portfolio document writer, SSR shell, hydration bootstrap, and Vite compilation | route plans, pure presentation | a staged output tree |
| artifact writer | containment, writer lease, staging, manifesting, promotion, and recovery detection | document compiler output | one committed built artifact |
| static server | read-only path resolution, containment, content types, and route-index serving | built artifact | preview service |
| merge engine | collision analysis, protected-subtree proof, staged deployment-tree composition | built artifact and caller target | committed merged tree or no target change |
| command surface | command arguments and the single choice of operational path | Node module families | build, dev, preview, check, and merge behavior |
| delivery assets | composite action, reusable Pages workflow, and package documentation | published command surface | reusable mechanics without trigger, host, or deploy decision defaults |

The graph is acyclic. Optional integration modules depend inward on the root
contracts; the root never imports Node, Vite, Data.Json, browser, workflow, or
consumer modules. Delivery assets invoke a published command and are not
runtime dependencies. Docusaurus is evidence only and appears nowhere in the
package graph.

There is one document compiler for all declared Portfolio routes. Route kind,
source timing, and whether a data boundary is initially resolved may vary, but
none creates a private HTML writer. There is likewise one operational-path
decision in the command surface; individual commands do not rediscover the
configuration or implement competing build semantics.

## Control flow

### A person changes a filter

1. A block reports the click through its callback. The host passes it to the
   location controller as an action.
2. The engine applies the action to the current query under the policy. If the
   result equals the current query, or the control is disabled, everything
   stops: no state change and no write.
3. The controller publishes the new query at once. Results on screen update
   immediately, whatever the write delay.
4. The controller replaces any pending write with a new one for the whole
   query, using the method and delay the policy gives that kind of action.
5. When the write is due, the engine produces the destination from the entry's
   current URL. Unowned parameters, path and fragment are carried over; the
   package's own keys and the policy's old keys are rewritten. If the URL
   already describes the query, nothing is written.
6. The host performs the push or replace.

### A URL arrives: first load, link, reload, Back or Forward

1. The host tells the controller that the location changed for a reason other
   than the controller's own write.
2. The controller cancels any pending write before anything else.
3. The engine parses the URL: canonical keys first, then old keys only for a
   dimension that has no canonical key. Unknown category, subcategory, sort
   and date ids are dropped. The registered reserved ids are valid canonical
   values. Unknown tags are kept and may match nothing.
4. The controller publishes the query. Arrival never writes, even when the URL
   uses an old form.

Built HTML shows the default view, because a static page cannot know the
query string. The host creates the controller after hydration, so the first
client tree matches the server's.

### A page is rendered

A template validates its model, asks the engine for results where it needs
them, and composes blocks. A section that is absent from the model produces no
markup and no navigation entry. A client page skips templates and places
blocks in its own layout with the same props. It can place a single role,
education entry or project card on its own: list blocks render each item
through the public entry block, so one entry looks the same alone or in a list.
Projects has separate heading,
statistics, results and card blocks. Portfolio supplies the category-summary
subtitle and the callbacks for showing results after an effective dropdown or
Updated change and returning to filters. The host owns the scroll targets and
focus. Both callbacks leave history writes to the filter controller.

### A client page gets its content

1. The host obtains one JSON payload from its configured source, either a file
   bundled with the site or a URL.
2. The host validates its own records and maps them to typed content. It passes
   the payload's versioned layout through unchanged. This step does not know which
   source was used.
3. The package validates the content and the layout together: a supported
   version, known kinds, unique section ids, the intro first when present, and
   only items the content supplies.
4. The composed page renders the listed sections in order.

If loading, mapping or validation fails and the host declared a fallback, the
page renders the fallback content and the host shows that it isn't current. The
error stays available to the host. Without a valid fallback the host shows its
error state. A page is never rendered in part. The package's source functions
support this model; a host may use its own loader instead.

A developer who wants a layout JSON cannot express skips steps 3 and 4 and
places the blocks in code. The composed page is a neutral container: the host owns
the main landmark, and the main heading when the layout has no intro.

Changing the source changes one host setting. Blocks take content through props
and never load it, so the package has no part in the choice.

### Standing builder

### Build or check, triggered by a command invocation

1. Acquire the target's single-writer lease and refuse unresolved recovery
   state from an interrupted earlier writer.
2. Load the executable consumer configuration, validate its version and closed
   capability set, normalize deployment values, and validate every route,
   source, style, asset, and cross-reference before writing.
3. Validate the tracked extraction manifest's schema, canonical digest, and
   fixture bindings. Ordinary consumer builds do not contact evidence
   repositories or registries. External inspection occurs only when a
   maintainer creates or deliberately refreshes the manifest; that capture
   refuses a dirty baseline, mutable-only image identity, or mismatched
   inventory.
4. Resolve all build-timed sources. Independent I/O may run concurrently, but
   results and failures are collected in declaration order. Each value crosses
   raw validation, projection, and package validation. Composition does not run
   unless every required build source is ready or explicit fallback.
5. Derive the complete route plans. Reject duplicate or escaping paths,
   undeclared navigation destinations, missing assets, source timing conflicts,
   and route/source cycles before compilation.
6. Render every route through the single document compiler. Build-only routes
   receive their complete validated models; browser-gated boundaries receive
   the deterministic unresolved shell. Compile browser assets and copy public
   assets into a fresh staging tree.
7. Run artifact checks over the staged tree and create its artifact record.
   Check additionally runs the configured package verification gates but does
   not publish, deploy, or mutate a consumer repository.
8. For build, promote the verified staging tree as one committed artifact,
   retaining the prior artifact until promotion can succeed. Release the lease.

The builder never falls through from a failed declared input to stale output.
An existing successful artifact may remain available after a failed build, but
the command exits non-zero and does not describe that artifact as current.

### Browser bootstrap, triggered by loading a built route

1. Parse and validate the inert bootstrap record without executing data from
   it. Verify the route and model versions match the compiled client.
2. For a build-only route, hydrate using the exact serialized validated models
   used for SSR.
3. For a browser-gated route, resolve all required browser sources through the
   explicit provider. Independent requests may overlap; raw validation,
   projection, and package validation complete for every source, with failures
   ordered by declaration.
4. Hydrate the server's unresolved boundary only after the set has settled.
   Immediately after hydration commits, publish exactly one ready, explicit
   fallback, or error result to the resource boundary.
5. Controlled browser features may then restore validated text-size,
   reader-mode, search, and URL preferences through injected ports. Refresh
   creates a new generation; only the newest generation may publish.

No product renderer is invoked while a required browser source is unresolved,
and a failing auxiliary source cannot expose a partial route. The package does
not retry or change consumer cache policy. A caller-requested refresh uses an
explicit provider capability.

### Develop, preview, merge, and deliver

Dev loads and validates through the same path as build, verifies provenance,
and resolves build-timed sources before starting. It holds one configuration
generation at a time. File changes are coalesced; a new generation starts only
after the current one settles, and the last observed change wins. Documents are
generated by the same compiler as production. A failed regeneration remains
visible as a development error and never substitutes a partly updated model.

Preview runs a current staged build first, commits it through the ordinary
artifact writer, and then serves that exact tree through the shared static
server. It has no independent route or content-type behavior.

Merge acquires a read-stability lease on the built artifact and a writer lease
on the destination in normalized-path order, validates both, fingerprints every
protected subtree, analyzes all collisions, and composes a full sibling staging
tree. It verifies protected fingerprints and the resulting artifact before
promotion. The caller target changes only when the staged merge is complete;
promotion uses the same recovery protocol as a build.

The composite action invokes one named command with an exact package version.
The reusable workflow checks out the caller, optionally obtains a separately
built documentation artifact, invokes build and merge, uploads the resulting
tree, and deploys it. The workflow declares the permissions required by its
deploy job but owns no trigger, domain, environment policy, concurrency policy,
credentials, or decision to deploy; those remain with the caller.

## Distribution

The deliverable is the existing npm package, `subzerodev-platform-ui-portfolio`,
with a new blocks entry. It has never been published.

- **Before publication:** one packed tarball is installed into both fixtures.
  Its checksum is recorded, and the client fixture installs it from a
  directory outside the repository.
- **First published version:** a prerelease under a prerelease dist-tag. A site
  installs that exact version, imports the stylesheet, and imports pages or
  blocks. React is a peer dependency.
- **Upgrade:** the site changes the exact version. Before 1.0.0 any release may
  break, and the release notes name the props, slots and tokens that changed.
- **Publishing** uses the tarball that passed the release checks, not a rebuild,
  and needs explicit authorization. The registry, licence and ownership are
  open questions below.

The builder's composite action and Pages workflow ship as they do today.

## Failure modes

### Composable UI

| Boundary | What fails and how it is detected | What the system does | State left behind |
| --- | --- | --- | --- |
| page model | invalid field, unsafe link, unknown reference | the template throws a validation error listing every issue; nothing renders | none |
| composed page source | the file is missing, times out, or is not valid JSON; content or layout is invalid | the declared fallback renders with the original error attached; without one, an error result | none |
| composed page rich text | rendered content names a slot the host did not supply | the page throws a validation error naming the slot; nothing renders | none |
| block link | an unsafe destination reaches a block directly | the label renders as plain text, never as a link | none |
| policy | an id it names is not in the catalog, or dates are on without a clock | the engine throws a validation error | none |
| incoming URL | unknown ids, malformed values, repeated or conflicting keys | dropped or resolved by fixed precedence; never an error | URL untouched |
| old-link resolver | host code throws | reported once; the URL is parsed again without old keys | URL untouched |
| location read | host port throws | reported; the clean query is used | URL untouched |
| location write | the browser refuses, for example by rate limit | reported; the selection stays on screen; no retry | URL is behind the screen until the next action writes the whole query |
| subscription callback | a host listener throws | other listeners still run; reported | new query is kept |
| missing optional content | field or section absent | no markup, no empty space, no navigation entry | none |
| stylesheet not loaded | detected by fixture checks only | semantic HTML remains usable, unstyled | none |
| reference capture | deployed image or its provenance cannot be recovered | the documented pinned fallback is used and the result is labelled *pinned reference parity* | the gap is recorded |
| snapshot | a reference or Portfolio run has a missing or different input checksum, or reads live data | the case fails and identifies the host and input | none |

Only one retry exists in this area, and it is a person acting again. An
automatic retry could write to a history entry the person has already left.

### Standing builder


Every failure is detected at the boundary that can still prevent invalid data
or a partial tree from becoming authoritative. Errors identify the declarer,
route, source, or target and preserve safe causes; they never include raw
payloads, credentials, or headers.

| Dependency or boundary | Detection | System behavior and user-visible result | State left behind |
| --- | --- | --- | --- |
| configuration module | load throws, version/capability validation fails, or a remote document attempts to name executable code | command exits with ordered declaration errors; no server starts | prior committed artifact unchanged; temporary lease removed |
| provenance manifest | tracked schema, canonical digest, or fixture binding is missing or mismatched | build/check/dev refuses and names the baseline role | prior artifact unchanged; no external evidence is queried and no baseline is rewritten automatically |
| provenance capture | evidence checkout is dirty/unavailable, or an image has only a mutable identity | maintainer capture refuses to create or refresh the manifest | existing manifest remains unchanged |
| route and navigation declarations | invalid/duplicate/escaping path, undeclared cross-route destination, or route/source cycle | planning fails before compilation | prior artifact unchanged |
| source provider | id unresolved, transport/read failure, forbidden private browser capability, or invalid provider metadata | build fails; browser boundary publishes error after matching-shell hydration | build leaves prior artifact; browser leaves the static shell plus caller error UI |
| consumer raw validator | rejects or throws | projection is skipped; error identifies source and validation issues | no raw value is persisted |
| projection | throws | package validation and renderer are skipped | no candidate is persisted |
| package view validator | rejects primary or fallback candidate | renderer is skipped; invalid fallback is an error, not empty content | no invalid model enters bootstrap or artifact |
| multi-source route | one or more declarations fail | every declaration settles, failures are reported in declaration order, composition does not run | no partial composed model exists |
| declared style or asset | missing, unreadable, escaping, colliding, or disallowed format | staging fails before promotion; UI is not published unstyled | prior artifact unchanged; removable staging may remain after interruption |
| SSR or bundler | render, bundle, or package-internal compilation step fails | route compilation stops and build exits non-zero | prior artifact unchanged; staging retained only when needed for diagnosis/recovery |
| artifact verification | manifest, DOM/CSS namespace, route, hydration, accessibility, or file-digest check fails | staging is rejected | prior artifact unchanged |
| promotion | rename/swap fails | rollback is attempted; command reports the authoritative and recovery trees explicitly | prior artifact restored when possible; otherwise named recovery state blocks future writers |
| browser bootstrap | bootstrap parse/version fails | hydration is refused and caller error UI replaces the unresolved boundary without invoking product renderers | static document remains; no preference or model is persisted by the package |
| browser preference storage/DOM port | unavailable, throws, or contains an unknown value | controlled feature uses the declared default and reports optional diagnostics | invalid preference is ignored; product data is unaffected |
| development regeneration | a changed config or source fails | current generation is not published; development overlay reports the failure | last complete in-memory generation remains until a valid one replaces it |
| static server request | malformed encoding, missing file, traversal, or escaping symlink | response is a generic not-found result | no state change |
| merge source or destination | missing artifact record, protected collision, changed fingerprint, insufficient space, or write failure | staged merge is rejected; destination is not promoted | original destination remains; named staging/recovery may remain after interruption |
| package registry or action download | exact version unavailable or integrity fails | action/workflow job fails before invoking commands | no deployment artifact from this run |
| GitHub Pages | upload or deploy fails | workflow reports failure; package makes no retry or rollback claim | previously deployed Pages state is external and unchanged unless GitHub reports otherwise |

An explicit fallback is the only data-level recovery. It is validated, retains
the triggering error, and is visible to caller UI and artifact diagnostics.
There is no implicit empty model, bundled product default, stale-source reuse,
or automatic retry.

## Concurrency and ordering

### Composable UI

Three things can overlap: a delayed write, a new action, and a navigation.

- At most one write is pending. The controller enforces this by replacing it.
- A new action supersedes the pending write and carries the whole query, so
  nothing from the earlier action is lost and nothing is written twice.
- A navigation cancels the pending write before the new URL is read. A write
  can therefore never land on an entry the person did not make it on.
- The host reports only navigations it did not perform for the controller. The
  controller could not otherwise tell its own echo from a person pressing Back.
- Disposal cancels the pending write and ends publication.
- One controller owns a location at a time. The host enforces this.

Timers come from a scheduler the host can replace, so tests control time
rather than wait for it. Rendering is synchronous and holds no shared state.

### Standing builder


One operation lease per authoritative tree forbids build/build,
build/preview, build/merge, and merge/merge races. A merge holds the source
artifact stable and the destination writable, acquiring both in normalized-path
order so two merges cannot deadlock. Leases are acquired before staging and
released on every ordinary exit. Recovery state from an interrupted promotion
blocks a new writer until the named trees can be adjudicated; the package never
deletes an ambiguous tree automatically.

Within one build:

- configuration, provenance, containment, and cross-reference validation
  complete before source I/O;
- independent source reads may overlap, but each declaration owns one result
  slot and all diagnostics are emitted in declaration order;
- build-source resolution completes before any route composition;
- route plans are fixed before compilation, and route documents are committed
  to staging in declaration order even if bundler internals parallelize work;
- all styles and public assets are read, contained, and collision-checked before
  the authoritative artifact changes;
- the artifact record is written after file generation and before promotion;
  its file list and digests are sorted by normalized output path; and
- promotion is the only point at which the authoritative tree changes.

Within one browser route, required requests may overlap. A generation token
orders refreshes: completion order never selects the winner, and an older
generation cannot publish after a newer one begins. Hydration happens once.
Preference restoration follows the hydration commit and cannot change the
server-matching first tree.

Development rebuilds are serialized and coalesced. Static-server reads may
overlap because the committed artifact is immutable for that server instance.
The delivery workflow intentionally declares no trigger or concurrency group;
the consuming repository owns whether deployments queue, cancel, or overlap.

## Alternatives considered

### One filter engine with simple blocks versus extending or connecting

Chosen: rules live in one pure engine, blocks display values and report clicks,
and one controller handles the URL. Templates and hand-assembled pages then
cannot disagree about filtering.

Rejected: **extending the current URL controller with options**. It is the
smallest change, but each host would wire selection and dates itself, which is
the duplicated logic the brief rules out. Rejected: **a React provider with
connected blocks**. It is the easiest to assemble, but filter blocks would only
work inside the provider, and exact history timing would be tested through
rendering.

### Growing the version-one models versus a second version

Chosen: optional fields on version one. The package is unpublished and builder
inputs must keep working.

Rejected: **version-two models** beside version one. Two validators and two
render paths would exist for no published consumer. Rejected: **replacing the
models**, which breaks the builder.

### Policy options versus Portfolio-specific code or open callbacks

Chosen: a closed set of named behaviours, plus one resolver function for old
links.

Rejected: **a Portfolio mode in the package**, which would put a consumer's
names and rules in shared code. Rejected: **callbacks for every rule**, which
would move the tested logic into each site.

### Host-reported navigation versus detecting echoes

Chosen: the host reports only navigations it did not perform for the
controller.

Rejected: **comparing URLs to recognise an echo**. Two neighbouring history
entries can have the same URL, and a delayed write would then reach the wrong
one. Rejected: **listening to the browser's history directly**, which bypasses
the host's router.

### Links beside tags versus tags as objects

Chosen: tags stay strings and links are attached by label.

Rejected: **turning each tag into an object**, which changes the type existing
inputs use. Rejected: **a second linked-tag list**, which can disagree with the
list used for filtering.

### Host-owned loading versus blocks that load data

Chosen: the host loads and maps JSON, and blocks receive props.

Rejected: **blocks that accept a URL or source id**. Each block would need
loading, error and cache behavior, and one page could show data from two
moments. Rejected: **requiring the Data.Json entry**, which would force a loader
on hosts that already have one. A host may still use it.

### A section list that selects content versus other JSON layouts

Chosen: JSON lists sections by kind, with an optional heading and item ids. The
content sits beside it, so reordering never edits content.

Rejected: **sections that carry their own content**. Moving a card would mean
moving its record, and one item shown twice would be stored twice. Rejected:
**a component tree with props in JSON**. It would make every block prop a
persisted format and let a client build an inaccessible page. Rejected:
**skipping sections that fail validation**. A typing error would silently
remove part of a published page.

### Package markup order versus the reference's order

Chosen: entries put their title first and style places dates at the side, as on
the live CV. The reference reads dates before the title.

Rejected: **the reference's order**. It would change existing pages and put
details before their heading. Rejected: **an order setting**. It would add a
public option for a difference nobody sees.

### Two sites versus one parity site

Chosen: a parity host and an unrelated client host installing the same archive.

Rejected: **Portfolio alone**. It would show that the extraction matches, not
that anyone else can use it.

### Standing builder decisions


### Portfolio-specific executable configuration versus generic or remote modes

Chosen: one executable, eagerly validated Portfolio configuration with a closed
capability set. It can carry validators and projections without turning remote
data into executable module names.

Rejected: retaining LandingPage's README/changelog generic modes, because the
brief replaces rather than extends that product contract. Rejected: a JSON or
YAML site model naming adapters, because fetched data would select executable
code and validators could not remain first-class capabilities. Rejected:
unrestricted Vite plugins, because they can bypass output, DOM, and filesystem
invariants the builder owns.

### Explicit static documents versus an inferred client router

Chosen: one static document for every explicitly declared route, all written by
one compiler. This makes route existence, metadata, broken-link validation,
base paths, and output containment build-time facts.

Rejected: a single-page catch-all router, because it makes undeclared routes
runtime policy and weakens static-route and no-inference proofs. Rejected:
copying every route inherited from the Docusaurus image, because incidental
template pages are not Portfolio product requirements.

### Dual source timing with a hydration gate versus progressive composition

Chosen: each source declares build or browser; build sources settle before SSR,
and browser sources settle before matching-shell hydration then publish as one
complete set after the hydration commit.

Rejected: build-only resolution, because it cannot represent consumer-owned
browser freshness and cache policy. Rejected: browser-only resolution, because
it gives up auditable static content and build failure for stable inputs.
Rejected: progressive per-source rendering, because it exposes partial source
sets and makes completion order visible to users.

### Staged promotion versus clear-and-write output

Chosen: build and merge create complete sibling staging trees, verify them, and
promote under a single-writer lease with explicit recovery state.

Rejected: clearing and writing the target in place, the LandingPage baseline's
current behavior, because a later read or bundler failure destroys the last
known-good artifact. Rejected: detection-only merge, because discovering a
protected collision after copying still leaves a partially changed deployment
tree. The cost of staging is additional disk space and copy time; the benefit is
that failure does not silently make a partial tree authoritative.

### Immutable provenance versus comments naming mutable baselines

Chosen: a canonical manifest records commits, image digests, file inventories,
overlay rules, and resulting digests, and every parity fixture names the
manifest identity.

Rejected: recording only repository names, branches, or latest tags, because
the same implementation instruction could later resolve to different bytes.
Rejected: copying baseline source into the package without provenance, because
the origin and exclusions would be unauditable.

### Controlled accessibility preferences versus copied global behavior

Chosen: reader mode and text size join the pure presentation surface as
controlled components; browser adapters own storage and DOM application through
ports and package-prefixed tokens.

Rejected: copying the current global Infima selectors, history monkey-patching,
DOM polling, and hard-coded storage keys, because those are Docusaurus-specific
mechanics rather than Portfolio presentation. Rejected: dropping the controls,
because both are enabled in the effective Portfolio baseline and the brief
includes enabled supporting controls.

### Transfer delivery mechanics versus depend on the baseline product

Chosen: port the proven build, preview, merge, action, workflow, documentation,
and verification mechanics, then own their Portfolio-specific evolution here.

Rejected: invoke the LandingPage package as a nested builder, because its
generic site modes and public compatibility promise would become runtime
dependencies of a product that explicitly excludes them. Rejected: copy the
files without behavior and provenance tests, because future fixes would have no
way to distinguish intentional divergence from drift.

## Open questions

- **Licence and distribution.** The package is marked `UNLICENSED` and has no
  licence file. Who may install it, under what terms, and from which registry?
- **Ownership.** Which npm account owns the package name and can publish it?

Both affect the release slice only. Nothing before it depends on them.
