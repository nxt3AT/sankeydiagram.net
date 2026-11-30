import {buildLayers, layoutSankey, placeLayout} from '@/lib/sankey/layout';
import type {LayoutNode, NodePositionOverrides, SankeyLayout} from '@/lib/sankey/layout';
import {diagramTotal, formatValue} from '@/lib/sankey/format';
import type {ParsedDiagram} from '@/lib/sankey/parser';
import type {SankeySettings} from '@/lib/sankey/settings';
import {assignNodeColors, linkPaint} from '@/lib/sankey/render/colors';
import {labelSide, placeLabels} from '@/lib/sankey/render/labels';
import type {LabelAnchor} from '@/lib/sankey/render/labels';
import {themes} from '@/lib/sankey/render/theme';
import {textWidth} from '@/lib/sankey/render/text';
import {wrapLabel} from '@/lib/sankey/render/wrap';

/** Space between a node's name and its value, in em. */
const VALUE_GAP = 0.4;
const LABEL_GAP = 9;
const CANVAS_EDGE = 8;
/** Labels reaching beyond the diagram take at most this share of the canvas width. */
const MAX_OUTSIDE_SHARE = 0.22;
/** Labels above their nodes may take this share of the column spacing, as neighbours centre over their own node. */
const ABOVE_ROOM_SHARE = 0.5;
/** Labels are never wrapped narrower than this many font sizes. */
const MIN_ROOM = 5;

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
  /** Index of the flow in the input. */
  index: number;
  /** Indexes into `Scene.nodes`. */
  source: number;
  target: number;
  value: number;
  width: number;
  /** Drawn as a stroke along `path` instead of a filled outline. */
  loop: boolean;
  path: string;
  /** A colour, or `url(#id)` of one of `Scene.gradients`. */
  paint: string;
}

export interface Gradient {
  id: string;
  from: string;
  to: string;
}

/** Everything a renderer needs to draw a diagram; plain data without any DOM. */
export interface Scene {
  width: number;
  height: number;
  /** Null for a transparent canvas. */
  background: string | null;
  ink: string;
  muted: string;
  /** Colour of the outline that keeps labels legible on top of flows. */
  halo: string;
  fontSize: number;
  lineHeight: number;
  /** Space between a node's name and its value. */
  valueGap: number;
  flowOpacity: number;
  labelBackgroundOpacity: number;
  watermark: boolean;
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

/** How wide the label of a node may be before it wraps: the room its side of the node has. */
function labelRoom(
  node: LayoutNode,
  columnX: readonly number[],
  nodeWidth: number,
  settings: LayoutSettings,
): number {
  const {nodeTextPlacement: placement, canvasWidth} = settings;
  const last = columnX.length - 1;
  const between = (column: number) =>
    columnX[column + 1] - columnX[column] - nodeWidth - 2 * LABEL_GAP;
  let room: number;
  if (placement === 'above') {
    room = ((columnX[last] - columnX[0]) / Math.max(1, last)) * ABOVE_ROOM_SHARE;
  } else if (labelSide(node.column, last, placement) === 'left') {
    room =
      node.column === 0
        ? node.x - LABEL_GAP - node.overhang.left - CANVAS_EDGE
        : (between(node.column - 1) - node.overhang.left) / 2;
  } else if (node.column === last) {
    room = canvasWidth - (node.x + nodeWidth + LABEL_GAP + node.overhang.right) - CANVAS_EDGE;
  } else {
    const gap = between(node.column) - node.overhang.right;
    room = placement === 'inside' && node.column + 1 === last ? gap / 2 : gap;
  }
  return Math.max(room, MIN_ROOM * settings.fontSize);
}

/** Lays out the diagram and everything that does not change while nodes are dragged. */
export function prepareScene(diagram: ParsedDiagram, settings: LayoutSettings): PreparedScene {
  const {flows} = diagram;
  const {fontSize} = settings;
  const graph = buildLayers(flows);
  const total = diagramTotal(flows);
  const colors = assignNodeColors(
    graph.names,
    diagram.nodeColors,
    settings.colorScheme,
    settings.flowColorBasedOnFirstWord,
  );

  const values = graph.names.map((_, id) =>
    formatValue(Math.max(graph.inflow[id], graph.outflow[id]), settings, total, 'en-US'),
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
  const margin = Math.max(16, Math.round(fontSize * 1.2));
  const lineHeight = lineHeightOf(fontSize);
  const vertical = Math.max(margin, lineHeight / 2 + 6);
  const layout = layoutSankey(
    flows,
    {
      width: Math.max(1, settings.canvasWidth),
      height: Math.max(1, settings.canvasHeight),
      padding: {
        top: settings.nodeTextPlacement === 'above' ? vertical + lineHeight : vertical,
        bottom: vertical + (settings.disableWatermark ? 0 : 18),
        left: outside ? CANVAS_EDGE + reserved(0) + LABEL_GAP : margin,
        right: outside ? CANVAS_EDGE + reserved(graph.columns.length - 1) + LABEL_GAP : margin,
      },
      nodeWidth: settings.nodeWidth,
      nodeGap: Math.round(lineHeight * 1.5),
      sortByLine: settings.sortNodesByLineNumber,
    },
    graph,
  );

  const columnX: number[] = [];
  for (const node of layout.nodes) columnX[node.column] = node.x;
  const labels = layout.nodes.map((node, id) => {
    const room = labelRoom(node, columnX, layout.nodeWidth, settings);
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

  const spots = placeLabels(
    placed.nodes.map((node, i) => ({
      ...node,
      width: labels[i].width,
      lines: labels[i].lines.length,
    })),
    {
      placement: settings.nodeTextPlacement,
      canvas: {width},
      bounds: {top: 2, bottom: height - (settings.disableWatermark ? 4 : 22)},
      lastColumn: Math.max(0, ...placed.nodes.map((node) => node.column)),
      nodeWidth: layout.nodeWidth,
      lineHeight,
      gap: LABEL_GAP,
    },
  );

  const nodeIndex = new Map(placed.nodes.map((node, i) => [node.name, i]));
  const gradients = new Map<string, Gradient>();

  const links = placed.links.map((link): SceneLink => {
    const source = nodeIndex.get(link.source.name) ?? 0;
    const target = nodeIndex.get(link.target.name) ?? 0;
    const paint = linkPaint(link.color, colors[source], colors[target], settings.flowColorMode);
    let fill: string;
    if ('color' in paint) {
      fill = paint.color;
    } else {
      const [from, to] = link.loop ? [paint.to, paint.from] : [paint.from, paint.to];
      const id = `g${from}${to}`.replace(/\W/g, '');
      gradients.set(id, {id, from, to});
      fill = `url(#${id})`;
    }
    return {
      index: link.index,
      source,
      target,
      value: link.value,
      width: link.drawnWidth,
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
    watermark: !settings.disableWatermark,
    total,
    nodes: placed.nodes.map((node, i) => ({
      name: node.name,
      x: node.x,
      y: node.y,
      width: layout.nodeWidth,
      height: node.height,
      fill: settings.nodeUseColors ? colors[i] : theme.ink,
      value: node.value,
      inflow: node.inflow,
      outflow: node.outflow,
      label: {
        ...labels[i],
        x: spots[i].x,
        y: spots[i].y - ((labels[i].lines.length - 1) * lineHeight) / 2 + fontSize * 0.35,
        anchor: spots[i].anchor,
      },
    })),
    links,
    gradients: [...gradients.values()],
  };
}
