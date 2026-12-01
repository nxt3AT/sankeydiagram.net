import {describe, expect, it} from 'vitest';
import {
  MAX_SCALE,
  MIN_SCALE,
  clampView,
  fitHeightView,
  fitView,
  overflowOf,
  scrollThumb,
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

describe('fitHeightView', () => {
  const stage = {width: 390, height: 260};

  it('fills the stage height and starts at the left edge', () => {
    const view = fitHeightView(stage, {width: 800, height: 400}, 0.1);
    expect(view.scale).toBeCloseTo((260 - 32) / 400);
    expect(view.x).toBe(16);
    expect(view.y).toBeCloseTo(16);
  });

  it('never enlarges past 100%, whatever the legible scale would be', () => {
    expect(fitHeightView(stage, {width: 100, height: 100}, 0.1).scale).toBe(1);
    expect(fitHeightView(stage, {width: 800, height: 400}, 1.6).scale).toBe(1);
  });

  it('keeps text legible by overflowing vertically, starting at the top', () => {
    const view = fitHeightView(stage, {width: 1920, height: 1080}, 0.5);
    expect(view).toEqual({scale: 0.5, x: 16, y: 16});
  });
});

describe('clampView', () => {
  const stage = {width: 800, height: 600};
  const canvas = {width: 1920, height: 1080};

  it('centres a canvas that fits, on each axis, and does not let it move', () => {
    const scale = 0.25;
    const view = clampView({x: 700, y: -50, scale}, stage, canvas);
    expect(view.x).toBeCloseTo((stage.width - canvas.width * scale) / 2);
    expect(view.y).toBeCloseTo((stage.height - canvas.height * scale) / 2);

    // Also on an axis where only a small canvas starting at the margin has to be centred.
    const small = {width: 100, height: 100};
    expect(clampView(fitHeightView(stage, small, 0.1), stage, small)).toEqual({
      scale: 1,
      x: 350,
      y: 250,
    });
  });

  it('pans an overflowing canvas until its edge is one margin from the stage edge', () => {
    const scale = 1;
    expect(clampView({x: 9999, y: 9999, scale}, stage, canvas)).toEqual({scale, x: 16, y: 16});
    expect(clampView({x: -9999, y: -9999, scale}, stage, canvas)).toEqual({
      scale,
      x: stage.width - 16 - canvas.width,
      y: stage.height - 16 - canvas.height,
    });
    expect(clampView({x: -300, y: -40, scale}, stage, canvas)).toEqual({scale, x: -300, y: -40});
  });

  it('is continuous where the canvas just fits', () => {
    const scale = (stage.width - 32) / canvas.width;
    const fits = clampView({x: 500, y: 0, scale}, stage, canvas).x;
    const barely = clampView({x: 500, y: 0, scale: scale + 1e-6}, stage, canvas).x;
    expect(fits).toBeCloseTo(16);
    expect(barely).toBeCloseTo(16);
  });
});

describe('overflowOf', () => {
  const stage = {width: 800, height: 600};

  it('reports each axis on which the canvas is larger than the stage', () => {
    const canvas = {width: 1920, height: 1080};
    expect(overflowOf({x: 0, y: 0, scale: 0.4}, stage, canvas)).toEqual({x: false, y: false});
    expect(overflowOf({x: 0, y: 0, scale: 0.5}, stage, canvas)).toEqual({x: true, y: false});
    expect(overflowOf({x: 0, y: 0, scale: 1}, stage, canvas)).toEqual({x: true, y: true});
  });
});

describe('scrollThumb', () => {
  it('is absent while the canvas fits', () => {
    expect(scrollThumb(100, 500, 800)).toBeNull();
  });

  it('is as long as the visible share and runs from the start to the end of the track', () => {
    const canvas = 1568;
    const content = canvas + 32;
    const atStart = scrollThumb(16, canvas, 800)!;
    expect(atStart.length).toBeCloseTo((800 * 800) / content);
    expect(atStart.start).toBe(0);
    const atEnd = scrollThumb(800 - 16 - canvas, canvas, 800)!;
    expect(atEnd.start + atEnd.length).toBeCloseTo(800);
  });
});
