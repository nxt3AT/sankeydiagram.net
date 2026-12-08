import {normalizeHex} from '@/lib/colors';
import {buildLayers, layoutSankey, placeLayout} from '@/lib/sankey/layout';
import type {NodePositionOverrides, SankeyLayout} from '@/lib/sankey/layout';
import {diagramTotal, formatValue} from '@/lib/sankey/format';
import type {Flow, ParsedDiagram} from '@/lib/sankey/parser';
import type {SankeySettings} from '@/lib/sankey/settings';
import {assignNodeColors, gradientStops, linkPaint} from '@/lib/sankey/render/colors';
import {labelRoom, placeLabels} from '@/lib/sankey/render/labels';
import type {LabelAnchor} from '@/lib/sankey/render/labels';
import {themes} from '@/lib/sankey/render/theme';
import {textWidth} from '@/lib/sankey/render/text';
import {wrapLabel} from '@/lib/sankey/render/wrap';

/** Space between a node's name and its value, in em. */
const VALUE_GAP = 0.4;
const LABEL_GAP = 9;
/** Labels stay this far from the top edge, and from the bottom edge without a watermark. */
const LABEL_EDGE = 4;
/** Space at the bottom of the canvas the diagram keeps free for the watermark. */
const WATERMARK_SPACE = 20;
/** Labels reaching beyond the diagram take at most this share of the canvas width. */
const MAX_OUTSIDE_SHARE = 0.22;
/** Labels are never wrapped narrower than this many font sizes. */
const MIN_ROOM = 5;

const round = (value: number) => Math.round(value * 100) / 100;

export interface SceneNode {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  value: number;
  inflow: number;
  outflow: number;
  label: {
    /** The name, broken into lines; the value follows the last one. */
    lines: string[];
    value: string;
    /** Width of the widest line. */
    width: number;
    x: number;
    /** Baseline of the first line. */
    y: number;
    anchor: LabelAnchor;
  };
}

export interface SceneLink {
  /** Indexes into `Scene.nodes`. */
  source: number;
  target: number;
  value: number;
  width: number;
  /** Drawn as a stroke along `path` instead of a filled outline. */
  loop: boolean;
  path: string;
  /** A color, or the index of one of `Scene.gradients`. */
  paint: string | {gradient: number};
}

/** Colors from the left to the right end of a link, evenly spaced. */
export interface Gradient {
  stops: string[];
}

/** Everything a renderer needs to draw a diagram; plain data without any DOM. */
export interface Scene {
  width: number;
  height: number;
  /** Null for a transparent canvas. */
  background: string | null;
  ink: string;
  /** A slightly transparent ink for values and other secondary text, legible over any flow. */
  muted: string;
  /** Color of the outline that keeps labels legible on top of flows. */
  halo: string;
  fontSize: number;
  lineHeight: number;
  /** Space between a node's name and its value. */
  valueGap: number;
  flowOpacity: number;
  labelBackgroundOpacity: number;
  /** Where the watermark text is drawn, centered, or null when it is hidden. */
  watermark: {y: number} | null;
  total: number;
  nodes: SceneNode[];
  links: SceneLink[];
  gradients: Gradient[];
}

/** The settings that change the layout; everything else can be applied to a prepared scene cheaply. */
export const layoutSettingKeys = [
  'precision',
  'hideZeros',
  'separators',
  'prefix',
  'suffix',
  'hideNumbers',
  'valueMode',
  'colorScheme',
  'flowColorBasedOnFirstWord',
  'nodeTextPlacement',
  'nodeWidth',
  'sortNodesByLineNumber',
  'fontSize',
  'canvasWidth',
  'canvasHeight',
  'disableWatermark',
] as const;

export type LayoutSettings = Pick<SankeySettings, (typeof layoutSettingKeys)[number]>;

/** The expensive, drag-independent part of a scene. Parallel arrays follow `layout.nodes`. */
export interface PreparedScene {
  layout: SankeyLayout;
  colors: string[];
  labels: {lines: string[]; value: string; width: number}[];
  total: number;
}

const lineHeightOf = (fontSize: number) => Math.round(fontSize * 1.3);
const marginOf = (fontSize: number) => Math.max(16, Math.round(fontSize * 1.2));

/**
 * Merges positive flows with the same endpoints and explicit color into one ribbon, keeping first-appearance
 * order so repeated lines draw as a single seamless band instead of stacked paths with seams between them.
 */
function coalesceFlows(flows: readonly Flow[]): Flow[] {
  const combined: Flow[] = [];
  const byKey = new Map<string, Flow>();
  for (const flow of flows) {
    if (flow.value <= 0) continue;
    const color = flow.color ? normalizeHex(flow.color) : '';
    const key = `${flow.source}\n${flow.target}\n${color}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.value += flow.value;
    } else {
      const merged: Flow = {...flow};
      byKey.set(key, merged);
      combined.push(merged);
    }
  }
  return combined;
}

/** Lays out the diagram and everything that does not change while nodes are dragged. */
export function prepareScene(diagram: ParsedDiagram, settings: LayoutSettings): PreparedScene {
  const flows = coalesceFlows(diagram.flows);
  const {fontSize} = settings;
  const graph = buildLayers(flows);
  const total = diagramTotal(diagram.flows);
  const colors = assignNodeColors(
    graph.names,
    diagram.nodeColors,
    settings.colorScheme,
    settings.flowColorBasedOnFirstWord,
  );

  const values = graph.names.map((_, id) =>
    formatValue(Math.max(graph.inflow[id], graph.outflow[id]), settings, total),
  );
  const valueWidths = values.map((value) =>
    value ? textWidth(value, fontSize) + VALUE_GAP * fontSize : 0,
  );
  const fullWidth = (id: number) => textWidth(graph.names[id], fontSize, 600) + valueWidths[id];
  const reserved = (column: number) =>
    Math.min(
      MAX_OUTSIDE_SHARE * settings.canvasWidth,
      Math.max(
        0,
        ...graph.nodes.filter((node) => node.column === column).map((node) => fullWidth(node.id)),
      ),
    );

  const outside = settings.nodeTextPlacement === 'outside';
  const margin = marginOf(fontSize);
  const lineHeight = lineHeightOf(fontSize);
  const vertical = Math.max(margin, lineHeight / 2 + 6);
  const layout = layoutSankey(
    flows,
    {
      width: Math.max(1, settings.canvasWidth),
      height: Math.max(1, settings.canvasHeight),
      padding: {
        top: settings.nodeTextPlacement === 'above' ? vertical + lineHeight : vertical,
        bottom: vertical + (settings.disableWatermark ? 0 : WATERMARK_SPACE),
        left: outside ? margin + reserved(0) + LABEL_GAP : margin,
        right: outside ? margin + reserved(graph.columns.length - 1) + LABEL_GAP : margin,
      },
      nodeWidth: settings.nodeWidth,
      nodeGap: Math.round(lineHeight * 1.5),
      sortByLine: settings.sortNodesByLineNumber,
    },
    graph,
  );

  const columnX: number[] = [];
  for (const node of layout.nodes) columnX[node.column] = node.x;
  const roomLayout = {
    placement: settings.nodeTextPlacement,
    canvasWidth: settings.canvasWidth,
    margin,
    nodeWidth: layout.nodeWidth,
    gap: LABEL_GAP,
    minRoom: MIN_ROOM * fontSize,
    columnX,
  };
  const labels = layout.nodes.map((node, id) => {
    const room = labelRoom(node, roomLayout);
    const {lines, width} = wrapLabel(node.name, valueWidths[id], room, fontSize);
    return {lines, value: values[id], width};
  });

  return {layout, colors, labels, total};
}

/** Applies node positions and builds the scene; cheap enough to run on every drag frame. */
export function placeScene(
  {layout, colors, labels, total}: PreparedScene,
  settings: SankeySettings,
  positions: NodePositionOverrides = {},
): Scene {
  const theme = themes[settings.canvasTheme];
  const placed = placeLayout(layout, positions);
  const {fontSize} = settings;
  const lineHeight = lineHeightOf(fontSize);
  const width = Math.max(1, settings.canvasWidth);
  const height = Math.max(1, settings.canvasHeight);
  const bottomEdge = settings.disableWatermark ? LABEL_EDGE : WATERMARK_SPACE;

  const spots = placeLabels(
    placed.nodes.map((node, i) => ({
      ...node,
      width: labels[i].width,
      lines: labels[i].lines.length,
    })),
    {
      placement: settings.nodeTextPlacement,
      canvasWidth: width,
      margin: marginOf(fontSize),
      bounds: {top: LABEL_EDGE, bottom: height - bottomEdge},
      nodeWidth: layout.nodeWidth,
      lineHeight,
      gap: LABEL_GAP,
    },
  );

  const gradients: Gradient[] = [];
  const gradientIndexes = new Map<string, number>();
  const links = placed.links.map((link): SceneLink => {
    const paint = linkPaint(
      link.color,
      colors[link.source],
      colors[link.target],
      settings.flowColorMode,
    );
    let fill: SceneLink['paint'];
    if ('color' in paint) {
      fill = paint.color;
    } else {
      // A loop runs from right to left, so its colours do too.
      const key = `${paint.from}${link.loop ? '<' : '>'}${paint.to}`;
      let gradient = gradientIndexes.get(key);
      if (gradient === undefined) {
        const stops = gradientStops(paint.from, paint.to);
        gradient = gradients.push({stops: link.loop ? stops.toReversed() : stops}) - 1;
        gradientIndexes.set(key, gradient);
      }
      fill = {gradient};
    }
    return {
      source: link.source,
      target: link.target,
      value: link.value,
      width: round(link.drawnWidth),
      loop: link.loop,
      path: link.path,
      paint: fill,
    };
  });

  return {
    width,
    height,
    background: settings.transparentBackground ? null : theme.background,
    ink: theme.ink,
    muted: theme.muted,
    halo: theme.background,
    fontSize,
    lineHeight,
    valueGap: VALUE_GAP * fontSize,
    flowOpacity: Math.min(1, (settings.flowOpacity / 100) * theme.flowBoost),
    labelBackgroundOpacity: settings.nodeTextBackgroundOpacity / 100,
    watermark: settings.disableWatermark ? null : {y: height - WATERMARK_SPACE + 8},
    total,
    nodes: placed.nodes.map((node, i) => ({
      name: node.name,
      x: round(node.x),
      y: round(node.y),
      width: layout.nodeWidth,
      height: round(node.height),
      fill: settings.nodeUseColors ? colors[i] : theme.ink,
      value: node.value,
      inflow: node.inflow,
      outflow: node.outflow,
      label: {
        ...labels[i],
        x: round(spots[i].x),
        y: round(spots[i].y - ((labels[i].lines.length - 1) * lineHeight) / 2 + fontSize * 0.35),
        anchor: spots[i].anchor,
      },
    })),
    links,
    gradients,
  };
}
