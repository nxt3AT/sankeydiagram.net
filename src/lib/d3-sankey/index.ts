import type {
  ParsedFlow,
  SankeyGraph,
  SankeyLink,
  SankeyNode,
  SankeySettings,
  NodePositionOverrides,
} from '@/lib/sankey-types';

// ---------------------------------------------------------------------------
// Internal working types
// ---------------------------------------------------------------------------

interface WorkNode {
  name: string;
  depth: number;
  value: number;
  lineNumber: number;
  sourceLinks: WorkLink[];
  targetLinks: WorkLink[];
  _x: number;
  _y: number;
  _height: number;
}

interface WorkLink {
  source: WorkNode;
  target: WorkNode;
  value: number;
  color?: string;
  index: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const NODE_PADDING = 40; // vertical gap between nodes in the same column
const NODE_HEIGHT_FACTOR = 0.65; // fraction of maximum possible scale to use (smaller = more spacing)
const LAYOUT_ITERATIONS = 32; // relaxation iterations

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Compute the full Sankey layout from parsed flows and settings.
 *
 * Returns positioned nodes and links ready for SVG rendering.
 */
export function computeSankeyLayout(
  flows: ParsedFlow[],
  settings: SankeySettings,
  nodePositionOverrides?: NodePositionOverrides,
): SankeyGraph {
  if (flows.length === 0) return {nodes: [], links: []};

  // 1. Build the graph
  const {nodes, links} = buildGraph(flows);

  // 2. Assign depths (columns)
  assignDepths(nodes);

  // 3. Compute node values
  computeNodeValues(nodes);

  // 4. Position nodes horizontally
  const {canvasWidth, canvasHeight, nodeWidth, sortNodesByLineNumber} = settings;
  const verticalPadding = 30;

  // Extra horizontal padding for "outside" text placement so edge labels fit
  let horizontalPadding = 40;
  if (settings.nodeTextPlacement === 'outside') {
    const maxDepthValue = Math.max(...nodes.map((n) => n.depth), 0);
    const edgeNodes = nodes.filter((n) => n.depth === 0 || n.depth === maxDepthValue);
    const maxEdgeNameLength = Math.max(...edgeNodes.map((n) => n.name.length), 0);
    // Estimate value text length: space + prefix + ~10 digits + suffix
    const valueTextEstimate = settings.hideNumbers
      ? 0
      : 1 + settings.prefix.length + 10 + settings.suffix.length;
    const estimatedMaxLabelWidth =
      (maxEdgeNameLength + valueTextEstimate) * settings.fontSize * 0.65;
    horizontalPadding = Math.max(40, estimatedMaxLabelWidth + 16);
  }

  const usableWidth = canvasWidth - horizontalPadding * 2 - nodeWidth;
  const usableHeight = canvasHeight - verticalPadding * 2;

  positionNodesHorizontally(nodes, usableWidth, horizontalPadding);

  // 5. Barycenter crossing minimization (reorders nodes within columns)
  barycenterCrossingMinimization(nodes, sortNodesByLineNumber);

  // 6. Compute scale and position nodes vertically
  const scale = positionNodesVertically(nodes, usableHeight, verticalPadding);

  // 7. Iterative relaxation to fine-tune positions
  relaxLayout(nodes, usableHeight, verticalPadding, LAYOUT_ITERATIONS);

  // 7.5. Spread nodes across full canvas height (relaxation clusters them)
  spreadNodesVertically(nodes, usableHeight, verticalPadding);

  // 8. Convert to output types (using the consistent scale for link widths)
  const outputNodes = toOutputNodes(nodes);
  const outputLinks = toOutputLinks(links, outputNodes, scale);

  // 9. Apply manual position overrides (from drag & drop)
  if (nodePositionOverrides) {
    for (const node of outputNodes) {
      if (node.name in nodePositionOverrides) {
        const override = nodePositionOverrides[node.name];
        node.x = override.x;
        node.y = override.y;
      }
    }
    // Recompute link positions after overrides
    recomputeLinkPositions(outputLinks, scale);
  }

  return {nodes: outputNodes, links: outputLinks};
}

// ---------------------------------------------------------------------------
// 1. Build graph from flows
// ---------------------------------------------------------------------------

function buildGraph(flows: ParsedFlow[]): {
  nodes: WorkNode[];
  links: WorkLink[];
} {
  const nodeMap = new Map<string, WorkNode>();

  function getOrCreateNode(name: string, lineNumber: number): WorkNode {
    let node = nodeMap.get(name);
    if (!node) {
      node = {
        name,
        depth: 0,
        value: 0,
        lineNumber,
        sourceLinks: [],
        targetLinks: [],
        _x: 0,
        _y: 0,
        _height: 0,
      };
      nodeMap.set(name, node);
    } else {
      // Keep the earliest line number
      node.lineNumber = Math.min(node.lineNumber, lineNumber);
    }
    return node;
  }

  const links: WorkLink[] = flows.map((flow, index) => {
    const source = getOrCreateNode(flow.source, flow.lineNumber);
    const target = getOrCreateNode(flow.target, flow.lineNumber);
    const link: WorkLink = {
      source,
      target,
      value: Math.max(0, flow.value),
      color: flow.color,
      index,
    };
    source.sourceLinks.push(link);
    target.targetLinks.push(link);
    return link;
  });

  return {nodes: Array.from(nodeMap.values()), links};
}

// ---------------------------------------------------------------------------
// 2. Assign depths (BFS from sources, with cycle handling)
// ---------------------------------------------------------------------------

function assignDepths(nodes: WorkNode[]): void {
  const remaining = new Set(nodes);
  let currentDepth = 0;

  // Iteratively assign depth: nodes with all predecessors already assigned
  while (remaining.size > 0) {
    const nextLayer: WorkNode[] = [];
    for (const node of remaining) {
      const allPredecessorsAssigned = node.targetLinks.every((link) => !remaining.has(link.source));
      if (allPredecessorsAssigned) {
        node.depth = currentDepth;
        nextLayer.push(node);
      }
    }

    // If no progress, we have cycles – assign remaining to current depth
    if (nextLayer.length === 0) {
      for (const node of remaining) {
        node.depth = currentDepth;
      }
      break;
    }

    for (const node of nextLayer) {
      remaining.delete(node);
    }
    currentDepth++;
  }

  // Ensure targets are always at least one depth after sources
  let changed = true;
  const maxIterations = nodes.length;
  let iteration = 0;
  while (changed && iteration < maxIterations) {
    changed = false;
    iteration++;
    for (const node of nodes) {
      for (const link of node.sourceLinks) {
        if (link.target.depth <= node.depth) {
          link.target.depth = node.depth + 1;
          changed = true;
        }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 3. Compute node values
// ---------------------------------------------------------------------------

function computeNodeValues(nodes: WorkNode[]): void {
  for (const node of nodes) {
    const sumIn = node.targetLinks.reduce((s, l) => s + l.value, 0);
    const sumOut = node.sourceLinks.reduce((s, l) => s + l.value, 0);
    node.value = Math.max(sumIn, sumOut) || 0;
  }
}

// ---------------------------------------------------------------------------
// 4. Position nodes horizontally
// ---------------------------------------------------------------------------

function positionNodesHorizontally(nodes: WorkNode[], usableWidth: number, padding: number): void {
  const maxDepth = Math.max(...nodes.map((n) => n.depth), 0);
  const columnWidth = maxDepth > 0 ? usableWidth / maxDepth : 0;

  for (const node of nodes) {
    node._x = padding + node.depth * columnWidth;
  }
}

// ---------------------------------------------------------------------------
// 5. Barycenter crossing minimization
// ---------------------------------------------------------------------------

/**
 * Reorder nodes within each column to minimize link crossings using
 * the barycenter heuristic. Performs alternating forward/backward sweeps.
 *
 * Uses _y temporarily as an order index during this phase.
 */
function barycenterCrossingMinimization(nodes: WorkNode[], sortByLineNumber: boolean): void {
  const columns = groupByColumn(nodes);
  const sortedDepths = Array.from(columns.keys()).sort((a, b) => a - b);

  if (sortedDepths.length <= 1) return;

  // Initial order: alphabetical or by line number
  for (const depth of sortedDepths) {
    const colNodes = columns.get(depth)!;
    if (sortByLineNumber) {
      colNodes.sort((a, b) => a.lineNumber - b.lineNumber);
    } else {
      colNodes.sort((a, b) => a.name.localeCompare(b.name));
    }
    // Assign initial order indices for barycenter computation
    for (let i = 0; i < colNodes.length; i++) {
      colNodes[i]._y = i;
    }
  }

  const SWEEPS = 6;

  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    // Forward sweep: left to right
    for (let di = 1; di < sortedDepths.length; di++) {
      const colNodes = columns.get(sortedDepths[di])!;
      reorderByBarycenter(colNodes, 'incoming');
    }

    // Backward sweep: right to left
    for (let di = sortedDepths.length - 2; di >= 0; di--) {
      const colNodes = columns.get(sortedDepths[di])!;
      reorderByBarycenter(colNodes, 'outgoing');
    }
  }
}

/**
 * Reorder nodes in a column by computing their barycenter (weighted average
 * position of connected nodes in adjacent columns).
 */
function reorderByBarycenter(colNodes: WorkNode[], direction: 'incoming' | 'outgoing'): void {
  const barycenters = new Map<WorkNode, number>();

  for (const node of colNodes) {
    const links = direction === 'incoming' ? node.targetLinks : node.sourceLinks;
    if (links.length === 0) {
      // Keep current relative position
      barycenters.set(node, node._y);
      continue;
    }

    let weightedSum = 0;
    let totalWeight = 0;
    for (const link of links) {
      const neighbor = direction === 'incoming' ? link.source : link.target;
      weightedSum += neighbor._y * link.value;
      totalWeight += link.value;
    }

    barycenters.set(node, totalWeight > 0 ? weightedSum / totalWeight : node._y);
  }

  // Sort by barycenter value
  colNodes.sort((a, b) => barycenters.get(a)! - barycenters.get(b)!);

  // Update order indices
  for (let i = 0; i < colNodes.length; i++) {
    colNodes[i]._y = i;
  }
}

// ---------------------------------------------------------------------------
// 6. Position nodes vertically (with consistent scale)
// ---------------------------------------------------------------------------

/**
 * Compute a single global scale factor (value -> pixels) that ensures all
 * columns fit within the available height. Node heights and link widths both
 * use this same scale, guaranteeing that the sum of link widths at any node
 * exactly equals the node's visual height.
 *
 * Node height = node.value * scale
 * Link width  = link.value * scale
 *
 * Returns the computed scale factor.
 */
function positionNodesVertically(nodes: WorkNode[], usableHeight: number, padding: number): number {
  const columns = groupByColumn(nodes);

  // Compute scale from the most constrained column:
  //   usableHeight = sum(node.value) * scale + NODE_PADDING * (numNodes - 1)
  //   => scale = (usableHeight - nodePadding) / totalValue

  let minScale = Infinity;

  for (const [, colNodes] of columns) {
    const totalValue = colNodes.reduce((s, n) => s + n.value, 0);
    if (totalValue <= 0) continue;

    const nodePadding = NODE_PADDING * Math.max(colNodes.length - 1, 0);
    const available = usableHeight - nodePadding;
    const colScale = available / totalValue;
    if (colScale < minScale) {
      minScale = colScale;
    }
  }

  // Fallback: if all columns have zero value, use a default scale.
  // Apply NODE_HEIGHT_FACTOR to shrink nodes so there's visible spacing
  // between them instead of filling the entire available height.
  const scale = minScale === Infinity ? 1 : Math.max(minScale * NODE_HEIGHT_FACTOR, 0.1);

  // Position each column using this scale
  // Nodes are already in the order set by barycenter minimization
  for (const [, colNodes] of columns) {
    let y = padding;
    for (const node of colNodes) {
      node._y = y;
      node._height = Math.max(node.value * scale, 1);
      y += node._height + NODE_PADDING;
    }

    // Distribute extra vertical space between nodes to spread them apart
    const totalUsed = y - NODE_PADDING - padding;
    if (totalUsed < usableHeight && colNodes.length > 1) {
      const extraSpace = usableHeight - totalUsed;
      const extraPerGap = extraSpace / (colNodes.length - 1);
      for (let i = 1; i < colNodes.length; i++) {
        colNodes[i]._y += extraPerGap * i;
      }
    } else if (totalUsed < usableHeight) {
      // Single node in column: center it vertically
      const offset = (usableHeight - totalUsed) / 2;
      for (const node of colNodes) {
        node._y += offset;
      }
    }
  }

  return scale;
}

// ---------------------------------------------------------------------------
// 7. Relaxation to fine-tune positions
// ---------------------------------------------------------------------------

function relaxLayout(
  nodes: WorkNode[],
  usableHeight: number,
  padding: number,
  iterations: number,
): void {
  const alpha = 0.5;

  for (let i = 0; i < iterations; i++) {
    const factor = alpha * (1 - i / iterations);

    // Relax based on incoming links
    for (const node of nodes) {
      if (node.targetLinks.length === 0) continue;

      let weightedSum = 0;
      let totalWeight = 0;
      for (const link of node.targetLinks) {
        weightedSum += (link.source._y + link.source._height / 2) * link.value;
        totalWeight += link.value;
      }

      if (totalWeight > 0) {
        const target = weightedSum / totalWeight - node._height / 2;
        node._y += (target - node._y) * factor;
      }
    }

    resolveOverlaps(nodes, usableHeight, padding);

    // Relax based on outgoing links
    for (const node of nodes) {
      if (node.sourceLinks.length === 0) continue;

      let weightedSum = 0;
      let totalWeight = 0;
      for (const link of node.sourceLinks) {
        weightedSum += (link.target._y + link.target._height / 2) * link.value;
        totalWeight += link.value;
      }

      if (totalWeight > 0) {
        const target = weightedSum / totalWeight - node._height / 2;
        node._y += (target - node._y) * factor;
      }
    }

    resolveOverlaps(nodes, usableHeight, padding);
  }
}

function resolveOverlaps(nodes: WorkNode[], usableHeight: number, padding: number): void {
  const columns = groupByColumn(nodes);

  for (const [, colNodes] of columns) {
    colNodes.sort((a, b) => a._y - b._y);

    // Push down overlapping nodes
    let y = padding;
    for (const node of colNodes) {
      if (node._y < y) node._y = y;
      y = node._y + node._height + NODE_PADDING;
    }

    // Push up if overflowing bottom
    const bottomLimit = padding + usableHeight;
    y = bottomLimit;
    for (let i = colNodes.length - 1; i >= 0; i--) {
      const node = colNodes[i];
      if (node._y + node._height > y) {
        node._y = y - node._height;
      }
      y = node._y - NODE_PADDING;
    }
  }
}

// ---------------------------------------------------------------------------
// 8. Convert to output types
// ---------------------------------------------------------------------------

function toOutputNodes(nodes: WorkNode[]): SankeyNode[] {
  return nodes.map((node) => ({
    name: node.name,
    x: node._x,
    y: node._y,
    value: node.value,
    height: node._height,
    depth: node.depth,
    lineNumber: node.lineNumber,
  }));
}

/**
 * Convert work links to output links with consistent pixel widths.
 *
 * Link width = link.value * scale (same scale used for node heights).
 * Links stack flush at each node — visual gaps are applied in the path shape.
 */
function toOutputLinks(links: WorkLink[], outputNodes: SankeyNode[], scale: number): SankeyLink[] {
  const nodeMap = new Map<string, SankeyNode>();
  for (const node of outputNodes) {
    nodeMap.set(node.name, node);
  }

  // Track running y-offsets per node for stacking links
  const sourceOffsets = new Map<string, number>();
  const targetOffsets = new Map<string, number>();

  // Sort links by target y-position for cleaner stacking
  const sortedLinks = [...links].sort((a, b) => {
    const aTarget = nodeMap.get(a.target.name)!;
    const bTarget = nodeMap.get(b.target.name)!;
    return aTarget.y - bTarget.y;
  });

  return sortedLinks.map((link) => {
    const sourceNode = nodeMap.get(link.source.name)!;
    const targetNode = nodeMap.get(link.target.name)!;

    // Link width uses the same scale as node heights — guarantees consistency
    const linkWidth = link.value * scale;

    const sy = sourceOffsets.get(link.source.name) ?? 0;
    const ty = targetOffsets.get(link.target.name) ?? 0;

    // Flush stacking — no gap at the node connection point
    sourceOffsets.set(link.source.name, sy + linkWidth);
    targetOffsets.set(link.target.name, ty + linkWidth);

    return {
      source: sourceNode,
      target: targetNode,
      value: link.value,
      width: linkWidth,
      sy,
      ty,
      color: link.color,
      index: link.index,
    };
  });
}

/**
 * Recompute link positions after node position overrides (drag & drop).
 * Uses the same consistent scale for link widths. Flush stacking.
 */
function recomputeLinkPositions(links: SankeyLink[], scale: number): void {
  const sourceOffsets = new Map<string, number>();
  const targetOffsets = new Map<string, number>();

  // Sort by target y for consistent stacking
  links.sort((a, b) => a.target.y - b.target.y);

  for (const link of links) {
    const linkWidth = link.value * scale;

    const sy = sourceOffsets.get(link.source.name) ?? 0;
    const ty = targetOffsets.get(link.target.name) ?? 0;

    link.sy = sy;
    link.ty = ty;
    link.width = linkWidth;

    sourceOffsets.set(link.source.name, sy + linkWidth);
    targetOffsets.set(link.target.name, ty + linkWidth);
  }
}

// ---------------------------------------------------------------------------
// 7.5. Spread nodes across full canvas height
// ---------------------------------------------------------------------------

/**
 * After relaxation, nodes tend to cluster together. This step
 * re-distributes them across the full usable height while preserving
 * the relative vertical order determined by barycenter + relaxation.
 *
 * - Single-node columns: center the node vertically.
 * - Multi-node columns: spread nodes from top to bottom of the usable
 *   area with equal gaps between them.
 */
function spreadNodesVertically(nodes: WorkNode[], usableHeight: number, padding: number): void {
  const columns = groupByColumn(nodes);

  for (const [, colNodes] of columns) {
    // Sort by current y to preserve the order from relaxation
    colNodes.sort((a, b) => a._y - b._y);

    const totalNodeHeight = colNodes.reduce((s, n) => s + n._height, 0);

    if (colNodes.length === 1) {
      // Center single node vertically
      colNodes[0]._y = padding + (usableHeight - colNodes[0]._height) / 2;
      continue;
    }

    // Distribute nodes across the full usable height with equal gaps
    const availableForGaps = usableHeight - totalNodeHeight;
    const gap = Math.max(availableForGaps / (colNodes.length - 1), NODE_PADDING);

    // If gaps fit within usable height, spread edge-to-edge.
    // Otherwise center the block (very dense columns).
    const totalWithGaps = totalNodeHeight + gap * (colNodes.length - 1);
    let y = totalWithGaps <= usableHeight ? padding + (usableHeight - totalWithGaps) / 2 : padding;

    for (const node of colNodes) {
      node._y = y;
      y += node._height + gap;
    }
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function groupByColumn(nodes: WorkNode[]): Map<number, WorkNode[]> {
  const columns = new Map<number, WorkNode[]>();
  for (const node of nodes) {
    const col = columns.get(node.depth) ?? [];
    col.push(node);
    columns.set(node.depth, col);
  }
  return columns;
}

// ---------------------------------------------------------------------------
// SVG path generation for links
// ---------------------------------------------------------------------------

const LINK_CURVATURE = 0.35; // 0 = straight, 0.5 = standard S-curve; lower = flatter/less round
const LINK_SEGMENTS = 24; // number of line segments per edge

interface Vec2 {
  x: number;
  y: number;
}

/** Evaluate a cubic Bézier at parameter t. */
function bezierPoint(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

/** Evaluate the derivative (tangent) of a cubic Bézier at parameter t. */
function bezierTangent(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const mt = 1 - t;
  return {
    x: 3 * (mt * mt * (p1.x - p0.x) + 2 * mt * t * (p2.x - p1.x) + t * t * (p3.x - p2.x)),
    y: 3 * (mt * mt * (p1.y - p0.y) + 2 * mt * t * (p2.y - p1.y) + t * t * (p3.y - p2.y)),
  };
}

/**
 * Generate the SVG `d` attribute for a link as a filled-area shape with
 * constant **perpendicular** width (no visual pinching on steep curves).
 *
 * 1. A center-line cubic Bézier is computed from source to target with
 *    curvature factor `LINK_CURVATURE` (< 0.5 for flatter, less round curves).
 * 2. The Bézier is sampled at `LINK_SEGMENTS` evenly-spaced parameter values.
 * 3. At each sample the tangent-perpendicular normal is computed and the point
 *    is offset by ±halfWidth to produce the top and bottom edge points.
 * 4. The path traces the top edge left→right, then the bottom edge right→left,
 *    forming a closed polygon of constant visual thickness.
 */
export function generateLinkPath(link: SankeyLink, nodeWidth: number): string {
  const x0 = link.source.x + nodeWidth; // right edge of source
  const x1 = link.target.x; // left edge of target
  const dx = x1 - x0;

  // Center-line endpoints (vertical center of the flow slot at each node)
  const yc0 = link.source.y + link.sy + link.width / 2;
  const yc1 = link.target.y + link.ty + link.width / 2;

  // Center-line cubic Bézier control points (horizontal tangent at both ends)
  const P0: Vec2 = {x: x0, y: yc0};
  const P1: Vec2 = {x: x0 + dx * LINK_CURVATURE, y: yc0};
  const P2: Vec2 = {x: x1 - dx * LINK_CURVATURE, y: yc1};
  const P3: Vec2 = {x: x1, y: yc1};

  const hw = link.width / 2;
  const n = LINK_SEGMENTS;

  // Sample center-line, offset perpendicular to tangent for constant visual width
  const topPts: string[] = [];
  const botPts: string[] = [];

  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const pt = bezierPoint(P0, P1, P2, P3, t);
    const tn = bezierTangent(P0, P1, P2, P3, t);
    const len = Math.sqrt(tn.x * tn.x + tn.y * tn.y) || 1;

    // Normal pointing "up" / to the left of travel direction (SVG coords)
    const nx = tn.y / len;
    const ny = -tn.x / len;

    const tx = Math.round((pt.x + nx * hw) * 100) / 100;
    const ty = Math.round((pt.y + ny * hw) * 100) / 100;
    const bx = Math.round((pt.x - nx * hw) * 100) / 100;
    const by = Math.round((pt.y - ny * hw) * 100) / 100;

    topPts.push(`${tx},${ty}`);
    botPts.push(`${bx},${by}`);
  }

  // Top edge left→right, bottom edge right→left, close
  let path = `M${topPts[0]}`;
  for (let i = 1; i <= n; i++) {
    path += ` L${topPts[i]}`;
  }
  for (let i = n; i >= 0; i--) {
    path += ` L${botPts[i]}`;
  }
  path += ' Z';

  return path;
}
