import type {VALID_COLOR_PALETTES} from '@/lib/colors';

// ---------------------------------------------------------------------------
// Parsed input
// ---------------------------------------------------------------------------

export interface ParsedFlow {
  source: string;
  target: string;
  value: number;
  color?: string;
  lineNumber: number;
}

// ---------------------------------------------------------------------------
// Layout graph (output of the layout engine)
// ---------------------------------------------------------------------------

export interface SankeyNode {
  name: string;
  /** Horizontal pixel position (left edge of the node rect). */
  x: number;
  /** Vertical pixel position (top edge of the node rect). */
  y: number;
  /** Total value flowing through this node (max of in / out). */
  value: number;
  /** Pixel height of the node rect – proportional to `value`. */
  height: number;
  /** Column index (0-based, left to right). */
  depth: number;
  /** Earliest line number where this node appears (used for sorting). */
  lineNumber: number;
}

export interface SankeyLink {
  source: SankeyNode;
  target: SankeyNode;
  value: number;
  /** Pixel width (thickness) of the link – proportional to `value`. */
  width: number;
  /** Y-offset at the source node (from top of the source rect). */
  sy: number;
  /** Y-offset at the target node (from top of the target rect). */
  ty: number;
  /** Optional explicit color for this link. */
  color?: string;
  /** Index for stable keying. */
  index: number;
}

export interface SankeyGraph {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

// ---------------------------------------------------------------------------
// Manual node position overrides (drag & drop)
// ---------------------------------------------------------------------------

export type NodePositionOverrides = Record<string, {x: number; y: number}>;

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export type ColorPalette = keyof typeof VALID_COLOR_PALETTES;
export type NodeTextPlacement = 'inside' | 'outside' | 'above';

export interface SankeySettings {
  // Data
  precision: number;
  hideZeros: boolean;
  separators: boolean;
  prefix: string;
  suffix: string;
  hideNumbers: boolean;

  // Flows
  colorScheme: ColorPalette;
  flowOpacity: number;
  flowColorBasedOnFirstWord: boolean;

  // Nodes
  nodeUseColors: boolean;
  nodeWidth: number;
  nodeTextBackgroundOpacity: number;
  nodeTextPlacement: NodeTextPlacement;
  sortNodesByLineNumber: boolean;

  // Advanced
  canvasWidth: number;
  canvasHeight: number;
  fontSize: number;
  disableWatermark: boolean;
}

export const DEFAULT_SETTINGS: SankeySettings = {
  // Data
  precision: 1,
  hideZeros: true,
  separators: false,
  prefix: '',
  suffix: '',
  hideNumbers: false,

  // Flows
  colorScheme: 'default',
  flowOpacity: 50,
  flowColorBasedOnFirstWord: false,

  // Nodes
  nodeUseColors: true,
  nodeWidth: 10,
  nodeTextBackgroundOpacity: 0,
  nodeTextPlacement: 'inside',
  sortNodesByLineNumber: false,

  // Advanced
  canvasWidth: 1920,
  canvasHeight: 1080,
  fontSize: 20,
  disableWatermark: false,
};

// ---------------------------------------------------------------------------
// Default example diagram (pre-filled in the input textarea)
// ---------------------------------------------------------------------------

export const DEFAULT_INPUT = `// Example: Monthly Budget
Salary [1500] Budget
Freelance [500] Budget
Budget [?] Rent
Budget [?] Groceries
Budget [?] Savings
Budget [?] Entertainment
Rent [800] Landlord
Groceries [300] Supermarket
Groceries [100] Farmers Market
Savings [500] Investment Account
Entertainment [100] Streaming
Entertainment [200] Dining Out`;

// ---------------------------------------------------------------------------
// URL parameter key mapping (setting key <-> query param name)
// ---------------------------------------------------------------------------

export const SETTING_URL_KEYS: Record<keyof SankeySettings, string> = {
  precision: 'sankey-settings-precision',
  hideZeros: 'sankey-settings-hidezeros',
  separators: 'sankey-settings-separators',
  prefix: 'sankey-settings-prefix',
  suffix: 'sankey-settings-suffix',
  hideNumbers: 'sankey-settings-hidenumbers',
  colorScheme: 'sankey-settings-colorscheme',
  flowOpacity: 'sankey-settings-flow-opacity',
  flowColorBasedOnFirstWord: 'sankey-settings-flow-color-based-on-first-word',
  nodeUseColors: 'sankey-settings-node-use-colors',
  nodeWidth: 'sankey-settings-node-width',
  nodeTextBackgroundOpacity: 'sankey-settings-node-text-background-opacity',
  nodeTextPlacement: 'sankey-settings-node-text-placement',
  sortNodesByLineNumber: 'sankey-settings-sort-nodes-by-linenumber',
  canvasWidth: 'sankey-settings-canvas-width',
  canvasHeight: 'sankey-settings-canvas-height',
  fontSize: 'sankey-settings-font-size',
  disableWatermark: 'sankey-settings-disable-watermark',
};
