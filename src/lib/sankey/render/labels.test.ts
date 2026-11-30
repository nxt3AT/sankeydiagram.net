import {describe, expect, it} from 'vitest';
import {labelSide, placeLabels} from '@/lib/sankey/render/labels';
import type {LabelLayout, LabelTarget} from '@/lib/sankey/render/labels';

const layout: LabelLayout = {
  placement: 'outside',
  canvas: {width: 1000},
  bounds: {top: 0, bottom: 400},
  lastColumn: 2,
  nodeWidth: 10,
  lineHeight: 26,
  gap: 8,
};

const node = (column: number, y: number, height = 20, lines = 1): LabelTarget => ({
  x: 100 + column * 350,
  y,
  height,
  column,
  width: 80,
  lines,
  overhang: {left: 0, right: 0},
});

describe('labelSide', () => {
  it('gives every column its own gap: right of the node, except where there is no gap', () => {
    expect([0, 1, 2, 3].map((c) => labelSide(c, 3, 'outside'))).toEqual([
      'left',
      'right',
      'right',
      'right',
    ]);
    expect([0, 1, 2, 3].map((c) => labelSide(c, 3, 'inside'))).toEqual([
      'right',
      'right',
      'right',
      'left',
    ]);
  });
});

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

  it('moves labels clear of loops attached to their node and keeps them on the canvas', () => {
    const [clear] = placeLabels([{...node(1, 100), overhang: {left: 0, right: 40}}], layout);
    const [plain] = placeLabels([node(1, 100)], layout);
    expect(clear.x - plain.x).toBe(40);
    const [edge] = placeLabels([{...node(2, 100), overhang: {left: 0, right: 500}}], layout);
    expect(edge.x).toBeLessThanOrEqual(1000 - 80);
  });

  it('puts labels above their node, aligned like the column', () => {
    const spots = placeLabels([node(0, 200), node(1, 200), node(2, 200)], {
      ...layout,
      placement: 'above',
    });
    expect(spots.map((spot) => spot.anchor)).toEqual(['start', 'middle', 'end']);
    for (const spot of spots) expect(spot.y).toBeLessThan(200);
  });

  it('centres labels on their node when there is room', () => {
    const [spot] = placeLabels([node(1, 100, 40)], layout);
    expect(spot.y).toBe(120);
  });

  it('pushes overlapping labels of a column apart but keeps their order', () => {
    const nodes = [node(1, 100, 2), node(1, 104, 2), node(1, 108, 2), node(1, 112, 2)];
    const ys = placeLabels(nodes, layout).map((spot) => spot.y);
    ys.slice(1).forEach((y, i) => expect(y - ys[i]).toBeGreaterThanOrEqual(26 - 1e-6));
    expect(ys.toSorted((a, b) => a - b)).toEqual(ys);
  });

  it('makes room for labels of several lines', () => {
    const [first, second] = placeLabels([node(1, 100, 2, 3), node(1, 104, 2, 1)], layout);
    expect(second.y - first.y).toBeGreaterThanOrEqual((3 * 26 + 26) / 2 - 1e-6);
  });

  it('leaves labels of different columns alone', () => {
    const spots = placeLabels([node(0, 100), node(1, 100)], layout);
    expect(spots[0].y).toBe(spots[1].y);
  });

  it('keeps nudged labels within the bounds, also when the bottom is crowded', () => {
    const nodes = Array.from({length: 12}, (_, i) => node(1, 340 + i * 4, 2));
    const ys = placeLabels(nodes, layout).map((spot) => spot.y);
    expect(Math.max(...ys) + 13).toBeLessThanOrEqual(layout.bounds.bottom);
    expect(Math.min(...ys) - 13).toBeGreaterThanOrEqual(layout.bounds.top);
    ys.slice(1).forEach((y, i) => expect(y - ys[i]).toBeGreaterThanOrEqual(26 - 1e-6));
  });

  it('handles no nodes', () => {
    expect(placeLabels([], layout)).toEqual([]);
  });
});
