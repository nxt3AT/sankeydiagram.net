export interface Size {
  width: number;
  height: number;
}

/** Where the canvas sits on the stage: its top-left corner in stage pixels and its zoom factor. */
export interface View {
  x: number;
  y: number;
  scale: number;
}

export const MIN_SCALE = 0.1;
export const MAX_SCALE = 6;
/** Space kept between the canvas and the stage edge, also when panned to the end. */
const MARGIN = 16;

const clampScale = (scale: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

/** Centers the whole canvas on the stage, shrinking it if needed but never enlarging it past 100%. */
export function fitView(stage: Size, canvas: Size): View {
  const room = {
    width: Math.max(1, stage.width - 2 * MARGIN),
    height: Math.max(1, stage.height - 2 * MARGIN),
  };
  const scale = clampScale(Math.min(1, room.width / canvas.width, room.height / canvas.height));
  return {
    scale,
    x: (stage.width - canvas.width * scale) / 2,
    y: (stage.height - canvas.height * scale) / 2,
  };
}

/**
 * The default view on small screens: the canvas height fills the stage (never above 100%, never below
 * `minScale`, so text stays legible) and the first column sits at the left edge, the rest is swiped into view.
 * A canvas that is still too tall starts at its top.
 */
export function fitHeightView(stage: Size, canvas: Size, minScale: number): View {
  const room = Math.max(1, stage.height - 2 * MARGIN);
  const scale = clampScale(Math.max(minScale, Math.min(1, room / canvas.height)));
  return {scale, x: MARGIN, y: Math.max(MARGIN, (stage.height - canvas.height * scale) / 2)};
}

/** Keeps a mouse wheel notch (a delta of 100 or more) to about 1.25x while small trackpad pinch deltas stay proportional. */
const MAX_WHEEL_DELTA = 22;
const WHEEL_ZOOM_SPEED = 0.01;

/** The zoom factor of a ctrl+wheel event with the given vertical delta in pixels; scrolling up zooms in. */
export function wheelZoomFactor(deltaY: number): number {
  const delta = Math.max(-MAX_WHEEL_DELTA, Math.min(MAX_WHEEL_DELTA, deltaY));
  return Math.exp(-delta * WHEEL_ZOOM_SPEED);
}

/** Zooms by `factor` while the canvas point under `anchor` (stage pixels) stays where it is. */
export function zoomAt(view: View, anchor: {x: number; y: number}, factor: number): View {
  const scale = clampScale(view.scale * factor);
  const ratio = scale / view.scale;
  return {
    scale,
    x: anchor.x - (anchor.x - view.x) * ratio,
    y: anchor.y - (anchor.y - view.y) * ratio,
  };
}

const overflows = (canvas: number, stage: number) => canvas + 2 * MARGIN > stage;

/** A canvas that fits with its margins is centred; a larger one can be panned until its edge is one margin from the stage edge. */
function clampOffset(offset: number, canvas: number, stage: number): number {
  if (!overflows(canvas, stage)) return (stage - canvas) / 2;
  return Math.min(MARGIN, Math.max(stage - MARGIN - canvas, offset));
}

/** Restricts the view like a scroll container: per axis, fixed and centred while the canvas fits, otherwise pannable up to its edges. */
export function clampView(view: View, stage: Size, canvas: Size): View {
  return {
    ...view,
    x: clampOffset(view.x, canvas.width * view.scale, stage.width),
    y: clampOffset(view.y, canvas.height * view.scale, stage.height),
  };
}

/** Whether the canvas is larger than the stage on each axis, i.e. whether the view can be panned along it. */
export function overflowOf(view: View, stage: Size, canvas: Size): {x: boolean; y: boolean} {
  return {
    x: overflows(canvas.width * view.scale, stage.width),
    y: overflows(canvas.height * view.scale, stage.height),
  };
}

/** Position and length (stage pixels) of a scroll indicator along one axis, or null while the canvas does not overflow. */
export function scrollThumb(
  offset: number,
  canvas: number,
  stage: number,
): {start: number; length: number} | null {
  if (!overflows(canvas, stage)) return null;
  const content = canvas + 2 * MARGIN;
  const length = (stage * stage) / content;
  const progress = (MARGIN - offset) / (content - stage);
  return {start: Math.min(1, Math.max(0, progress)) * (stage - length), length};
}
