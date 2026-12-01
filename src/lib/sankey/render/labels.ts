import type {SankeySettings} from '@/lib/sankey/settings';

/** Labels above their nodes may take this share of the column spacing, as neighbors center over their own node. */
const ABOVE_ROOM_SHARE = 0.5;

export type LabelAnchor = 'start' | 'middle' | 'end';
export type Placement = SankeySettings['nodeTextPlacement'];
export type Side = 'left' | 'right';

/** Whether a node stands in the outermost column on either side of the diagram. */
export interface Edge {
  first: boolean;
  last: boolean;
}

const edgeOf = (column: number, lastColumn: number): Edge => ({
  first: column === 0,
  last: column === lastColumn,
});

interface Overhang {
  left: number;
  right: number;
}

/**
 * Which side of its node a label sits on. Every column keeps its labels to itself in the gap next to it:
 * to the right of the node, except for the last column, which has no gap on that side. "outside" moves
 * the first and last column beyond the diagram, "inside" keeps them within. A label never sits behind
 * loops attached to its node when the other side is free of them.
 */
export function labelSide(placement: Placement, {first, last}: Edge, overhang: Overhang): Side {
  const preferred: Side =
    placement === 'outside' ? (first ? 'left' : 'right') : last && !first ? 'left' : 'right';
  const other = preferred === 'left' ? 'right' : 'left';
  return overhang[preferred] > 0 && overhang[other] === 0 ? other : preferred;
}

export interface RoomLayout {
  placement: Placement;
  canvasWidth: number;
  /** Space kept free between labels and the edges of the canvas. */
  margin: number;
  nodeWidth: number;
  gap: number;
  /** Labels are never given less room than this. */
  minRoom: number;
  /** X of every column of nodes. */
  columnX: readonly number[];
}

/** How wide the label of a node may be before it wraps: the room its side of the node has. */
export function labelRoom(
  node: {column: number; x: number; overhang: Overhang},
  layout: RoomLayout,
): number {
  const {placement, canvasWidth, margin, nodeWidth, gap, minRoom, columnX} = layout;
  const last = columnX.length - 1;
  const edge = edgeOf(node.column, last);
  const between = (column: number) => columnX[column + 1] - columnX[column] - nodeWidth - 2 * gap;
  let room: number;
  if (placement === 'above') {
    room = ((columnX[last] - columnX[0]) / Math.max(1, last)) * ABOVE_ROOM_SHARE;
  } else if (labelSide(placement, edge, node.overhang) === 'left') {
    room = edge.first
      ? node.x - gap - node.overhang.left - margin
      : (between(node.column - 1) - node.overhang.left) / 2;
  } else if (edge.last) {
    room = canvasWidth - margin - (node.x + nodeWidth + gap + node.overhang.right);
  } else {
    const free = between(node.column) - node.overhang.right;
    room = placement === 'inside' && node.column + 1 === last ? free / 2 : free;
  }
  return Math.max(room, minRoom);
}

export interface LabelTarget {
  column: number;
  x: number;
  y: number;
  height: number;
  /** Size of the label's text block. */
  width: number;
  lines: number;
  /** How far loops attached to the node, or passing it from a node above, stick out on each side. */
  overhang: Overhang;
}

export interface LabelSpot {
  x: number;
  /** Vertical center of the label's text block. */
  y: number;
  anchor: LabelAnchor;
}

export interface LabelLayout {
  placement: Placement;
  /** Labels stay between `margin` and `canvasWidth - margin`. */
  canvasWidth: number;
  margin: number;
  /** Labels stay between these y values. */
  bounds: {top: number; bottom: number};
  nodeWidth: number;
  lineHeight: number;
  gap: number;
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Where a label goes before collisions are resolved; always inside the canvas. */
function anchorFor(
  node: LabelTarget,
  edge: Edge,
  layout: LabelLayout,
): {x: number; anchor: LabelAnchor} {
  const {placement, nodeWidth, gap, canvasWidth, margin} = layout;
  const rightmost = canvasWidth - margin;
  if (placement === 'above') {
    if (edge.first) return {x: node.x, anchor: 'start'};
    if (edge.last) return {x: node.x + nodeWidth, anchor: 'end'};
    return {x: node.x + nodeWidth / 2, anchor: 'middle'};
  }
  if (labelSide(placement, edge, node.overhang) === 'left') {
    const x = node.x - gap - node.overhang.left;
    return {
      x: clamp(x, margin + node.width, Math.max(margin + node.width, rightmost)),
      anchor: 'end',
    };
  }
  const x = node.x + nodeWidth + gap + node.overhang.right;
  return {x: clamp(x, margin, Math.max(margin, rightmost - node.width)), anchor: 'start'};
}

const extent = (spot: LabelSpot, width: number): [number, number] => {
  if (spot.anchor === 'start') return [spot.x, spot.x + width];
  if (spot.anchor === 'end') return [spot.x - width, spot.x];
  return [spot.x - width / 2, spot.x + width / 2];
};

/** For every label, the other labels whose horizontal extent overlaps it. */
function overlapping(spans: readonly [number, number][]): number[][] {
  const neighbors = spans.map((): number[] => []);
  const byStart = spans.map((_, i) => i).toSorted((a, b) => spans[a][0] - spans[b][0]);
  let active: number[] = [];
  for (const i of byStart) {
    active = active.filter((j) => spans[j][1] > spans[i][0]);
    for (const j of active) {
      neighbors[i].push(j);
      neighbors[j].push(i);
    }
    active.push(i);
  }
  return neighbors;
}

/** Groups of labels that have to be kept apart from each other, found through their overlaps. */
function groups(neighbors: readonly number[][]): number[][] {
  const seen = neighbors.map(() => false);
  const result: number[][] = [];
  neighbors.forEach((_, start) => {
    if (seen[start]) return;
    const group = [start];
    seen[start] = true;
    for (let head = 0; head < group.length; head++) {
      for (const j of neighbors[group[head]]) {
        if (!seen[j]) {
          seen[j] = true;
          group.push(j);
        }
      }
    }
    result.push(group);
  });
  return result;
}

/**
 * Positions the label of every node and nudges labels vertically until none overlaps another. Labels keep
 * the order they have from top to bottom and stay inside the canvas. A group of labels that cannot all
 * fit is spread over the whole height instead, overlapping evenly.
 */
export function placeLabels(nodes: readonly LabelTarget[], layout: LabelLayout): LabelSpot[] {
  const {lineHeight, placement, bounds} = layout;
  const heights = nodes.map((node) => node.lines * lineHeight);
  const lastColumn = Math.max(...nodes.map((node) => node.column));
  const spots = nodes.map((node, i): LabelSpot => {
    const {x, anchor} = anchorFor(node, edgeOf(node.column, lastColumn), layout);
    const y = placement === 'above' ? node.y - heights[i] / 2 - 2 : node.y + node.height / 2;
    return {x, y, anchor};
  });

  const wanted = spots.map((spot) => spot.y);
  const order = nodes.map((_, i) => i).toSorted((a, b) => spots[a].y - spots[b].y || a - b);
  const rank: number[] = [];
  order.forEach((i, k) => (rank[i] = k));
  const neighbors = overlapping(nodes.map((node, i) => extent(spots[i], node.width)));
  const top = (i: number) => bounds.top + heights[i] / 2;
  const bottom = (i: number) => bounds.bottom - heights[i] / 2;

  /** Pushes the labels of a group apart, top-down and back up; `squeeze` shrinks the distances demanded. */
  const spread = (group: number[], squeeze: number) => {
    const apart = (i: number, j: number) => (squeeze * (heights[i] + heights[j])) / 2;
    for (let pass = 0; pass < 2; pass++) {
      for (const i of group) {
        spots[i].y = Math.max(spots[i].y, top(i));
        for (const j of neighbors[i]) {
          if (rank[j] < rank[i]) spots[i].y = Math.max(spots[i].y, spots[j].y + apart(i, j));
        }
      }
      for (const i of group.toReversed()) {
        spots[i].y = Math.min(spots[i].y, bottom(i));
        for (const j of neighbors[i]) {
          if (rank[j] > rank[i]) spots[i].y = Math.min(spots[i].y, spots[j].y - apart(i, j));
        }
      }
    }
  };

  for (const group of groups(neighbors)) {
    const sorted = group.toSorted((a, b) => rank[a] - rank[b]);
    spread(sorted, 1);
    if (sorted.every((i) => spots[i].y >= top(i))) continue;
    const ends = (heights[sorted[0]] + heights[sorted.at(-1)!]) / 2;
    const needed = sorted.reduce((sum, i) => sum + heights[i], 0) - ends;
    for (const i of sorted) spots[i].y = wanted[i];
    spread(sorted, Math.max(0, (bounds.bottom - bounds.top - ends) / needed));
  }
  return spots;
}
