import {describe, expect, it} from 'vitest';
import {SNAP_DISTANCE, draggedPosition} from '@/lib/sankey/render/drag';
import {
  MAX_SCALE,
  MIN_SCALE,
  clampView,
  fitView,
  wheelZoomFactor,
  zoomAt,
} from '@/lib/sankey/render/viewport';

describe('fitView', () => {
  it('centres the canvas and shrinks it to fit', () => {
    const view = fitView({width: 800, height: 400}, {width: 1600, height: 800});
    expect(view.scale).toBeLessThan(0.5);
    expect(view.x * 2 + 1600 * view.scale).toBeCloseTo(800);
    expect(view.y * 2 + 800 * view.scale).toBeCloseTo(400);
  });

  it('does not enlarge small canvases and survives an unmeasured stage', () => {
    expect(fitView({width: 3000, height: 2000}, {width: 600, height: 300}).scale).toBe(1);
    expect(fitView({width: 0, height: 0}, {width: 600, height: 300}).scale).toBe(MIN_SCALE);
  });
});

describe('zoomAt', () => {
  it('keeps the canvas point under the anchor in place', () => {
    const view = {x: 40, y: 20, scale: 0.8};
    const anchor = {x: 300, y: 200};
    const zoomed = zoomAt(view, anchor, 1.5);
    const before = {x: (anchor.x - view.x) / view.scale, y: (anchor.y - view.y) / view.scale};
    const after = {
      x: (anchor.x - zoomed.x) / zoomed.scale,
      y: (anchor.y - zoomed.y) / zoomed.scale,
    };
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('limits the zoom', () => {
    expect(zoomAt({x: 0, y: 0, scale: 1}, {x: 0, y: 0}, 1000).scale).toBe(MAX_SCALE);
    expect(zoomAt({x: 0, y: 0, scale: 1}, {x: 0, y: 0}, 0.0001).scale).toBe(MIN_SCALE);
  });
});

describe('wheelZoomFactor', () => {
  it('zooms in when scrolling up and out when scrolling down', () => {
    expect(wheelZoomFactor(-5)).toBeGreaterThan(1);
    expect(wheelZoomFactor(5)).toBeLessThan(1);
    expect(wheelZoomFactor(0)).toBe(1);
  });

  it('keeps a mouse wheel notch to a gentle step, however large its delta', () => {
    for (const delta of [100, 120, 480]) {
      expect(wheelZoomFactor(-delta)).toBeGreaterThan(1.2);
      expect(wheelZoomFactor(-delta)).toBeLessThan(1.3);
    }
  });

  it('follows small trackpad pinch deltas proportionally', () => {
    expect(Math.log(wheelZoomFactor(-4))).toBeCloseTo(2 * Math.log(wheelZoomFactor(-2)));
  });
});

describe('clampView', () => {
  const stage = {width: 800, height: 600};
  const canvas = {width: 1920, height: 1080};

  it('leaves views that keep enough of the canvas visible alone', () => {
    const view = {x: -300, y: 40, scale: 0.5};
    expect(clampView(view, stage, canvas)).toEqual(view);
  });

  it('keeps a quarter of the stage covered by the canvas, whichever way it is panned', () => {
    const scale = 0.5;
    const far = {x: -99999, y: -99999, scale};
    expect(clampView(far, stage, canvas)).toEqual({
      scale,
      x: stage.width / 4 - canvas.width * scale,
      y: stage.height / 4 - canvas.height * scale,
    });
    expect(clampView({...far, x: 99999, y: 99999}, stage, canvas)).toEqual({
      scale,
      x: stage.width * 0.75,
      y: stage.height * 0.75,
    });
  });

  it('keeps canvases smaller than that fully on the stage', () => {
    const view = clampView({x: 9999, y: -9999, scale: 0.1}, stage, canvas);
    expect(view.x).toBeCloseTo(stage.width - canvas.width * 0.1);
    expect(view.y).toBeCloseTo(0);
  });
});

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
