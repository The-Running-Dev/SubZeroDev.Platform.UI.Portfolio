// Comparisons for the evidence records. Every difference names its case.

const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const sorted = (value) => Array.isArray(value) ? value.map(sorted) : value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])])) : value;
const show = (value) => value === undefined ? 'nothing' : JSON.stringify(value);

/** Compares two ExpectedCaseV1 records field by field. `fields` limits the comparison to some checkpoint fields. */
export function compareCase(expected, observed, { fields } = {}) {
  const id = expected?.id ?? observed?.id;
  if (!expected || !observed) return [`${id}: ${expected ? 'was not observed' : 'has no expected record'}`];
  const differences = [];
  for (const key of ['id', 'snapshotId', 'start']) if (!same(expected[key], observed[key])) differences.push(`${id}: ${key} is ${show(observed[key])}, expected ${show(expected[key])}`);
  if (expected.checkpoints.length !== observed.checkpoints.length) differences.push(`${id}: ${observed.checkpoints.length} checkpoints, expected ${expected.checkpoints.length}`);
  for (let index = 0; index < Math.max(expected.checkpoints.length, observed.checkpoints.length); index++) {
    const [left, right] = [expected.checkpoints[index], observed.checkpoints[index]];
    if (!left || !right) { differences.push(`${id}: checkpoint ${index + 1} (${(left ?? right).action}) is ${left ? 'missing' : 'not expected'}`); continue; }
    for (const field of fields ?? new Set([...Object.keys(left), ...Object.keys(right)]))
      if (!same(left[field], right[field])) differences.push(`${id}: checkpoint ${index + 1} (${left.action}): ${field} is ${show(right[field])}, expected ${show(left[field])}`);
  }
  return differences;
}

export function compareCases(expected, observed, options) {
  const ids = [...new Set([...expected, ...observed].map((item) => item.id))];
  return ids.flatMap((id) => compareCase(expected.find((item) => item.id === id), observed.find((item) => item.id === id), options)
    .map((difference) => difference.startsWith(`${id}:`) ? difference : `${id}: ${difference}`));
}

/**
 * Checks the inputs a run really consumed. `required` lists the input names the page needs.
 * Missing evidence, other bytes and a request that tried to reach live data each fail.
 */
export function checkInputs({ caseId, host, required, observed, refused = [], snapshot }) {
  const failures = [];
  for (const name of required) {
    const uses = observed.filter((use) => use.inputName === name);
    if (uses.length === 0) failures.push(`${caseId}: ${host}: no checksum was recorded for ${name}`);
    for (const use of uses) if (use.observedDigest !== snapshot[name]) failures.push(`${caseId}: ${host}: ${name} had checksum ${use.observedDigest}, expected ${snapshot[name]}`);
  }
  for (const url of refused) failures.push(`${caseId}: ${host}: ${required.find((name) => url.includes(name)) ?? 'an unnamed input'} was requested from live data: ${url}`);
  return failures;
}

const parts = (children) => children.map((child) => child.part).filter((part, index, all) => part !== all[index - 1]);

/** Rearranges a reference entry into the package's order, only when the reference has exactly the approved reference order. */
function arrange(entry, orders) {
  const order = orders.find((item) => item.entryKind === entry.part);
  if (!order) return entry;
  const found = parts(entry.children);
  if (!same(found, order.referenceParts.filter((part) => found.includes(part)))) return entry;
  return { ...entry, children: order.packageParts.flatMap((part) => entry.children.filter((child) => child.part === part)) };
}

const hoist = (nodes, orders) => nodes.flatMap((node) => {
  if (node.kind === 'list') return hoist(node.children, orders);
  const next = node.children ? { ...node, children: hoist(node.children, orders) } : node;
  return [next.kind === 'entry' ? arrange(next, orders) : next];
});
const containers = (nodes, path = '') => nodes.flatMap((node) => {
  const here = `${path}/${node.id ?? node.part ?? node.kind}`;
  return [...(['section', 'list', 'entry'].includes(node.kind) && (node.children ?? []).length === 0 ? [`${node.kind} ${here}`] : []), ...containers(node.children ?? [], here)];
});

function compareNodes(id, expected, observed, path, differences) {
  for (let index = 0; index < Math.max(expected.length, observed.length); index++) {
    const [left, right] = [expected[index], observed[index]];
    const label = (node) => [node.kind, node.id, node.part, node.text && show(node.text)].filter(Boolean).join(' ');
    if (!left || !right) { differences.push(`${id}: ${path || 'page'}: ${left ? `missing ${label(left)}` : `unexpected ${label(right)}`}`); continue; }
    const strip = ({ children, ...rest }) => rest;
    if (!same(strip(left), strip(right))) { differences.push(`${id}: ${path || 'page'}: item ${index + 1} is ${show(strip(right))}, expected ${show(strip(left))}`); if (left.kind !== right.kind || left.id !== right.id) continue; }
    compareNodes(id, left.children ?? [], right.children ?? [], `${path}/${left.id ?? left.part ?? left.kind}`, differences);
  }
  return differences;
}

/** M2-M11: the trees must be equal. */
export const compareOutline = (id, expected, observed) => compareNodes(id, expected, observed, '', []);

/** M1: lists are recorded but not compared, and only the approved part orders may differ. */
export function compareReferenceOutline(id, reference, observed, approvedOrders) {
  const known = new Set(containers(reference));
  return [
    ...containers(observed).filter((item) => !known.has(item)).map((item) => `${id}: empty ${item}`),
    ...compareNodes(id, hoist(reference, approvedOrders), hoist(observed, []), '', []),
  ];
}
