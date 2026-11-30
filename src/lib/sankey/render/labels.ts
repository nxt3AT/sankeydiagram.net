import type {SankeySettings} from '@/lib/sankey/settings';

export type LabelAnchor = 'start' | 'middle' | 'end';
export type Placement = SankeySettings['nodeTextPlacement'];

/**
 * Which side of its node a label sits on. Every column keeps its labels to itself in the gap next to it:
 * to the right of the node, except for the last column, which has no gap on that side. "outside" moves
 * the first and last column beyond the diagram, "inside" keeps them within.
 */
export function labelSide(
  column: number,
  lastColumn: number,
  placement: Placement,
): 'left' | 'right' {
  if (placement === 'outside') return column === 0 ? 'left' : 'right';
  return column === lastColumn ? 'left' : 'right';
}

export interface LabelTarget {
  x: number;
  y: number;
  height: number;
  column: number;
  /** Size of the label's text block. */
  width: number;
  lines: number;
  /** How far loops attached to the node stick out on each side. */
  overhang: {left: number; right: number};
}

export interface LabelSpot {
  x: number;
  /** Vertical centre of the label's text block. */
  y: number;
  anchor: LabelAnchor;
}

export interface LabelLayout {
  placement: Placement;
  canvas: {width: number};
  /** Labels stay between these y values. */
  bounds: {top: number; bottom: number};
  lastColumn: number;
  nodeWidth: number;
  lineHeight: number;
  gap: number;
}

/** Where a label goes before collisions are resolved. */
function anchorFor(node: LabelTarget, layout: LabelLayout): {x: number; anchor: LabelAnchor} {
  const {placement, lastColumn, nodeWidth, gap, canvas} = layout;
  if (placement === 'above') {
    if (node.column === 0) return {x: node.x, anchor: 'start'};
    if (node.column === lastColumn) return {x: node.x + nodeWidth, anchor: 'end'};
    return {x: node.x + nodeWidth / 2, anchor: 'middle'};
  }
  if (labelSide(node.column, lastColumn, placement) === 'left') {
    return {x: Math.max(node.width, node.x - gap - node.overhang.left), anchor: 'end'};
  }
  const x = node.x + nodeWidth + gap + node.overhang.right;
  return {x: Math.min(x, canvas.width - node.width), anchor: 'start'};
}

const extent = (spot: LabelSpot, width: number): [number, number] => {
  if (spot.anchor === 'start') return [spot.x, spot.x + width];
  if (spot.anchor === 'end') return [spot.x - width, spot.x];
  return [spot.x - width / 2, spot.x + width / 2];
};

/** For every label, the other labels whose horizontal extent overlaps it. */
function overlapping(spans: readonly [number, number][]): number[][] {
  const neighbours = spans.map((): number[] => []);
  const byStart = spans.map((_, i) => i).toSorted((a, b) => spans[a][0] - spans[b][0]);
  let active: number[] = [];
  for (const i of byStart) {
    active = active.filter((j) => spans[j][1] > spans[i][0]);
    for (const j of active) {
      neighbours[i].push(j);
      neighbours[j].push(i);
    }
    active.push(i);
  }
  return neighbours;
}

/**
 * Positions the label of every node and nudges labels vertically until none overlaps another or
 * leaves the canvas. Labels keep the order they have from top to bottom.
 */
export function placeLabels(nodes: readonly LabelTarget[], layout: LabelLayout): LabelSpot[] {
  const {lineHeight, placement, bounds} = layout;
  const heights = nodes.map((node) => node.lines * lineHeight);
  const spots = nodes.map((node, i): LabelSpot => {
    const {x, anchor} = anchorFor(node, layout);
    const y = placement === 'above' ? node.y - heights[i] / 2 - 2 : node.y + node.height / 2;
    return {x, y, anchor};
  });

  const order = nodes.map((_, i) => i).toSorted((a, b) => spots[a].y - spots[b].y || a - b);
  const rank: number[] = [];
  order.forEach((i, k) => (rank[i] = k));
  const neighbours = overlapping(nodes.map((node, i) => extent(spots[i], node.width)));
  const apart = (i: number, j: number) => (heights[i] + heights[j]) / 2;

  for (let pass = 0; pass < 2; pass++) {
    for (const i of order) {
      spots[i].y = Math.max(spots[i].y, bounds.top + heights[i] / 2);
      for (const j of neighbours[i]) {
        if (rank[j] < rank[i]) spots[i].y = Math.max(spots[i].y, spots[j].y + apart(i, j));
      }
    }
    for (const i of order.toReversed()) {
      spots[i].y = Math.min(spots[i].y, bounds.bottom - heights[i] / 2);
      for (const j of neighbours[i]) {
        if (rank[j] > rank[i]) spots[i].y = Math.min(spots[i].y, spots[j].y - apart(i, j));
      }
    }
  }
  return spots;
}
