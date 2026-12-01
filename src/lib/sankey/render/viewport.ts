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
const FIT_MARGIN = 16;
/** However far the canvas is panned, at least this share of the stage (or all of a smaller canvas) stays covered by it. */
const KEPT_IN_VIEW = 0.25;

const clampScale = (scale: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

/** Centers the whole canvas on the stage, shrinking it if needed but never enlarging it past 100%. */
export function fitView(stage: Size, canvas: Size): View {
  const room = {
    width: Math.max(1, stage.width - 2 * FIT_MARGIN),
    height: Math.max(1, stage.height - 2 * FIT_MARGIN),
  };
  const scale = clampScale(Math.min(1, room.width / canvas.width, room.height / canvas.height));
  return {
    scale,
    x: (stage.width - canvas.width * scale) / 2,
    y: (stage.height - canvas.height * scale) / 2,
  };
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

function clampOffset(offset: number, canvas: number, stage: number): number {
  const kept = Math.min(canvas, stage * KEPT_IN_VIEW);
  return Math.min(stage - kept, Math.max(kept - canvas, offset));
}

/** Moves the view the least needed to keep a meaningful part of the canvas on the stage. */
export function clampView(view: View, stage: Size, canvas: Size): View {
  return {
    ...view,
    x: clampOffset(view.x, canvas.width * view.scale, stage.width),
    y: clampOffset(view.y, canvas.height * view.scale, stage.height),
  };
}
