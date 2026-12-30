# Brief — SubZeroDev.Platform.UI.Portfolio: composable UI for client sites

This directory is the authoritative Round 4 plan. The brief defines scope.
The [public contract](20-contract.md#fixed-acceptance-cases) owns the expected
results and pass criteria, the [architecture](10-design.md) explains the
integration, and the [slice plan](30-slices.md#outstanding) defines when to
prove each case. The [decision log](90-decisions.md#2026-12-29--round-4-portfolio-parity-and-the-decision-gate)
records which earlier decisions Round 4 supersedes.

## Problem
Developers should be able to build a client site from the package's default Home, CV and Projects templates, or assemble their own layouts from individually importable components. Both paths support the client's content, theme, navigation and section order. The features already built for Portfolio are extracted into the package, and Portfolio is the reference for parity.

## What we do instead today (and what it costs)
The CV, Projects and Home features live in Docs-Template with Portfolio overrides. The package renders thinner versions of those pages and has no individually importable blocks.

## Who it is for
Developers building client sites. Portfolio is the parity consumer; a fictional designer site proves independent use.

## Non-goals
- The live Portfolio cutover.
- A client-facing editing interface. Clients choose and order sections in JSON, without an editor.
- Standalone builder composition.
- Real client adoption.
- Template admin editing, bulk actions and the debug panel.
- Shipping Portfolio data, route names, aliases, theme or either fixture in the package archive.
- Docusaurus runtime dependencies in the package.

## Definition of done
- One package tarball installs into two separate app roots: a Docusaurus Portfolio fixture and a small React client host under `/client-demo/`.
- The client installs and serves its production output from a directory outside the repository and uses only the documented API. It maps its own full catalog and owns routes and history. It uses no Docusaurus, workspace aliases, repository symlinks, Portfolio adapter or data, or copied filtering logic.
- The client still works with its base path, Projects path and one tag renamed, using the same tarball.
- Default templates are composed from the same blocks exported through `/blocks`.
- The client combines an intro, project cards and individual experience and education entries on one page, in an order Portfolio does not use. The page renders the same from bundled JSON and from the same payload over HTTP, with no change to its page or mapping code.
- A client can choose, omit and reorder sections and the items in every list, and repeat any section kind except the intro, by editing JSON only. The JSON layout carries a version. An invalid layout is rejected with the path of each problem and never renders in part. Developers can still arrange the same blocks in code.
- When content over HTTP fails to load or validate, the client shows its bundled page with a visible notice that it isn't current.
- Portfolio legacy views match the reproducible reference and frozen inputs. The canonical URL, history and independent client cases pass against their own fixed expectations. The contract specifies exact result IDs, counts, rendered states and writes, including the four Projects statistics and results navigation.
- Visual checks pass at 1440×900 and 390×844, light and dark, with approved exceptions recorded.
- Existing builder commands and supported inputs keep working.
- Publication happens only after all release checks pass and the distribution and license terms are approved.

## Narrowest useful version
Slices 1 and 2 (S22 and S23) capture the baseline and prove one working composition
in both hosts. The four gate checks cover parent-qualified subcategories,
colliding tag aliases, in-place card tags with search, and same-document
history restoration. The Portfolio gate commits the real Updated control.
Portfolio orders by last modified and has no sort control.

Alongside those checks, the gate proves composition from small pieces across
Home, Projects and CV, a change of data source for that composition, and a
client reordering it in JSON. Portfolio's whole Home and CV page content is
compared with the reference, so every Home and CV block is built before the gate.

The gate deliberately includes significant Projects behavior because that
behavior shapes the public API. Full Projects parity, finished styling and
release verification follow only after a passing gate and the owner's explicit
go decision.

## Environment
- React package; React 18 and 19. Package Node support is >=18.15; Masthead needs Node 22 and stays a host dependency.
- Fixtures: Docusaurus (Portfolio) and a plain React host with browser links and the History API.
- Public data: `projects.json`, `portfolioData.json`, `cvData.json`, frozen for parity runs.

## Lifespan
Maintained.

## Assumptions and open questions
- Assumed: lifespan is "maintained", since the plan ends in a published package for client sites.
- Assumed: the builder keeps its current obligations (validated sources, explicit routes, no consumer defaults).
- Assumed: slices 1 and 2 are not authorized to start by this brief.
