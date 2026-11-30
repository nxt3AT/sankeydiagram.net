import {describe, expect, it} from 'vitest';
import {assignNodeColors, linkPaint} from '@/lib/sankey/render/colors';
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
