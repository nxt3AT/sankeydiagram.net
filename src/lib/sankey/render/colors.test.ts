import {describe, expect, it} from 'vitest';
import {assignNodeColors, gradientStops, linkPaint} from '@/lib/sankey/render/colors';
import {palettes} from '@/lib/sankey/palettes';

const none = new Map<string, string>();

describe('assignNodeColors', () => {
  it('hands out palette colors in order of first appearance', () => {
    expect(assignNodeColors(['a', 'b', 'c'], none, 'default', false)).toEqual(
      palettes.default.slice(0, 3),
    );
  });

  it('is pure and starts over after the last color', () => {
    const names = Array.from({length: palettes.default.length + 2}, (_, i) => `n${i}`);
    const colors = assignNodeColors(names, none, 'default', false);
    expect(assignNodeColors(names, none, 'default', false)).toEqual(colors);
    expect(colors.at(-2)).toBe(palettes.default[0]);
    expect(new Set(colors.slice(0, palettes.default.length)).size).toBe(palettes.default.length);
  });

  it('keeps explicit colors without using up palette colors', () => {
    const colors = assignNodeColors(['a', 'b', 'c'], new Map([['b', '#123456']]), 'default', false);
    expect(colors).toEqual([palettes.default[0], '#123456', palettes.default[1]]);
  });

  it('shares a color between names starting with the same word', () => {
    const colors = assignNodeColors(['Rent A', 'Food', 'Rent B'], none, 'default', true);
    expect(colors[0]).toBe(colors[2]);
    expect(colors[1]).not.toBe(colors[0]);
  });
});

describe('linkPaint', () => {
  it('blends from source to target by default and never blends equal colors', () => {
    expect(linkPaint(undefined, '#111111', '#222222', 'gradient')).toEqual({
      from: '#111111',
      to: '#222222',
    });
    expect(linkPaint(undefined, '#111111', '#111111', 'gradient')).toEqual({color: '#111111'});
  });

  it('uses one end only when asked to', () => {
    expect(linkPaint(undefined, '#111111', '#222222', 'source')).toEqual({color: '#111111'});
    expect(linkPaint(undefined, '#111111', '#222222', 'target')).toEqual({color: '#222222'});
  });

  it('lets an explicit flow color win', () => {
    expect(linkPaint('#ff0000', '#111111', '#222222', 'gradient')).toEqual({color: '#ff0000'});
  });
});

const channels = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

describe('gradientStops', () => {
  it('keeps both ends and adds blended colors in between', () => {
    const stops = gradientStops('#4f7cd9', '#ee8a4a');
    expect(stops).toHaveLength(5);
    expect(stops[0]).toBe('#4f7cd9');
    expect(stops.at(-1)).toBe('#ee8a4a');
    expect(stops.every((stop) => /^#[\da-f]{6}$/.test(stop))).toBe(true);
  });

  it('does not invent hues between two neighbouring ones', () => {
    const [, , [r, g, b]] = gradientStops('#ff0000', '#ffff00').map(channels);
    expect(r).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(b);
  });

  it('blends towards a grey end without a detour through another hue', () => {
    const [, quarter] = gradientStops('#ef4444', '#9ca3af');
    const [r, g, b] = channels(quarter);
    expect(r).toBeGreaterThan(g);
    expect(r).toBeGreaterThan(b);
  });

  it('blends the alpha of translucent colors too', () => {
    expect(gradientStops('#ff000000', '#ff0000ff').map((stop) => stop.slice(7))).toEqual([
      '00',
      '40',
      '80',
      'bf',
      'ff',
    ]);
    expect(gradientStops('#f008', '#00f8')[2]).toMatch(/^#[\da-f]{6}88$/);
  });

  it('does not let a transparent end tint the blend', () => {
    const middle = gradientStops('#0000', '#fff').slice(1, -1);
    for (const stop of middle) expect(stop.slice(0, 7)).toBe('#ffffff');
  });

  it('adds no alpha to opaque colors', () => {
    expect(gradientStops('#ff0000ff', '#0000ff')[2]).toMatch(/^#[\da-f]{6}$/);
  });

  it('understands short hex codes and leaves other formats alone', () => {
    expect(gradientStops('#f00', '#00f')).toHaveLength(5);
    expect(gradientStops('red', '#00f')).toEqual(['red', '#00f']);
  });
});
