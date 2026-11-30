import type {LayerEdge, LayerGraph, LayerNode} from '@/lib/sankey/layout/graph';

const SWEEPS = 12;
const MIN_WEIGHT = 1e-9;

/**
 * Orders the nodes of every column to reduce weighted link crossings with barycenter sweeps,
 * keeping the best ordering seen. With `strict`, real nodes keep their input order and only the
 * dummy nodes of long links find their place between them.
 */
export function orderColumns({columns}: LayerGraph, strict: boolean): void {
  columns.forEach(updatePositions);

  let best = snapshot(columns);
  let bestCrossings = countCrossings(columns);
  for (let sweep = 0; sweep < SWEEPS && bestCrossings > 0; sweep++) {
    for (let c = 1; c < columns.length; c++) reorder(columns[c], (node) => node.ins, strict);
    for (let c = columns.length - 2; c >= 0; c--) reorder(columns[c], (node) => node.outs, strict);
    const crossings = countCrossings(columns);
    if (crossings < bestCrossings) {
      best = snapshot(columns);
      bestCrossings = crossings;
    }
  }
  columns.forEach((column, c) => {
    column.splice(0, column.length, ...best[c]);
    updatePositions(column);
  });
}

function snapshot(columns: LayerNode[][]): LayerNode[][] {
  return columns.map((column) => [...column]);
}

function reorder(column: LayerNode[], edges: (node: LayerNode) => LayerEdge[], strict: boolean) {
  const keyed = column
    .map((node) => ({
      node,
      key: strict && node.id >= 0 ? node.fraction : barycenter(node, edges(node)),
    }))
    .toSorted((a, b) => a.key - b.key);
  keyed.forEach(({node}, index) => (column[index] = node));
  updatePositions(column);
}

/** Value-weighted mean position of the neighbours; zero-value links still count a little. */
function barycenter(node: LayerNode, edges: LayerEdge[]): number {
  let weighted = 0;
  let weights = 0;
  for (const edge of edges) {
    const weight = edge.value + MIN_WEIGHT;
    weighted += (edge.from === node ? edge.to : edge.from).fraction * weight;
    weights += weight;
  }
  return weights > 0 ? weighted / weights : node.fraction;
}

function updatePositions(column: LayerNode[]) {
  const total = column.reduce((sum, node) => sum + node.size, 0);
  let before = 0;
  column.forEach((node, order) => {
    node.order = order;
    node.fraction = total > 0 ? (before + node.size / 2) / total : (order + 0.5) / column.length;
    before += node.size;
  });
}

/** Weighted number of crossings, counted per pair of neighbouring columns with a Fenwick tree. */
function countCrossings(columns: LayerNode[][]): number {
  let crossings = 0;
  for (let c = 0; c + 1 < columns.length; c++) {
    const edges = columns[c]
      .flatMap((node) => node.outs)
      .toSorted((a, b) => a.from.order - b.from.order || a.to.order - b.to.order);
    const tree = Array.from({length: columns[c + 1].length + 1}, () => 0);
    let total = 0;
    for (const {to, value} of edges) {
      let below = 0;
      for (let i = to.order + 1; i > 0; i -= i & -i) below += tree[i];
      crossings += value * (total - below);
      for (let i = to.order + 1; i < tree.length; i += i & -i) tree[i] += value;
      total += value;
    }
  }
  return crossings;
}
