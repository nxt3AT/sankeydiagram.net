import type {Point} from '@/lib/sankey/layout/types';

/** Share of a segment's width the curve stays horizontal for at each end; steep segments get less. */
const FLAT_HANDLE = 0.5;
const STEEP_HANDLE = 0.3;

const round = (value: number) => Math.round(value * 100) / 100;
const pair = (x: number, y: number) => `${round(x)},${round(y)}`;

interface Knot extends Point {
  /** Slope dy/dx of the curve. */
  slope: number;
}

/** Slopes for a smooth curve: flat at both ends, and flat at turning points to avoid overshoot. */
function withSlopes(points: readonly Point[]): Knot[] {
  return points.map((point, k) => {
    const before = points[k - 1];
    const after = points[k + 1];
    if (!before || !after) return {...point, slope: 0};
    const down = (after.y - point.y) / (after.x - point.x);
    const up = (point.y - before.y) / (point.x - before.x);
    const slope = down * up > 0 ? (down + up) / 2 : 0;
    const limit = 2 * Math.min(Math.abs(down), Math.abs(up));
    return {...point, slope: Math.sign(slope) * Math.min(Math.abs(slope), limit)};
  });
}

/** Control points and end of the cubic from one knot to the next, keeping both slopes. */
function segment(from: Knot, to: Knot): [string, string, string] {
  const dx = to.x - from.x;
  // Columns squeezed onto one x leave no run at all; any steepness gives a zero handle then.
  const steepness = dx > 0 ? Math.min(1, Math.abs(to.y - from.y) / dx / 2) : 1;
  const handle = dx * (FLAT_HANDLE + (STEEP_HANDLE - FLAT_HANDLE) * steepness);
  return [
    pair(from.x + handle, from.y + from.slope * handle),
    pair(to.x - handle, to.y - to.slope * handle),
    pair(to.x, to.y),
  ];
}

/**
 * Filled outline of a ribbon flowing through the points, flat at its first and last point. The top and
 * bottom edges are the same curve shifted by the width, so ribbons stacked on a node tile exactly.
 */
export function ribbonPath(points: readonly Point[], width: number): string {
  const center = withSlopes(points);
  const half = width / 2;
  const shifted = (dy: number): Knot[] => center.map(({x, y, slope}) => ({x, y: y + dy, slope}));
  const top = shifted(-half);
  const bottom = shifted(half);

  let path = `M${pair(top[0].x, top[0].y)}`;
  for (let k = 1; k < top.length; k++) path += `C${segment(top[k - 1], top[k]).join(' ')}`;
  const last = bottom[bottom.length - 1];
  path += `L${pair(last.x, last.y)}`;
  for (let k = bottom.length - 1; k > 0; k--) {
    const [first, second] = segment(bottom[k - 1], bottom[k]);
    path += `C${second} ${first} ${pair(bottom[k - 1].x, bottom[k - 1].y)}`;
  }
  return `${path}Z`;
}

/** Inner radius of the turns of a loop that hugs its nodes, which keeps it visibly apart from them. */
export const LOOP_TURN = 12;

/** Quarter turn from `from` around `corner` to `to`. */
const turn = (from: Point, corner: Point, to: Point) => {
  const k = 0.55;
  const control = (a: Point) => pair(a.x + (corner.x - a.x) * k, a.y + (corner.y - a.y) * k);
  return `C${control(from)} ${control(to)} ${pair(to.x, to.y)}`;
};

/**
 * Center line of a ribbon running against the flow: it leaves its source to the right, runs in a lane
 * below the diagram and returns to the target from the left. Its vertical runs are `reach` away from the
 * nodes and its corners have radius `radius`. Meant to be stroked with the link width.
 */
export function loopPath(
  start: Point,
  end: Point,
  lane: number,
  reach: number,
  radius: number,
): string {
  const out = Math.max(0, Math.min(radius, (lane - start.y) / 2));
  const back = Math.max(0, Math.min(radius, (lane - end.y) / 2));
  const right = start.x + reach;
  const left = end.x - reach;
  return (
    `M${pair(start.x, start.y)}` +
    `L${pair(right - out, start.y)}` +
    turn({x: right - out, y: start.y}, {x: right, y: start.y}, {x: right, y: start.y + out}) +
    `L${pair(right, lane - out)}` +
    turn({x: right, y: lane - out}, {x: right, y: lane}, {x: right - out, y: lane}) +
    `L${pair(left + back, lane)}` +
    turn({x: left + back, y: lane}, {x: left, y: lane}, {x: left, y: lane - back}) +
    `L${pair(left, end.y + back)}` +
    turn({x: left, y: end.y + back}, {x: left, y: end.y}, {x: left + back, y: end.y}) +
    `L${pair(end.x, end.y)}`
  );
}
