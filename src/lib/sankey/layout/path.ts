import type {Point} from '@/lib/sankey/layout/types';

/** Share of a segment's width the curve stays horizontal for at each end; steep segments get less. */
const FLAT_HANDLE = 0.5;
const STEEP_HANDLE = 0.3;

const round = (value: number) => Math.round(value * 10) / 10;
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
  const steepness = Math.min(1, Math.abs(to.y - from.y) / dx / 2);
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
  const centre = withSlopes(points);
  const half = width / 2;
  const shifted = (dy: number): Knot[] => centre.map(({x, y, slope}) => ({x, y: y + dy, slope}));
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

/** Quarter turn from `from` around `corner` to `to`. */
const turn = (from: Point, corner: Point, to: Point) => {
  const k = 0.55;
  const control = (a: Point) => pair(a.x + (corner.x - a.x) * k, a.y + (corner.y - a.y) * k);
  return `C${control(from)} ${control(to)} ${pair(to.x, to.y)}`;
};

/**
 * Centre line of a ribbon running against the flow: it leaves its source to the right, runs in a lane
 * below the diagram and returns to the target from the left, with rounded corners of radius `reach`
 * (the sideways distance of its vertical runs from the nodes). Meant to be stroked with the link width.
 */
export function loopPath(start: Point, end: Point, lane: number, reach: number): string {
  const out = Math.max(0, Math.min(reach, (lane - start.y) / 2));
  const back = Math.max(0, Math.min(reach, (lane - end.y) / 2));
  const right = start.x + out;
  const left = end.x - back;
  return (
    `M${pair(start.x, start.y)}` +
    turn(start, {x: right, y: start.y}, {x: right, y: start.y + out}) +
    `L${pair(right, lane - out)}` +
    turn({x: right, y: lane - out}, {x: right, y: lane}, {x: start.x, y: lane}) +
    `L${pair(end.x, lane)}` +
    turn({x: end.x, y: lane}, {x: left, y: lane}, {x: left, y: lane - back}) +
    `L${pair(left, end.y + back)}` +
    turn({x: left, y: end.y + back}, {x: left, y: end.y}, end)
  );
}
