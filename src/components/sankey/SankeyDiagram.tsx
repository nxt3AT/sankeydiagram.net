import {useEffect, useMemo, useRef} from 'react';
import {drag, type D3DragEvent} from 'd3-drag';
import {select} from 'd3-selection';
import {RotateCcw} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useSankey} from '@/lib/sankey-context';
import {getColorForKey} from '@/lib/colors';
import {computeSankeyLayout, generateLinkPath} from '@/lib/d3-sankey';
import type {SankeyNode, SankeySettings} from '@/lib/sankey-types';

// ---------------------------------------------------------------------------
// Value formatting
// ---------------------------------------------------------------------------

function formatValue(value: number, settings: SankeySettings): string {
  if (settings.hideNumbers) return '';

  let formatted = value.toFixed(settings.precision);

  // Hide trailing zeros: "100.0" -> "100"
  if (settings.hideZeros && formatted.includes('.')) {
    formatted = formatted.replace(/\.?0+$/, '');
  }

  // Add thousands separators
  if (settings.separators) {
    const parts = formatted.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    formatted = parts.join(',');
  }

  return `${settings.prefix}${formatted}${settings.suffix}`;
}

// ---------------------------------------------------------------------------
// Node label positioning
// ---------------------------------------------------------------------------

function getNodeLabelAnchor(
  node: SankeyNode,
  maxDepth: number,
  placement: SankeySettings['nodeTextPlacement'],
  nodeWidth: number,
): {x: number; textAnchor: 'start' | 'end' | 'middle'; dy: number} {
  const isLeftEdge = node.depth === 0;
  const isRightEdge = node.depth === maxDepth;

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

// ---------------------------------------------------------------------------
// SankeyDiagram component
// ---------------------------------------------------------------------------

export function SankeyDiagram() {
  const {
    flows,
    settings,
    nodePositions,
    setNodePosition,
    resetNodePositions,
    hasManualPositions,
    svgRef,
  } = useSankey();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const dragInitialized = useRef(false);

  // Compute the layout
  const graph = useMemo(
    () => computeSankeyLayout(flows, settings, nodePositions),
    [flows, settings, nodePositions],
  );

  const maxDepth = useMemo(
    () => (graph.nodes.length > 0 ? Math.max(...graph.nodes.map((n) => n.depth)) : 0),
    [graph.nodes],
  );

  // Map each node to the color key of its first incoming flow's source.
  // Nodes with no incoming flows (source nodes) fall back to their own name.
  const nodeColorKeys = useMemo(() => {
    const map = new Map<string, string>();
    const sortedLinks = [...graph.links].sort((a, b) => a.index - b.index);
    for (const link of sortedLinks) {
      if (!map.has(link.target.name)) {
        map.set(link.target.name, link.source.name);
      }
    }
    return map;
  }, [graph.links]);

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
    dragInitialized.current = true;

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
              getColorForKey(
                link.source.name,
                settings.colorScheme,
                settings.flowColorBasedOnFirstWord,
              );

            return (
              <path
                key={`link-${link.index}`}
                d={generateLinkPath(link, settings.nodeWidth)}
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
            const colorKey = nodeColorKeys.get(node.name) ?? node.name;
            const color = settings.nodeUseColors
              ? getColorForKey(colorKey, settings.colorScheme, settings.flowColorBasedOnFirstWord)
              : '#000000';

            const label = getNodeLabelAnchor(
              node,
              maxDepth,
              settings.nodeTextPlacement,
              settings.nodeWidth,
            );

            const formattedValue = formatValue(node.value, settings);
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
