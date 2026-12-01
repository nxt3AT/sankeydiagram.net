export interface Point {
  x: number;
  y: number;
}

export interface LayoutOptions {
  width: number;
  height: number;
  /** Space the renderer keeps free around the diagram, e.g. for labels. */
  padding: {top: number; right: number; bottom: number; left: number};
  nodeWidth: number;
  /** Preferred vertical space between nodes of a column; shrinks when a column is crowded. */
  nodeGap: number;
  /** Keep nodes in input order within each column instead of minimizing link crossings. */
  sortByLine: boolean;
}

export interface LayoutNode {
  name: string;
  /** 1-based line where the node first appears. */
  line: number;
  column: number;
  /** Larger one of `inflow` and `outflow`; the node bar is this tall. */
  value: number;
  inflow: number;
  outflow: number;
  /** Top-left corner of the node bar. */
  x: number;
  y: number;
  height: number;
  /** How far loops attached to the node, or passing it from a node above, stick out beyond its left and right edge. */
  overhang: {left: number; right: number};
}

export interface LayoutLink {
  /** Index of the flow in the parsed input. */
  index: number;
  /** Indexes into `SankeyLayout.nodes`. */
  source: number;
  target: number;
  value: number;
  width: number;
  color?: string;
  /** Points the link passes through in the columns it skips. */
  via: Point[];
  /** Links against the flow direction run below the diagram instead; this is their center line's y. */
  lane?: number;
  /** For loops: how far their vertical runs are from the nodes. */
  reach?: number;
}

/** Result of the expensive layout; cheap to adapt to dragged nodes with `placeLayout`. */
export interface SankeyLayout {
  nodes: LayoutNode[];
  links: LayoutLink[];
  nodeWidth: number;
}

export type NodePositionOverrides = Record<string, {x: number; y: number}>;

export interface PlacedLink {
  /** Index of the flow in the parsed input. */
  index: number;
  /** Indexes into `SankeyGraph.nodes`. */
  source: number;
  target: number;
  value: number;
  width: number;
  color?: string;
  /** Top of the link's slot on the source and target node. */
  sourceY: number;
  targetY: number;
  /** Runs against the flow and is drawn as a stroke of `drawnWidth` along `path`, not as a filled ribbon. */
  loop: boolean;
  /** SVG path data of the filled ribbon, or of the center line of a loop. */
  path: string;
  /** Thickness the link is drawn with: at least a pixel, so that tiny flows stay visible. */
  drawnWidth: number;
}

export interface SankeyGraph {
  nodes: LayoutNode[];
  links: PlacedLink[];
}
