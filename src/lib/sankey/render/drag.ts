import type {Size} from '@/lib/sankey/render/viewport';

/** Within this many canvas pixels a dragged node snaps back to the x of its column. */
export const SNAP_DISTANCE = 14;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const clamp = (value: number, max: number) => Math.min(Math.max(0, max), Math.max(0, value));

/**
 * Where a node dragged by `delta` from `start` ends up: kept on the canvas, and snapped to
 * `columnX` when close to it so tidy layouts stay tidy.
 */
export function draggedPosition(
  start: Box,
  delta: {x: number; y: number},
  canvas: Size,
  columnX: number,
): {x: number; y: number} {
  let x = clamp(start.x + delta.x, canvas.width - start.width);
  const y = clamp(start.y + delta.y, canvas.height - start.height);
  if (Math.abs(x - columnX) <= SNAP_DISTANCE) x = columnX;
  return {x, y};
}
