// Which reference and data the harnesses compare against. A baseline is never edited once recorded (P49):
// a changed reference, snapshot or expectation is a new entry here, with its records in its own folder.
//   PORTFOLIO_BASELINE=historical node fixtures/harness/home.mjs ...
// The historical baseline describes the adapter as it was; run it from the commit that recorded it.
export const BASELINES = {
  // The deployed site at Portfolio bcc4f78, where a tag link needed only a tag containing the name.
  historical: { folder: '', snapshotId: 'portfolio-2026-12-29', menuFixApart: true },
  // A local build with exact tag links, on the data published after Data PR 20. Not a deployed site.
  current: { folder: 'baselines/portfolio-05e8a69-exact-tags/', snapshotId: 'portfolio-2026-12-31', menuFixApart: false },
};

const name = process.env.PORTFOLIO_BASELINE ?? 'current';
if (!Object.hasOwn(BASELINES, name)) throw new Error(`Unknown baseline ${name}. Use ${Object.keys(BASELINES).join(' or ')}.`);
export const baseline = { name, ...BASELINES[name] };
export const snapshotId = baseline.snapshotId;
/** A record of the chosen reference, relative to fixtures/. */
export const recordPath = (path) => `${baseline.folder}${path}`;
export const snapshotPath = recordPath(`evidence/snapshot-${snapshotId}.json`);
