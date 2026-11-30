const LOOP_RADIUS = 28;

/** Horizontal reach of the hairpin turns of a ribbon running against the flow; wide ribbons need wide turns. */
export const loopReach = (width: number) => LOOP_RADIUS + width;
const CURVATURE = 0.4;

/** A point of a link's centre line; `dir` is the horizontal direction the line travels through it. */
export interface Knot {
  x: number;
  y: number;
  dir: 1 | -1;
}

const round = (value: number) => Math.round(value * 10) / 10;

/**
 * Filled outline of a ribbon that follows a smooth curve through the knots (horizontal tangent at each)
 * and keeps a constant thickness measured perpendicular to the curve. A ribbon running left to right
 * is cut off at its first and last knot, so steep wide ribbons do not poke into the nodes.
 */
export function ribbonPath(knots: readonly Knot[], width: number): string {
  const half = width / 2;
  const first = knots[0];
  const last = knots[knots.length - 1];
  const leftToRight = last.x > first.x && knots.every((knot) => knot.dir === 1);
  const minX = leftToRight ? first.x : -Infinity;
  const maxX = leftToRight ? last.x : Infinity;
  const point = (x: number, y: number) => `${round(Math.min(maxX, Math.max(minX, x)))},${round(y)}`;
  const upper: string[] = [];
  const lower: string[] = [];

  for (let k = 0; k + 1 < knots.length; k++) {
    const from = knots[k];
    const to = knots[k + 1];
    const forward = from.dir === 1 && to.dir === 1 && to.x > from.x;
    const handle = forward ? (to.x - from.x) * CURVATURE : loopReach(width);
    const c1x = from.x + from.dir * handle;
    const c2x = to.x - to.dir * handle;
    const steps = forward ? Math.min(20, Math.ceil(Math.abs(to.y - from.y) / 8) || 1) : 14;

    for (let i = k === 0 ? 0 : 1; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      const x = u * u * u * from.x + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * to.x;
      const y = (u * u * u + 3 * u * u * t) * from.y + (3 * u * t * t + t * t * t) * to.y;
      const dx = 3 * u * u * (c1x - from.x) + 6 * u * t * (c2x - c1x) + 3 * t * t * (to.x - c2x);
      const dy = 6 * u * t * (to.y - from.y);
      const length = Math.hypot(dx, dy) || 1;
      const nx = (dy / length) * half;
      const ny = (-dx / length) * half;
      upper.push(point(x + nx, y + ny));
      lower.push(point(x - nx, y - ny));
    }
  }
  return `M${upper[0]}L${upper.slice(1).join(' ')} ${lower.toReversed().join(' ')}Z`;
}
