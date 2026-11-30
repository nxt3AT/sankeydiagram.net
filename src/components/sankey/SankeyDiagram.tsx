import {useEffect, useMemo, useRef} from 'react';
import {drag, type D3DragEvent} from 'd3-drag';
import {select} from 'd3-selection';
import {RotateCcw} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useSankey} from '@/lib/sankey-context';
import {colorKey, paletteColor} from '@/lib/sankey/palettes';
import {diagramTotal, formatValue} from '@/lib/sankey/format';
import {layoutSankey, placeLayout} from '@/lib/sankey/layout';
import type {LayoutNode, LayoutOptions} from '@/lib/sankey/layout';
import type {Flow} from '@/lib/sankey/parser';
import type {SankeySettings} from '@/lib/sankey/settings';

// ---------------------------------------------------------------------------
// Node label positioning
// ---------------------------------------------------------------------------

function getNodeLabelAnchor(
  node: LayoutNode,
  maxDepth: number,
  placement: SankeySettings['nodeTextPlacement'],
  nodeWidth: number,
): {x: number; textAnchor: 'start' | 'end' | 'middle'; dy: number} {
  const isLeftEdge = node.column === 0;
  const isRightEdge = node.column === maxDepth;

  const labelPadding = 8;

  if (placement === 'above') {
    // Same side logic as "inside" but positioned above the node
    if (isLeftEdge) {
      return {x: node.x + nodeWidth + labelPadding, textAnchor: 'start', dy: -6};
    }
    if (isRightEdge) {
      return {x: node.x - labelPadding, textAnchor: 'end', dy: -6};
    }
    return {x: node.x - labelPadding, textAnchor: 'end', dy: -6};
  }

  if (placement === 'outside') {
    if (isLeftEdge) {
      return {x: node.x - labelPadding, textAnchor: 'end', dy: 0};
    }
    if (isRightEdge) {
      return {x: node.x + nodeWidth + labelPadding, textAnchor: 'start', dy: 0};
    }
    // Center on the node
    return {x: node.x + nodeWidth / 2, textAnchor: 'middle', dy: 0};
  }

  // "inside" (default)
  if (isLeftEdge) {
    return {x: node.x + nodeWidth + labelPadding, textAnchor: 'start', dy: 0};
  }
  if (isRightEdge) {
    return {x: node.x - labelPadding, textAnchor: 'end', dy: 0};
  }
  return {x: node.x - labelPadding, textAnchor: 'end', dy: 0};
}

// ---------------------------------------------------------------------------
// Text measurement (cached canvas for accurate width calculation)
// ---------------------------------------------------------------------------

let _measureCanvas: HTMLCanvasElement | null = null;
function measureTextWidth(text: string, fontSize: number): number {
  if (!_measureCanvas) {
    _measureCanvas = document.createElement('canvas');
  }
  const ctx = _measureCanvas.getContext('2d');
  if (!ctx) return text.length * fontSize * 0.6;
  ctx.font = `800 ${fontSize}px sans-serif`;
  return ctx.measureText(text).width;
}

function layoutOptions(flows: Flow[], settings: SankeySettings): LayoutOptions {
  let horizontal = 40;
  if (settings.nodeTextPlacement === 'outside') {
    const longestName = Math.max(
      0,
      ...flows.map((flow) => Math.max(flow.source.length, flow.target.length)),
    );
    horizontal = Math.max(horizontal, longestName * settings.fontSize * 0.65 + 16);
  }
  return {
    width: settings.canvasWidth,
    height: settings.canvasHeight,
    padding: {top: 30, bottom: 30, left: horizontal, right: horizontal},
    nodeWidth: settings.nodeWidth,
    nodeGap: 40,
    sortByLine: settings.sortNodesByLineNumber,
  };
}

export function SankeyDiagram() {
  const {diagram, settings, nodePositions, setNodePosition, resetNodePositions, svgRef} =
    useSankey();
  const {flows} = diagram;
  const hasManualPositions = Object.keys(nodePositions).length > 0;

  const containerRef = useRef<HTMLDivElement | null>(null);

  const layout = useMemo(
    () => layoutSankey(flows, layoutOptions(flows, settings)),
    [flows, settings],
  );
  const graph = useMemo(() => placeLayout(layout, nodePositions), [layout, nodePositions]);
  const total = useMemo(() => diagramTotal(flows), [flows]);

  const maxDepth = useMemo(
    () => graph.nodes.reduce((max, node) => Math.max(max, node.column), 0),
    [graph.nodes],
  );

  // Targets are colored like the source of their first incoming flow.
  const nodeColorKeys = useMemo(() => {
    const map = new Map<string, string>();
    for (const flow of flows) {
      if (!map.has(flow.target)) map.set(flow.target, flow.source);
    }
    return map;
  }, [flows]);

  // Set up D3 drag behavior on node rects (imperatively, for 60fps dragging)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const nodeElements = select(svg).selectAll<SVGRectElement, unknown>('[data-node-name]');

    // Track the pointer position at drag start so we can compute
    // absolute deltas. Using incremental event.dx/dy is unreliable
    // because D3 computes them relative to the drag container, and
    // the default container (parentNode = <g>) gets its transform
    // mutated during drag, shifting the coordinate system each frame.
    let dragStartX = 0;
    let dragStartY = 0;

    const dragBehavior = drag<SVGRectElement, unknown>()
      .container(svg)
      .on('start', function (event: D3DragEvent<SVGRectElement, unknown, unknown>) {
        select(this).attr('data-dragging', 'true');
        dragStartX = event.x;
        dragStartY = event.y;
      })
      .on('drag', function (event: D3DragEvent<SVGRectElement, unknown, unknown>) {
        const nodeGroup = this.parentElement as SVGGElement | null;
        if (!nodeGroup) return;

        const dx = event.x - dragStartX;
        const dy = event.y - dragStartY;
        nodeGroup.setAttribute('transform', `translate(${dx}, ${dy})`);
      })
      .on('end', function (event: D3DragEvent<SVGRectElement, unknown, unknown>) {
        select(this).attr('data-dragging', null);

        const nodeName = this.getAttribute('data-node-name');
        if (!nodeName) return;

        const nodeGroup = this.parentElement as SVGGElement | null;
        if (!nodeGroup) return;

        const dx = event.x - dragStartX;
        const dy = event.y - dragStartY;

        // Find the original node position from the graph
        const node = graph.nodes.find((n) => n.name === nodeName);
        if (!node) return;

        // Clear the transform before React re-renders to prevent
        // CSS transition snap-back (node would animate from old to new pos)
        nodeGroup.removeAttribute('transform');

        setNodePosition(nodeName, node.x + dx, node.y + dy);
      });

    nodeElements.call(dragBehavior);

    return () => {
      nodeElements.on('.drag', null);
    };
  }, [graph.nodes, setNodePosition, svgRef]);

  if (flows.length === 0) {
    return (
      <div className='text-muted-foreground flex h-full items-center justify-center text-sm'>
        Enter some data on the left to generate a Sankey diagram.
      </div>
    );
  }

  return (
    <div ref={containerRef} className='relative h-full w-full'>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${settings.canvasWidth} ${settings.canvasHeight}`}
        className='h-full w-full'
        style={{fontFamily: 'sans-serif'}}
      >
        {/* Links */}
        <g data-slot='links'>
          {graph.links.map((link) => {
            const color =
              link.color ??
              paletteColor(
                settings.colorScheme,
                colorKey(link.source.name, settings.flowColorBasedOnFirstWord),
              );

            return (
              <path
                key={link.index}
                d={link.path}
                fill={color}
                fillOpacity={settings.flowOpacity / 100}
                stroke='none'
                style={{
                  transition: 'd 0.3s ease, fill-opacity 0.3s ease',
                }}
              />
            );
          })}
        </g>

        {/* Nodes */}
        <g data-slot='nodes'>
          {graph.nodes.map((node) => {
            const color = settings.nodeUseColors
              ? (diagram.nodeColors.get(node.name) ??
                paletteColor(
                  settings.colorScheme,
                  colorKey(
                    nodeColorKeys.get(node.name) ?? node.name,
                    settings.flowColorBasedOnFirstWord,
                  ),
                ))
              : '#000000';

            const label = getNodeLabelAnchor(
              node,
              maxDepth,
              settings.nodeTextPlacement,
              settings.nodeWidth,
            );

            const formattedValue = formatValue(node.value, settings, total, 'en-US');
            const labelText = node.name + (formattedValue ? ` ${formattedValue}` : '');
            const textWidth = measureTextWidth(labelText, settings.fontSize);
            const bgPadding = 4;
            const bgWidth = textWidth + bgPadding * 2;
            const bgX =
              label.textAnchor === 'end'
                ? label.x - textWidth - bgPadding
                : label.textAnchor === 'middle'
                  ? label.x - textWidth / 2 - bgPadding
                  : label.x - bgPadding;
            const labelY =
              settings.nodeTextPlacement === 'above' ? node.y + label.dy : node.y + node.height / 2;

            return (
              <g key={node.name}>
                {/* Node rect */}
                <rect
                  data-node-name={node.name}
                  x={node.x}
                  y={node.y}
                  width={settings.nodeWidth}
                  height={Math.max(node.height, 1)}
                  fill={color}
                  cursor='grab'
                  style={{
                    transition: 'x 0.3s ease, y 0.3s ease, height 0.3s ease, fill 0.3s ease',
                  }}
                />

                {/* Label background */}
                {settings.nodeTextBackgroundOpacity > 0 && (
                  <rect
                    x={bgX}
                    y={labelY - settings.fontSize * 0.7}
                    width={bgWidth}
                    height={settings.fontSize * 1.4}
                    fill='white'
                    fillOpacity={settings.nodeTextBackgroundOpacity / 100}
                    rx={2}
                    style={{
                      transition: 'x 0.3s ease, y 0.3s ease, opacity 0.3s ease',
                    }}
                  />
                )}

                {/* Label text */}
                <text
                  x={label.x}
                  y={labelY}
                  textAnchor={label.textAnchor}
                  dominantBaseline={settings.nodeTextPlacement === 'above' ? 'auto' : 'central'}
                  fontSize={settings.fontSize}
                  fontWeight={800}
                  fill='currentColor'
                  style={{
                    transition: 'x 0.3s ease, y 0.3s ease',
                  }}
                >
                  {node.name}
                  {formattedValue && ` ${formattedValue}`}
                </text>
              </g>
            );
          })}
        </g>

        {/* Watermark */}
        {!settings.disableWatermark && (
          <text
            x={settings.canvasWidth / 2}
            y={settings.canvasHeight - 12}
            textAnchor='middle'
            fontSize={14}
            fill='currentColor'
            opacity={0.3}
          >
            SankeyDiagram.net
          </text>
        )}
      </svg>

      {/* Reset node positions button */}
      {hasManualPositions && (
        <Button
          variant='outline'
          size='xs'
          onClick={resetNodePositions}
          className='absolute bottom-2 left-2 opacity-70 hover:opacity-100'
        >
          <RotateCcw data-icon='inline-start' />
          Reset Node Positions
        </Button>
      )}
    </div>
  );
}
