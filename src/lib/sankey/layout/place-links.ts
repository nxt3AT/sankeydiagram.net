import type {Knot} from '@/lib/sankey/layout/path';
import {ribbonPath} from '@/lib/sankey/layout/path';
import type {
  LayoutLink,
  LayoutNode,
  NodePositionOverrides,
  PlacedLink,
  SankeyGraph,
  SankeyLayout,
} from '@/lib/sankey/layout/types';

/**
 * The cheap half of the layout: moves nodes to their manual positions, restacks the links on every
 * node (ordered by where they lead to, so they do not cross needlessly) and rebuilds their paths.
 * This is all a drag frame has to run.
 */
const centerY = (node: LayoutNode) => node.y + node.height / 2;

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

  const sourceSlots = stackSlots(nodes, layout.links, 'source', (link) => {
    return link.lane ?? link.via[0]?.y ?? centerY(nodes[link.target]);
  });
  const targetSlots = stackSlots(nodes, layout.links, 'target', (link) => {
    return link.lane ?? link.via.at(-1)?.y ?? centerY(nodes[link.source]);
  });

  const links = layout.links.map((link, i): PlacedLink => {
    const source = nodes[link.source];
    const target = nodes[link.target];
    const sourceY = sourceSlots[i];
    const targetY = targetSlots[i];
    const start: Knot = {x: source.x + nodeWidth, y: sourceY + link.width / 2, dir: 1};
    const end: Knot = {x: target.x, y: targetY + link.width / 2, dir: 1};
    const middle: Knot[] =
      link.lane === undefined
        ? link.via.map((point) => ({...point, dir: 1}))
        : [{x: (start.x + end.x) / 2, y: link.lane, dir: -1}];
    return {
      index: link.index,
      source,
      target,
      value: link.value,
      width: link.width,
      color: link.color,
      sourceY,
      targetY,
      path: ribbonPath([start, ...middle, end], link.width),
    };
  });

  return {nodes, links};
}

/** Top y of every link on one side of its node, with the links stacked flush in `order`. */
function stackSlots(
  nodes: LayoutNode[],
  links: LayoutLink[],
  side: 'source' | 'target',
  order: (link: LayoutLink) => number,
): number[] {
  const byNode: number[][] = nodes.map(() => []);
  links.forEach((link, i) => byNode[link[side]].push(i));

  const slots = links.map(() => 0);
  byNode.forEach((indexes, node) => {
    let y = nodes[node].y;
    for (const i of indexes.toSorted((a, b) => order(links[a]) - order(links[b]) || a - b)) {
      slots[i] = y;
      y += links[i].width;
    }
  });
  return slots;
}
