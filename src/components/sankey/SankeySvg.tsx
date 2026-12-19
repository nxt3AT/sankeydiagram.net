import {memo, useId} from 'react';
import type {ComponentProps} from 'react';
import {FONT_FAMILY} from '@/lib/sankey/render/theme';
import type {Focus} from '@/lib/sankey/render/focus';
import type {LabelAnchor} from '@/lib/sankey/render/labels';
import type {Scene} from '@/lib/sankey/render/scene';

const DIMMED = 0.18;
const LABEL_PADDING = 7;
/** Thickness of the outline that keeps labels legible over flows, in font sizes. */
const HALO = 0.16;

interface SankeySvgProps extends Omit<ComponentProps<'svg'>, 'children'> {
  scene: Scene;
  /** Emphasizes these parts and dims the rest. */
  focus?: Focus | null;
  /** Gives nodes tap targets whose size follows `--node-hit` (a stroke width), so they stay usable when zoomed out. */
  interactive?: boolean;
  /** Accessible description of the diagram. */
  label?: string;
  /** Self-contained font faces for standalone images. */
  fontCss?: string;
}

/**
 * Draws a scene. Pure and free of DOM access, so it renders the same on the server and in the browser.
 * `data-*` attributes and inline styles only exist for interaction and are dropped from exports.
 */
export function SankeySvg({
  scene,
  focus,
  interactive = false,
  label = 'Sankey diagram',
  fontCss,
  ...props
}: SankeySvgProps) {
  const {width, height} = scene;
  const idPrefix = useId().replace(/\W/g, '');
  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role='img'
      aria-label={label}
      fontFamily={FONT_FAMILY}
      {...props}
    >
      {fontCss && <style>{fontCss}</style>}
      <defs>
        {scene.gradients.map(({stops}, i) => (
          <linearGradient key={i} id={`${idPrefix}g${i}`}>
            {stops.map((color, stop) => (
              <stop key={stop} offset={stop / (stops.length - 1)} stopColor={color} />
            ))}
          </linearGradient>
        ))}
      </defs>
      {scene.background && <rect width={width} height={height} fill={scene.background} />}
      <g>
        {scene.links.map((link, i) => (
          <Ribbon
            key={i}
            index={i}
            path={link.path}
            paint={
              typeof link.paint === 'string'
                ? link.paint
                : `url(#${idPrefix}g${link.paint.gradient})`
            }
            width={link.width}
            loop={link.loop}
            opacity={scene.flowOpacity}
            state={stateOf(focus?.links, i)}
          />
        ))}
      </g>
      <g>
        {scene.nodes.map((node, i) => (
          <Bar
            key={i}
            index={i}
            x={node.x}
            y={node.y}
            width={node.width}
            height={node.height}
            fill={node.fill}
            interactive={interactive}
            state={stateOf(focus?.nodes, i)}
          />
        ))}
      </g>
      <g>
        {scene.nodes.map((node, i) => (
          <Label
            key={i}
            index={i}
            {...node.label}
            fontSize={scene.fontSize}
            lineHeight={scene.lineHeight}
            valueGap={scene.valueGap}
            ink={scene.ink}
            muted={scene.muted}
            halo={scene.halo}
            backgroundOpacity={scene.labelBackgroundOpacity}
            state={stateOf(focus?.nodes, i)}
          />
        ))}
      </g>
      {scene.watermark && (
        <text
          x={width / 2}
          y={scene.watermark.y}
          textAnchor='middle'
          fontSize={13}
          fill={scene.muted}
          opacity={0.75}
        >
          SankeyDiagram.net
        </text>
      )}
    </svg>
  );
}

type State = 'normal' | 'dimmed' | 'lit';

function stateOf(lit: ReadonlySet<number> | undefined, index: number): State {
  if (!lit) return 'normal';
  return lit.has(index) ? 'lit' : 'dimmed';
}

const dimmedStyle = {opacity: DIMMED};
const dimmedFillStyle = {fillOpacity: DIMMED};
const hitStyle = {strokeWidth: 'var(--node-hit, 0)'};

const Ribbon = memo(function Ribbon({
  index,
  path,
  paint,
  width,
  loop,
  opacity,
  state,
}: {
  index: number;
  path: string;
  paint: string;
  width: number;
  loop: boolean;
  opacity: number;
  state: State;
}) {
  // Dimming via fill/stroke-opacity avoids CSS opacity compositing layers that expose subpixel seams between adjacent paths.
  const effective =
    state === 'dimmed'
      ? opacity * DIMMED
      : state === 'lit'
        ? Math.min(1, opacity + 0.25)
        : undefined;
  const style =
    effective === undefined
      ? undefined
      : loop
        ? {strokeOpacity: effective}
        : {fillOpacity: effective};
  return loop ? (
    <path
      d={path}
      data-link={index}
      fill='none'
      stroke={paint}
      strokeWidth={width}
      strokeOpacity={opacity}
      style={style}
    />
  ) : (
    <path d={path} data-link={index} fill={paint} fillOpacity={opacity} style={style} />
  );
});

const Bar = memo(function Bar({
  index,
  x,
  y,
  width,
  height,
  fill,
  interactive,
  state,
}: {
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  interactive: boolean;
  state: State;
}) {
  const barHeight = Math.max(height, 1);
  return (
    <>
      <rect
        x={x}
        y={y}
        width={width}
        height={barHeight}
        rx={Math.min(3, width / 2, height / 2)}
        fill={fill}
        data-node={index}
        style={state === 'dimmed' ? dimmedFillStyle : undefined}
      />
      {interactive && (
        <rect
          x={x}
          y={y}
          width={width}
          height={barHeight}
          fill='transparent'
          stroke='transparent'
          data-node={index}
          data-hit=''
          style={hitStyle}
        />
      )}
    </>
  );
});

interface LabelProps {
  index: number;
  lines: string[];
  value: string;
  /** Estimated width of the widest line. */
  width: number;
  x: number;
  y: number;
  anchor: LabelAnchor;
  fontSize: number;
  lineHeight: number;
  valueGap: number;
  ink: string;
  muted: string;
  halo: string;
  backgroundOpacity: number;
  state: State;
}

const Label = memo(function Label({
  index,
  lines,
  value,
  width,
  x,
  y,
  anchor,
  fontSize,
  lineHeight,
  valueGap,
  ink,
  muted,
  halo,
  backgroundOpacity,
  state,
}: LabelProps) {
  const left = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2;
  const boxHeight = lines.length * lineHeight;
  const boxTop = y - fontSize * 0.35 - lineHeight / 2;
  return (
    <g data-node={index} style={state === 'dimmed' ? dimmedStyle : undefined}>
      {backgroundOpacity > 0 && (
        <rect
          x={left - LABEL_PADDING}
          y={boxTop}
          width={width + 2 * LABEL_PADDING}
          height={boxHeight}
          rx={lineHeight / 3}
          fill={halo}
          fillOpacity={backgroundOpacity}
        />
      )}
      <text
        x={x}
        y={y}
        textAnchor={anchor}
        fontSize={fontSize}
        stroke={halo}
        strokeWidth={fontSize * HALO}
        strokeOpacity={0.7}
        strokeLinejoin='round'
        paintOrder='stroke'
      >
        {lines.map((line, i) => (
          <tspan key={i} x={x} dy={i === 0 ? 0 : lineHeight} fontWeight={600} fill={ink}>
            {line}
          </tspan>
        ))}
        {value && (
          <tspan dx={valueGap} fontWeight={400} fill={muted}>
            {value}
          </tspan>
        )}
      </text>
    </g>
  );
});
