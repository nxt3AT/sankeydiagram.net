import {effortOf} from '@/lib/sankey/layout/graph';
import type {LayerEdge, LayerGraph, LayerNode} from '@/lib/sankey/layout/graph';

const SWEEPS = 12;
/** Large graphs always get this many sweeps, and a single pass of swaps per sweep. */
const MIN_SWEEPS = 2;
const MIN_WEIGHT = 1e-9;

type Side = 'ins' | 'outs' | 'both';

/**
 * Orders the nodes of every column to reduce weighted link crossings with barycenter sweeps (down,
 * up, then by both sides), each followed by swapping neighbors that cross each other's links,
 * keeping the best ordering seen.
 * With `strict`, real nodes keep their input order and only the dummy nodes of long links find
 * their place between them. Large graphs get fewer sweeps and swap passes (see `effortOf`).
 */
export function orderColumns({columns}: LayerGraph, strict: boolean): void {
  columns.forEach(updatePositions);
  const effort = effortOf(columns);
  const sweeps = Math.max(MIN_SWEEPS, Math.round(SWEEPS * effort));
  const passes = effort < 1 ? 1 : Infinity;

  let best = snapshot(columns);
  let bestCrossings = countCrossings(columns);
  for (let sweep = 0; sweep < sweeps && bestCrossings > 0; sweep++) {
    for (let c = 1; c < columns.length; c++) reorder(columns[c], 'ins', strict);
    for (let c = columns.length - 2; c >= 0; c--) reorder(columns[c], 'outs', strict);
    for (const column of columns) reorder(column, 'both', strict);
    columns.forEach((column) => transpose(column, strict, passes));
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

function reorder(column: LayerNode[], side: Side, strict: boolean) {
  const keyed = column
    .map((node) => ({
      node,
      key: strict && node.id >= 0 ? node.fraction : barycenter(node, side),
    }))
    .toSorted((a, b) => a.key - b.key);
  keyed.forEach(({node}, index) => (column[index] = node));
  updatePositions(column);
}

/** Value-weighted mean position of the neighbors; zero-value links still count a little. */
function barycenter(node: LayerNode, side: Side): number {
  let weighted = 0;
  let weights = 0;
  const add = (edges: LayerEdge[]) => {
    for (const edge of edges) {
      const weight = edge.value + MIN_WEIGHT;
      weighted += (edge.from === node ? edge.to : edge.from).fraction * weight;
      weights += weight;
    }
  };
  if (side !== 'outs') add(node.ins);
  if (side !== 'ins') add(node.outs);
  return weights > 0 ? weighted / weights : node.fraction;
}

/** Swaps neighbors for as long as that removes crossings with the links of either side, for at most `passes` passes. */
function transpose(column: LayerNode[], strict: boolean, passes: number) {
  for (let improved = true; improved && passes-- > 0;) {
    improved = false;
    for (let i = 0; i + 1 < column.length; i++) {
      const [upper, lower] = [column[i], column[i + 1]];
      if (strict && upper.id >= 0 && lower.id >= 0) continue;
      const kept = crossingsBetween(upper, lower);
      const swapped = crossingsBetween(lower, upper);
      if (swapped < kept) {
        [column[i], column[i + 1]] = [lower, upper];
        [upper.order, lower.order] = [lower.order, upper.order];
        improved = true;
      }
    }
  }
  updatePositions(column);
}

/** Weighted crossings between the links of two neighbors in a column when `upper` is above `lower`. */
function crossingsBetween(upper: LayerNode, lower: LayerNode): number {
  let crossings = 0;
  for (const a of upper.ins) {
    for (const b of lower.ins) if (a.from.order > b.from.order) crossings += a.value * b.value;
  }
  for (const a of upper.outs) {
    for (const b of lower.outs) if (a.to.order > b.to.order) crossings += a.value * b.value;
  }
  return crossings;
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

/** Weighted number of crossings, counted per pair of neighboring columns with a Fenwick tree. */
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
