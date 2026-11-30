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

const clampScale = (scale: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));

/** Centres the whole canvas on the stage, shrinking it if needed but never enlarging it past 100%. */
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
