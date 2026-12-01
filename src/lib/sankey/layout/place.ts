import {effortOf} from '@/lib/sankey/layout/graph';
import type {LayerEdge, LayerGraph, LayerLink, LayerNode} from '@/lib/sankey/layout/graph';
import {LOOP_TURN} from '@/lib/sankey/layout/path';
import type {LayoutLink, LayoutNode, LayoutOptions, SankeyLayout} from '@/lib/sankey/layout/types';

/** Gaps next to dummy nodes of long links are this fraction of the gap between real nodes. */
const DUMMY_GAP = 0.35;
/** Columns never spend more than this share of the height on gaps. */
const MAX_GAP_SHARE = 0.5;
/** Clear space between neighbouring loops. */
const LANE_GAP = 6;
/** Bars are at least this tall, so that nodes of tiny flows do not vanish... */
const MIN_BAR_HEIGHT = 3;
/** ...unless that would take more than this share of a column's height. */
const MAX_FLOOR_SHARE = 0.25;
const SCALE_SEARCH_STEPS = 32;
const RELAX_ITERATIONS = 24;
/** Large graphs relax at least this many times. */
const MIN_RELAX_ITERATIONS = 4;

/** Padding takes at most this share of the canvas height; beyond that it gives way so that bars keep their room. */
const MAX_PADDING_SHARE = 0.5;
/** Loops sticking out beside the first and last column take at most this share of the width between the paddings. */
const MAX_LOOP_MARGIN_SHARE = 0.4;

/** The largest scale up to `high` for which `fits` holds, given that it holds for smaller ones. */
function largestFitting(fits: (scale: number) => boolean, high: number): number {
  if (fits(high)) return high;
  let low = 0;
  for (let step = 0; step < SCALE_SEARCH_STEPS; step++) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  return low;
}

/** Turns an ordered layer graph into pixel positions: one scale for nodes and links, relaxed y positions. */
export function placeNodes(graph: LayerGraph, options: LayoutOptions): SankeyLayout {
  const {columns, links} = graph;
  const {padding, nodeWidth} = options;
  const squeeze = Math.min(
    1,
    (MAX_PADDING_SHARE * options.height) / Math.max(1, padding.top + padding.bottom),
  );
  const top = padding.top * squeeze;
  const height = options.height - (padding.top + padding.bottom) * squeeze;
  const room = Math.max(0, options.width - padding.left - padding.right - nodeWidth);

  // Loops need room below and beside the diagram, which is why both take part in choosing the scale.
  const backLinks = links.filter((link) => link.back);
  const loopRoom = Math.min(height, room);
  const laneGap = Math.min(LANE_GAP, (0.1 * loopRoom) / (backLinks.length + 1));
  const turn = backLinks.length > 0 ? Math.min(LOOP_TURN, 0.02 * loopRoom) : 0;
  // The lanes start twice the turn below the nodes, so the innermost loop of the lowest node turns in a half circle.
  const loopSpacing = 2 * turn + laneGap * Math.max(0, backLinks.length - 1);
  const backValue = backLinks.reduce((sum, link) => sum + link.flow.value, 0);

  const crowding = Math.max(1, ...columns.map(gapUnits));
  const gap = Math.min(options.nodeGap, (MAX_GAP_SHARE * height) / crowding);
  const barCount = Math.max(1, ...columns.map((column) => column.filter(isReal).length));
  const minBar = Math.min(MIN_BAR_HEIGHT, (MAX_FLOOR_SHARE * height) / barCount);
  const heightOf = (node: LayerNode, scale: number) =>
    isReal(node) ? Math.max(node.size * scale, minBar) : node.size * scale;
  const columnHeight = (column: LayerNode[], scale: number) =>
    column.reduce((sum, node) => sum + heightOf(node, scale), 0) +
    gap * gapUnits(column) +
    backValue * scale +
    loopSpacing;

  /** The lanes of the loops at a scale, nested by span, and how far they reach out beside the nodes they attach to. */
  const placeLoops = (scale: number) => {
    const laneStart = top + height - backValue * scale - loopSpacing;
    const loops = new Map<LayerLink, {lane: number; reach: number}>();
    const overhang = graph.nodes.map(() => ({left: 0, right: 0}));
    let laneY = laneStart + 2 * turn;
    for (const link of backLinks.toSorted((a, b) => loopSpan(a) - loopSpan(b))) {
      const width = link.flow.value * scale;
      const source = overhang[link.source.id];
      const target = overhang[link.target.id];
      const inner = Math.max(source.right, target.left);
      const reach = (inner > 0 ? inner + laneGap : turn) + width / 2;
      loops.set(link, {lane: laneY + width / 2, reach});
      source.right = target.left = reach + width / 2;
      laneY += width + laneGap;
    }
    const sideMargin = (column: LayerNode[], edge: 'left' | 'right') =>
      Math.max(0, ...column.filter(isReal).map((node) => overhang[node.id][edge]));
    return {
      laneStart,
      loops,
      overhang,
      margin: {left: sideMargin(columns[0], 'left'), right: sideMargin(columns.at(-1)!, 'right')},
    };
  };

  /** The largest scale at which the column still fits: its height grows with the scale, bars never shrinking below `minBar`. */
  const fittingScale = (column: LayerNode[]) => {
    const total = column.reduce((sum, node) => sum + node.size, 0);
    return largestFitting((scale) => columnHeight(column, scale) <= height, height / total);
  };
  const columnsScale = Math.min(...columns.map(fittingScale));
  const scale =
    backLinks.length > 0
      ? largestFitting((candidate) => {
          const {margin} = placeLoops(candidate);
          return margin.left + margin.right <= MAX_LOOP_MARGIN_SHARE * room;
        }, columnsScale)
      : columnsScale;

  const {laneStart, loops, overhang: nodeOverhang, margin} = placeLoops(scale);
  arrange(columns, (node) => heightOf(node, scale), gap, top, laneStart - top);

  // On its way down a loop passes the nodes below its own, whose labels have to keep clear of it as well.
  // This follows the automatic order: a node dragged past a loop keeps the side its label had.
  for (const [link, {reach}] of loops) {
    const overhang = reach + (link.flow.value * scale) / 2;
    for (const [end, side] of [
      [link.source, 'right'],
      [link.target, 'left'],
    ] as const) {
      for (const node of columns[end.column]) {
        if (!isReal(node) || node.y <= end.y) continue;
        nodeOverhang[node.id][side] = Math.max(nodeOverhang[node.id][side], overhang);
      }
    }
  }

  const left = padding.left + margin.left;
  const span = Math.max(0, room - margin.left - margin.right);
  const columnX = (column: number) =>
    left + (columns.length > 1 ? (span * column) / (columns.length - 1) : 0);

  const nodes = graph.nodes.map((node): LayoutNode => ({
    name: graph.names[node.id],
    line: node.line,
    column: node.column,
    value: node.size,
    inflow: graph.inflow[node.id],
    outflow: graph.outflow[node.id],
    x: columnX(node.column),
    y: node.y,
    height: heightOf(node, scale),
    overhang: nodeOverhang[node.id],
  }));

  const layoutLinks = links.map((link): LayoutLink => {
    const width = link.flow.value * scale;
    const layoutLink: LayoutLink = {
      index: link.index,
      source: link.source.id,
      target: link.target.id,
      value: link.flow.value,
      width,
      color: link.flow.color,
      via: link.dummies.map((dummy) => ({
        x: columnX(dummy.column) + nodeWidth / 2,
        y: dummy.y + heightOf(dummy, scale) / 2,
      })),
    };
    const loop = loops.get(link);
    if (loop) Object.assign(layoutLink, loop);
    return layoutLink;
  });

  return {nodes, links: layoutLinks, nodeWidth};
}

/** Loops reaching over fewer columns get the lane closest to the nodes, so nested loops do not cross. */
const loopSpan = (link: LayerLink) => link.source.column - link.target.column;

const isReal = (node: LayerNode) => node.id >= 0;

function gapWeight(a: LayerNode, b: LayerNode): number {
  return isReal(a) && isReal(b) ? 1 : DUMMY_GAP;
}

/** Total gap of a column in units of the real-node gap. */
function gapUnits(column: LayerNode[]): number {
  let units = 0;
  for (let i = 1; i < column.length; i++) units += gapWeight(column[i - 1], column[i]);
  return units;
}

/** Stacks each column centered, then pulls nodes towards their neighbors without changing their order. */
function arrange(
  columns: LayerNode[][],
  heightOf: (node: LayerNode) => number,
  gap: number,
  top: number,
  height: number,
) {
  const gapBefore = (column: LayerNode[], i: number) =>
    i > 0 ? gap * gapWeight(column[i - 1], column[i]) : 0;

  /** Pushes nodes apart top-down, then back up from the bottom edge. */
  const settle = (column: LayerNode[]) => {
    let y = top;
    column.forEach((node, i) => {
      node.y = Math.max(node.y, y + gapBefore(column, i));
      y = node.y + heightOf(node);
    });
    let limit = top + height;
    for (let i = column.length - 1; i >= 0; i--) {
      column[i].y = Math.min(column[i].y, limit - heightOf(column[i]));
      limit = column[i].y - gapBefore(column, i);
    }
  };

  for (const column of columns) {
    const used = column.reduce((sum, node, i) => sum + heightOf(node) + gapBefore(column, i), 0);
    let y = top + Math.max(0, (height - used) / 2);
    column.forEach((node, i) => {
      y += gapBefore(column, i);
      node.y = y;
      y += heightOf(node);
    });
  }

  const target = (node: LayerNode, edges: LayerEdge[]) => {
    let weighted = 0;
    let weights = 0;
    for (const edge of edges) {
      const neighbor = edge.from === node ? edge.to : edge.from;
      weighted += (neighbor.y + heightOf(neighbor) / 2) * edge.value;
      weights += edge.value;
    }
    return weights > 0 ? weighted / weights - heightOf(node) / 2 : node.y;
  };

  const iterations = Math.max(
    MIN_RELAX_ITERATIONS,
    Math.round(RELAX_ITERATIONS * effortOf(columns)),
  );
  for (let i = 0; i < iterations; i++) {
    const strength = 1 - (0.7 * i) / iterations;
    for (let c = 1; c < columns.length; c++) {
      for (const node of columns[c]) node.y += (target(node, node.ins) - node.y) * strength;
      settle(columns[c]);
    }
    for (let c = columns.length - 2; c >= 0; c--) {
      for (const node of columns[c]) node.y += (target(node, node.outs) - node.y) * strength;
      settle(columns[c]);
    }
  }
}
