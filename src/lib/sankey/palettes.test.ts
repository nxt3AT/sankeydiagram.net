import {describe, expect, it} from 'vitest';
import {colorKey, paletteColor, paletteNames, palettes} from '@/lib/sankey/palettes';

describe('paletteColor', () => {
  it('walks through the palette and starts over after its last color', () => {
    for (const name of paletteNames) {
      const colors = palettes[name];
      expect(paletteColor(name, 0)).toBe(colors[0]);
      expect(paletteColor(name, colors.length - 1)).toBe(colors.at(-1));
      expect(paletteColor(name, colors.length)).toBe(colors[0]);
    }
  });

  it('has the v1 palettes next to the new default, all with valid hex colors', () => {
    expect(paletteNames).toEqual(
      expect.arrayContaining([
        'default',
        'classic',
        'accent',
        'paired',
        'set2',
        'set3',
        'cat10',
        'pastel1',
        'nested',
      ]),
    );
    for (const name of paletteNames) {
      for (const color of palettes[name]) expect(color).toMatch(/^#[\da-f]{6}$/);
    }
  });

  it('has a default palette of distinct colors', () => {
    expect(palettes.default.length).toBeGreaterThanOrEqual(10);
    expect(new Set(palettes.default).size).toBe(palettes.default.length);
  });
});

describe('colorKey', () => {
  it('returns the whole name or its first word', () => {
    expect(colorKey('Rent Payment', false)).toBe('Rent Payment');
    expect(colorKey('Rent Payment', true)).toBe('Rent');
    expect(colorKey('  (Rent) Payment', true)).toBe('Rent');
    expect(colorKey('Größe Test', true)).toBe('Größe');
    expect(colorKey('$$$', true)).toBe('$$$');
  });
});
