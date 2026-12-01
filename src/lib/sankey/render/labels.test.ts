import {describe, expect, it} from 'vitest';
import {labelRoom, labelSide, placeLabels} from '@/lib/sankey/render/labels';
import type {LabelLayout, LabelTarget, Placement, RoomLayout} from '@/lib/sankey/render/labels';

const layout: LabelLayout = {
  placement: 'outside',
  canvasWidth: 1000,
  margin: 16,
  bounds: {top: 0, bottom: 400},
  nodeWidth: 10,
  lineHeight: 26,
  gap: 8,
};

const free = {left: 0, right: 0};

const node = (column: number, y: number, height = 20, lines = 1): LabelTarget => ({
  column,
  x: 100 + column * 350,
  y,
  height,
  width: 80,
  lines,
  overhang: free,
});

const sides = (placement: Placement, overhang = free) =>
  [
    {first: true, last: false},
    {first: false, last: false},
    {first: false, last: true},
  ].map((edge) => labelSide(placement, edge, overhang));

describe('labelSide', () => {
  it('gives every column its own gap: right of the node, except where there is no gap', () => {
    expect(sides('outside')).toEqual(['left', 'right', 'right']);
    expect(sides('inside')).toEqual(['right', 'right', 'left']);
  });

  it('switches sides when loops block one side and the other is free', () => {
    expect(sides('outside', {left: 30, right: 0})).toEqual(['right', 'right', 'right']);
    expect(sides('outside', {left: 0, right: 30})).toEqual(['left', 'left', 'left']);
    expect(sides('outside', {left: 30, right: 30})).toEqual(['left', 'right', 'right']);
  });
});

describe('labelRoom', () => {
  const room: RoomLayout = {
    placement: 'outside',
    canvasWidth: 1000,
    margin: 20,
    nodeWidth: 10,
    gap: 10,
    minRoom: 50,
    columnX: [100, 450, 800],
  };
  const at = (column: number, overhang = free) =>
    labelRoom({column, x: room.columnX[column], overhang}, room);

  it('is the space up to the canvas margin on the outer sides', () => {
    expect(at(0)).toBe(100 - 10 - 20);
    expect(at(2)).toBe(1000 - 20 - (800 + 10 + 10));
  });

  it('is the gap to the next column in between, shared where the next column puts its labels', () => {
    expect(at(1)).toBe(450 - 100 - 10 - 20);
    expect(labelRoom({column: 0, x: 100, overhang: free}, {...room, placement: 'inside'})).toBe(
      320,
    );
    expect(labelRoom({column: 1, x: 450, overhang: free}, {...room, placement: 'inside'})).toBe(
      160,
    );
  });

  it('shrinks by loops in the way but never below the minimum', () => {
    expect(at(1, {left: 1, right: 100})).toBe(220);
    expect(at(1, {left: 1, right: 5000})).toBe(50);
  });
});

/** Places labels of nodes in the middle column of a diagram with three. */
const inMiddle = (targets: LabelTarget[], overrides: Partial<LabelLayout> = {}) =>
  placeLabels([node(0, 380), ...targets, node(2, 380)], {...layout, ...overrides}).slice(1, -1);

describe('placeLabels', () => {
  it('puts outside labels beyond the first and last column', () => {
    const spots = placeLabels([node(0, 100), node(1, 100), node(2, 100)], layout);
    expect(spots.map((spot) => spot.anchor)).toEqual(['end', 'start', 'start']);
    expect(spots[0].x).toBeLessThan(100);
    expect(spots[2].x).toBeGreaterThan(800);
  });

  it('keeps inside labels within the diagram', () => {
    const spots = placeLabels([node(0, 100), node(1, 100), node(2, 100)], {
      ...layout,
      placement: 'inside',
    });
    expect(spots.map((spot) => spot.anchor)).toEqual(['start', 'start', 'end']);
  });

  it('puts a label on the free side of a node with loops, or beyond the loops when both sides have them', () => {
    const [plain] = inMiddle([node(1, 100)]);
    const [flipped] = inMiddle([{...node(1, 100), overhang: {left: 0, right: 40}}]);
    expect(flipped.anchor).toBe('end');
    expect(flipped.x).toBeLessThan(plain.x);
    const [beyond] = inMiddle([{...node(1, 100), overhang: {left: 20, right: 40}}]);
    expect(beyond.x - plain.x).toBe(40);
  });

  it('keeps labels inside the canvas margins, even next to loops reaching beyond it', () => {
    const [, last] = placeLabels(
      [node(0, 100), {...node(2, 100), overhang: {left: 20, right: 500}}],
      layout,
    );
    expect(last.x).toBeLessThanOrEqual(1000 - layout.margin - 80);
    const [lone] = inMiddle([{...node(1, 100), overhang: {left: 20, right: 900}}]);
    expect(lone.x).toBeLessThanOrEqual(1000 - layout.margin - 80);
  });

  it('puts labels above their node, aligned like the column', () => {
    const spots = placeLabels([node(0, 200), node(1, 200), node(2, 200)], {
      ...layout,
      placement: 'above',
    });
    expect(spots.map((spot) => spot.anchor)).toEqual(['start', 'middle', 'end']);
    for (const spot of spots) expect(spot.y).toBeLessThan(200);
  });

  it('centers labels on their node when there is room', () => {
    const [spot] = inMiddle([node(1, 100, 40)]);
    expect(spot.y).toBe(120);
  });

  it('pushes overlapping labels of a column apart but keeps their order', () => {
    const nodes = [node(1, 100, 2), node(1, 104, 2), node(1, 108, 2), node(1, 112, 2)];
    const ys = inMiddle(nodes).map((spot) => spot.y);
    ys.slice(1).forEach((y, i) => expect(y - ys[i]).toBeGreaterThanOrEqual(26 - 1e-6));
    expect(ys.toSorted((a, b) => a - b)).toEqual(ys);
  });

  it('makes room for labels of several lines', () => {
    const [first, second] = inMiddle([node(1, 100, 2, 3), node(1, 104, 2, 1)]);
    expect(second.y - first.y).toBeGreaterThanOrEqual((3 * 26 + 26) / 2 - 1e-6);
  });

  it('leaves labels of different columns alone', () => {
    const spots = placeLabels([node(0, 100), node(1, 100)], layout);
    expect(spots[0].y).toBe(spots[1].y);
  });

  it('does not let a wrapped label run into the one below it', () => {
    const [wrapped, below] = inMiddle([node(1, 100, 10, 3), node(1, 130, 10, 2)]);
    expect(below.y - wrapped.y).toBeGreaterThanOrEqual((3 * 26 + 2 * 26) / 2 - 1e-6);
  });

  it('keeps nudged labels within the bounds, also when the bottom is crowded', () => {
    const nodes = Array.from({length: 12}, (_, i) => node(1, 340 + i * 4, 2));
    const ys = inMiddle(nodes).map((spot) => spot.y);
    expect(Math.max(...ys) + 13).toBeLessThanOrEqual(layout.bounds.bottom);
    expect(Math.min(...ys) - 13).toBeGreaterThanOrEqual(layout.bounds.top);
    ys.slice(1).forEach((y, i) => expect(y - ys[i]).toBeGreaterThanOrEqual(26 - 1e-6));
  });

  it('spreads labels over the whole height, in order, when they cannot all fit', () => {
    const nodes = Array.from({length: 40}, (_, i) => node(1, 20 + i * 9, 8));
    const ys = inMiddle(nodes).map((spot) => spot.y);
    expect(ys[0]).toBeCloseTo(13, 3);
    expect(ys.at(-1)).toBeCloseTo(400 - 13, 3);
    ys.slice(1).forEach((y, i) => expect(y).toBeGreaterThan(ys[i]));
  });

  it('only squeezes the columns that do not fit', () => {
    const crowded = Array.from({length: 40}, (_, i) => node(0, 20 + i * 9, 8));
    const spots = placeLabels([...crowded, node(1, 100, 2), node(1, 104, 2)], layout);
    expect(spots[41].y - spots[40].y).toBeGreaterThanOrEqual(26 - 1e-6);
  });

  it('keeps the labels of a huge column apart and in order', () => {
    const nodes = Array.from({length: 1500}, (_, i) => node(1, i * 5, 4));
    const ys = inMiddle(nodes, {bounds: {top: 0, bottom: 100000}}).map((spot) => spot.y);
    ys.slice(1).forEach((y, i) => expect(y - ys[i]).toBeGreaterThanOrEqual(26 - 1e-6));
  });

  it('handles no nodes', () => {
    expect(placeLabels([], layout)).toEqual([]);
  });
});
