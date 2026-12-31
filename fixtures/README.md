# Fixtures

Evidence for slices S22 to S28. Nothing here is packed: `package.json` ships `src`, the README and the licence.
[`design/20-contract.md`](../design/20-contract.md), "Evidence records", owns the record formats and the comparison rules.

| Folder | Holds |
| --- | --- |
| `baseline/snapshots` | the frozen public data and the CV badge images |
| `baselines` | the records of each later reference, in the same layout as `evidence` and `expected` |
| `baseline/builder-output.json` | the builder fixture's files, anchors, links and text before the composable blocks (P47) |
| `baseline/catalogs` | synthetic catalogs in the reference's own record shape |
| `client` | the client's one payload and every input the composition cases serve |
| `evidence` | what was run: reference manifest, checksums, real links, harness setup, screenshots |
| `expected/legacy` | what the reference does (L, B, N and the reference halves of G) |
| `expected/canonical` | independent expectations (U, D, C, H and the canonical halves of G), with the steps that drive them |
| `expected/composition` | the M1 reference outline and the expected M2-M11 runs |
| `portfolio` | the Portfolio site (Docusaurus) built from the package: its data mapping, old links, router and pages |
| `client-site` | an unrelated client site (Vite) built from the package: its own records, routes and JSON layout |
| `harness` | the browser harness, the comparisons, the S23 gate and the S24 header and Node 18.15 checks |

`expected/legacy-differences.json` lists every place where the fixture is meant to differ from the reference, or where the reference surprised the plan.

## Baselines

A recorded reference is never edited (P49). A new reference or new data is a new baseline, listed in `harness/baseline.mjs`. The harnesses and the record tests use `current`; `PORTFOLIO_BASELINE=historical` selects the first one.

| Baseline | Reference | Data | Records |
| --- | --- | --- | --- |
| `historical` | `portfolio-bcc4f78`, deployed-site parity | `portfolio-2026-12-29` | `evidence`, `expected` |
| `current` | `portfolio-05e8a69-exact-tags`, pinned reference parity | `portfolio-2026-12-31` | `baselines/portfolio-05e8a69-exact-tags` |

On the deployed site a technology is linked when a tag only contains its name, so some links open an empty Projects page and names of several words are not linked. `historical` records that, including the empty SQL link. The adapter now links a name only when a project carries that exact tag, so `historical` can be checked only from the commit before that change. `current` is not a deployed site: nothing has been deployed with the correction.

To build the `current` reference, follow "Build the reference" with the manifest's values, and apply the `src` changes of Docs-Template commit `e3682b0` to the image's template before the overlay.

## Commands

```bash
node fixtures/harness/capture.mjs --site <built reference> --check   # run the reference again and compare
node fixtures/harness/capture.mjs --site <built reference>           # replace the frozen records
node fixtures/harness/screenshots.mjs --site <built reference>
```

The S23 gate packs the package, installs that one archive in both sites outside the repository, builds them, and runs every case in a browser. It takes about a minute.

```bash
node fixtures/harness/gate.mjs           # run the gate and write evidence/gate-record.json
node fixtures/harness/gate.mjs --check   # run the gate and leave the record alone
```

The S24 checks cover the two headers. `header.mjs` drives the reading settings and the phone menu in both built sites, takes their header screenshots and compares Portfolio's with the live site's. `node18.mjs` installs the packed package on Node 18.15 in an empty project without Masthead and runs its tests there.

```bash
node fixtures/harness/header.mjs                 # build both sites, run the checks, write evidence/header-record.json
node fixtures/harness/header.mjs --work <folder> # the same on the build that gate.mjs --work <folder> left
node fixtures/harness/node18.mjs
```

The S25 checks cover the CV. `cv.mjs` compares Portfolio's CV with the live page, follows its links, and checks the client's short CV. With `--site` it also compares the whole page: the place, size, colour and type of every text and picture.

```bash
node fixtures/harness/cv.mjs --site <built reference>   # run the checks, write evidence/cv-record.json
node fixtures/harness/cv.mjs --check                    # the same without the whole page, and leave the record alone
```

The S26 checks cover the Projects page. `projects.mjs` runs every recorded case of the live page (L, B, N and the reference halves of G) on Portfolio's page, and checks counts, tags, cards and statistics in both sites. With `--site` it also compares whole pages, text by text, and runs the live page in other time zones.

```bash
node fixtures/harness/projects.mjs --site <built reference>   # run the checks, write evidence/projects-record.json
node fixtures/harness/projects.mjs --check                    # the same without the live page, and leave the record alone
```

The S27 checks cover Home. `home.mjs` compares Portfolio's Home with the live page, clicks every link on it and compares what opens, reads the names under each technology by pointer, keyboard and touch, and checks the client's Home with its theme and with the package's stylesheet alone. With `--site` it also compares the whole page and records what each live link opens.

```bash
node fixtures/harness/home.mjs --site <built reference>   # run the checks, write evidence/home-record.json and expected/home-links.json
node fixtures/harness/home.mjs --check                    # the same without the whole page, and leave the record alone
```

The S28 check covers the release. `release.mjs` packs one file into `release/`, runs all of the above on that file, and adds the package tests on React 18 and 19 and on Node 18.15, the builder's own fixture (P47), the README, a clean install and npm's dry run. `evidence/release-record.json` holds the file's checksum with every result. It never publishes. `clean-install.mjs` also takes a published version.

```bash
node fixtures/harness/release.mjs --site <built reference>
node fixtures/harness/clean-install.mjs --package subzerodev-platform-ui-portfolio@<version> --integrity <from the record>
```

An item that is missing, skipped or inconclusive fails the gate. `lib.mjs` starts each browser clock one minute early and moves it to the fixed time, because a clock cannot be paused at a time it has already passed.

They need Playwright with Chromium, which is not a dependency of this package. `npm test` needs no browser: `test/baseline.test.mjs` checks the stored records.

## Build the reference

The manifest pins each part. Run the build image by digest, unpack the overlay (`git archive` of the Portfolio repository at the manifest's revision) over `/app/docs-template`, delete `src/pages/index.md`, then run `.github/scripts/install-masthead.sh` and `pnpm run build:prod`. The site is in `artifacts/`.

## How a run works

- Each case opens a fresh browser context. The two data hosts are answered from the snapshot or catalog, every other outside request is refused, and the checksum of each consumed response is recorded.
- The clock is fixed at `2025-08-15T12:00:00Z`, UTC. History cases advance it by hand, so 199 ms and 200 ms are exact. Screenshots use the snapshot's capture time, so that card ages read as they did on the live site.
- `effective.Updated` is inferred from the visible results: it is `All Time` when a result lies outside the displayed range, and the displayed range otherwise.
- M1 covers the page content. The site header and footer are left out, as the contract says.

## The two headers (S24)

- Both sites use Masthead themselves. The package neither imports nor asks for it.
- The package draws the text-size, reader-mode and theme controls. Each site owns the values, the storage keys and what a value changes on the page.
- Portfolio's live header has no reader-mode control, so the fixture offers it at the foot of the page and the header stays comparable.
- The reference's phone menu opens as a strip 36 px high. The open menu is therefore compared with `evidence/screenshots/portfolio-bcc4f78-menu-fix`: the same reference with the one style rule from the Portfolio repository's PR 26. Only the menu itself is compared, because the page beside it is styled in later slices.
- A pixel counts as different when a colour channel is more than 8 of 255 apart.
- Docusaurus opens and closes its phone menu but leaves the focus where it was. Portfolio's header moves the focus in, keeps it there, closes on Escape and gives it back.

## The CV (S25)

- The package's stylesheet places dates, places and short headings at the side, and folds them on a narrow screen. `fixtures/portfolio/src/css/cv.css` holds Portfolio's own type, colours, spacing and icons.
- The one achievement with a bold heading comes in through a named rich-text slot. The data has no other markup.
- `evidence/cv-record.json` names the two differences from the live page that the owner approved, and the checks accept nothing else. On a phone, a place that does not fit beside its dates moves to the next line whole. The label "Impact:" is not bold, because the package takes the impact as plain text.
- The client's `/about` lists its contributions first, then its chosen roles, from single blocks. The other parts of a CV are not on the page.

## The Projects page (S26)

- `harness/legacy-expected.mjs` turns each recorded checkpoint into what the fixture must show. It changes the record only where `expected/legacy-differences.json` names the case, and takes the correct found counts from the public catalog. Addresses are scored by the independent cases in the gate.
- What the page read is checked before a case is scored. A run on other bytes fails.
- `fixtures/portfolio/src/css/projects.css` holds Portfolio's own look. The package's stylesheet only sets the parts apart.
- Screenshots are compared down to the end of the page's content. The footers differ: the fixture's holds the reader-mode control.
- `evidence/projects-record.json` allows no differing pixel. That includes the live page's dark Back to Filters, whose text has the colour of its background, and View more, which breaks in two beside a long date. The owner chose to match both.
- Portfolio scrolls and moves the focus itself. The package only says when.

## Home (S27)

- `expected/home-links.json` holds what each link of the live Home opens: the address, the count, the choice in each drop-down and the projects in order.
- The live SQL link opens an empty page: its tag matches part of "PostgreSQL" when the link is made and no whole tag when the page opens. The fixture keeps the link as it is.
- `fixtures/portfolio/src/css/home.css` holds Portfolio's own look, with the box under a technology.
- `evidence/home-record.json` names the two differences from the live page that the owner approved. A long project title wraps, where the live title pushes the round link out of its card. The whole title and the link are checked from 320 to 1920 px, also with the catalogue's longest title. On a touch screen the names under a technology are always listed.
- `harness/pixels.mjs` also reports pale areas. An earlier version passed colours up to 8 of 255 apart, and missed faint dark-theme backgrounds on the CV and Projects pages. S27 corrected both pages.
- The first difference moves what lies below it by part of a pixel. Where a screenshot differs, the check gives the titles one line, as on the live page, and compares again.
- The client's `plain.html` renders the same Home component with the package's stylesheet and no other. The gate checks the shared timeline there. `home.css` is the client's theme.
- The single CV blocks without a CV model moved from the client's Home to `/notebook`.

## The S18.5 timeout (S22.6)

Reproduced. `S18.5 closing while a generation is still in flight` timed out in the full suite on 2 of 3 runs and in `test/builder.test.mjs` on 8 of 15 runs, and on 0 of 8 runs when it ran without the other tests.

Cause: `loadPortfolioConfig` in `src/builder.js` imports the configuration as `?build=<milliseconds>`. Saving a file can raise two change events within one millisecond. The second reload then asks for the same address, Node returns the module it already holds, and the new content is never read. The test waits for that content until it times out.

Evidence: with only that key changed to a unique one in a scratch copy, 0 of 12 runs failed, against 6 of 12 without the change. The same fault can make the development server miss a real edit. S22 changes no package source, so the fix is separate work.
