import {describe, expect, it} from 'vitest';
import {SNAP_DISTANCE, draggedPosition} from '@/lib/sankey/render/drag';

describe('draggedPosition', () => {
  const canvas = {width: 1000, height: 600};
  const node = {x: 300, y: 200, width: 10, height: 100};

  it('moves the node by the delta', () => {
    expect(draggedPosition(node, {x: 100, y: -50}, canvas, 0)).toEqual({x: 400, y: 150});
  });

  it('keeps the node on the canvas', () => {
    expect(draggedPosition(node, {x: -9999, y: -9999}, canvas, 500)).toEqual({x: 0, y: 0});
    expect(draggedPosition(node, {x: 9999, y: 9999}, canvas, 0)).toEqual({x: 990, y: 500});
  });

  it('snaps back to the column when close to it, but not further away', () => {
    expect(draggedPosition(node, {x: SNAP_DISTANCE, y: 0}, canvas, 300).x).toBe(300);
    expect(draggedPosition(node, {x: SNAP_DISTANCE + 5, y: 0}, canvas, 300).x).toBe(
      300 + SNAP_DISTANCE + 5,
    );
  });
});
