# Brief — SubZeroDev.Platform.UI.Portfolio: composable UI for client sites

## Problem
Developers should be able to build a client site from the package's default Home, CV and Projects templates, or assemble their own layouts from individually importable components. Both paths support the client's content, theme, navigation and section order. The features already built for Portfolio are extracted into the package, and Portfolio is the reference for parity.

## What we do instead today (and what it costs)
The CV, Projects and Home features live in Docs-Template with Portfolio overrides. The package renders thinner versions of those pages and has no individually importable blocks.

## Who it is for
Developers building client sites. Portfolio is the parity consumer; a fictional designer site proves independent use.

## Non-goals
- The live Portfolio cutover.
- A client-facing editing interface.
- Standalone builder composition.
- Real client adoption.
- Template admin editing, bulk actions and the debug panel.
- Shipping Portfolio data, route names, aliases, theme or either fixture in the package archive.
- Docusaurus runtime dependencies in the package.

## Definition of done
- One package tarball installs into two separate app roots: a Docusaurus Portfolio fixture and a small React client host under `/client-demo/`.
- The client installs and runs from a directory outside the repository, with no Docusaurus, workspace aliases, repository symlinks or Portfolio adapter or data.
- The client still works with its base path, Projects path and one tag renamed, using the same tarball.
- Default templates are composed from the same blocks exported through `/blocks`.
- Portfolio legacy views, the new URL contract, history traces, date boundaries and client filter cases pass with exact project IDs and counts, against a pinned reference and a frozen data snapshot.
- Visual checks pass at 1440×900 and 390×844, light and dark, with approved exceptions recorded.
- Existing builder commands and supported inputs keep working.
- Publication happens only after all release checks pass and the distribution and license terms are approved.

## Narrowest useful version
Slices 1 and 2: the captured baseline and contract, then one working composition in both hosts that passes the four gate checks. Work stops there for a go or no-go.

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
- Open: the descending-title sort in the gate tests. The site has no sort control and the package rejects that sort. Affects the contract and slice 2.
- Open: the stats panel's Technologies and Average Age figures are missing from the plan. Affects the Projects blocks and date rules.
- Open: search disables Categories and Technologies today; the new selection rules do not say so. Affects the contract.
- Open: the empty-result placeholder for unknown old links needs a fixed ID. Affects the URL contract.
