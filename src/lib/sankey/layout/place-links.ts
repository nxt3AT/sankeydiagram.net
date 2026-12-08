import {LOOP_TURN, loopPath, ribbonPath} from '@/lib/sankey/layout/path';
import type {
  LayoutLink,
  LayoutNode,
  NodePositionOverrides,
  PlacedLink,
  Point,
  SankeyGraph,
  SankeyLayout,
} from '@/lib/sankey/layout/types';

/** Flows are drawn at least this thick, so that tiny ones do not vanish. */
const MIN_DRAWN_WIDTH = 1;
/** Gap between a node and a loop that has to run below it after the node was dragged. */
const LANE_CLEARANCE = 2 * LOOP_TURN;

const reachOf = (link: LayoutLink) => link.reach ?? LOOP_TURN + link.width / 2;
/** Corners of a loop have the radius of its thickness plus the turn; the innermost ones may be tighter. */
const radiusOf = (link: LayoutLink) => Math.min(reachOf(link), link.width + LOOP_TURN);
const centerY = (node: LayoutNode) => node.y + node.height / 2;

/**
 * Whether a link runs against the flow. The loops of the layout (its back edges) stay loops until their
 * target is dragged clear of the source; any other link turns into one when its target is dragged to the
 * left of its source, where the columns are closer than a node is wide at most halfway to it. The graph
 * decides, never the distance between columns.
 */
function isLoop(link: LayoutLink, original: LayoutNode[], placed: LayoutNode[], nodeWidth: number) {
  const dragged = placed[link.target].x - placed[link.source].x;
  if (link.lane !== undefined) return dragged <= nodeWidth;
  const pitch = original[link.target].x - original[link.source].x;
  return dragged < Math.min(nodeWidth, pitch / 2);
}

/**
 * The waypoints of a link skipping columns, moved along with its dragged ends so they keep clear of the
 * nodes in between; waypoints the ends moved past are dropped.
 */
function followNodes(
  link: LayoutLink,
  original: LayoutNode[],
  placed: LayoutNode[],
  start: Point,
  end: Point,
  nodeWidth: number,
): Point[] {
  if (link.via.length === 0) return [];
  const from = original[link.source];
  const to = original[link.target];
  const moveSource = placed[link.source].y - from.y;
  const moveTarget = placed[link.target].y - to.y;
  const span = to.x - from.x - nodeWidth;
  return link.via
    .map(({x, y}) => {
      const t = Math.min(1, Math.max(0, (x - from.x - nodeWidth) / span));
      return {x, y: y + moveSource * (1 - t) + moveTarget * t};
    })
    .filter((point) => point.x > start.x + 1 && point.x < end.x - 1);
}

/**
 * The cheap half of the layout: moves nodes to their manual positions, restacks the links on every
 * node (ordered by where they lead to, so they do not cross needlessly) and rebuilds their paths.
 * This is all a drag frame has to run.
 */
export function placeLayout(
  layout: SankeyLayout,
  positions: NodePositionOverrides = {},
): SankeyGraph {
  const {nodeWidth} = layout;
  const nodes = layout.nodes.map((node) =>
    Object.hasOwn(positions, node.name)
      ? {...node, x: positions[node.name].x, y: positions[node.name].y}
      : node,
  );

  const loops = layout.links.map((link) => isLoop(link, layout.nodes, nodes, nodeWidth));
  const sourceSlots = stackSlots(nodes, layout.links, loops, 'source', (link, i) => {
    if (loops[i]) return -reachOf(link);
    return link.via[0]?.y ?? centerY(nodes[link.target]);
  });
  const targetSlots = stackSlots(nodes, layout.links, loops, 'target', (link, i) => {
    if (loops[i]) return -reachOf(link);
    return link.via.at(-1)?.y ?? centerY(nodes[link.source]);
  });

  const links = layout.links.map((link, i): PlacedLink => {
    const source = nodes[link.source];
    const target = nodes[link.target];
    const sourceY = sourceSlots[i];
    const targetY = targetSlots[i];
    const drawnWidth = Math.max(link.width, MIN_DRAWN_WIDTH);
    const start = {x: source.x + nodeWidth, y: sourceY + link.width / 2};
    const end = {x: target.x, y: targetY + link.width / 2};
    const lane =
      link.lane ??
      Math.max(source.y + source.height, target.y + target.height) +
        link.width / 2 +
        LANE_CLEARANCE;
    const waypoints = loops[i] ? [] : followNodes(link, layout.nodes, nodes, start, end, nodeWidth);
    return {
      index: link.index,
      source: link.source,
      target: link.target,
      value: link.value,
      width: link.width,
      color: link.color,
      sourceY,
      targetY,
      loop: loops[i],
      drawnWidth,
      path: loops[i]
        ? loopPath(start, end, lane, reachOf(link), radiusOf(link))
        : ribbonPath([start, ...waypoints, end], drawnWidth),
    };
  });

  return {nodes, links};
}

/**
 * Top y of every link on one side of its node, stacked flush in `order`: ordinary links from the top of
 * the bar and loops, which come from below, up to its bottom, even where the links do not fill the bar.
 */
function stackSlots(
  nodes: LayoutNode[],
  links: LayoutLink[],
  loops: boolean[],
  side: 'source' | 'target',
  order: (link: LayoutLink, index: number) => number,
): number[] {
  const byNode: number[][] = nodes.map(() => []);
  links.forEach((link, i) => byNode[link[side]].push(i));

  const keys = links.map(order);
  const slots = links.map(() => 0);
  const stack = (indexes: number[], top: number) => {
    let y = top;
    for (const i of indexes) {
      slots[i] = y;
      y += links[i].width;
    }
  };
  byNode.forEach((indexes, n) => {
    const sorted = indexes.toSorted((a, b) => keys[a] - keys[b] || a - b);
    const looping = sorted.filter((i) => loops[i]);
    const loopsHeight = looping.reduce((sum, i) => sum + links[i].width, 0);
    stack(
      sorted.filter((i) => !loops[i]),
      nodes[n].y,
    );
    stack(looping, nodes[n].y + nodes[n].height - loopsHeight);
  });
  return slots;
}
