import {describe, expect, it} from 'vitest';
import {colorKey, paletteColor, paletteNames, palettes} from '@/lib/sankey/palettes';

describe('paletteColor', () => {
  it('is pure: same key, same color, in any order and any number of calls', () => {
    const keys = ['Salary', 'Rent', 'Groceries', 'Savings', 'x'];
    const first = keys.map((key) => paletteColor('default', key));
    const reversed = keys.toReversed().map((key) => paletteColor('default', key));
    expect(reversed.toReversed()).toEqual(first);
    expect(keys.map((key) => paletteColor('default', key))).toEqual(first);
  });

  it('only returns colors of the palette and uses many of them', () => {
    for (const name of paletteNames) {
      const used = new Set(Array.from({length: 400}, (_, i) => paletteColor(name, `node ${i}`)));
      for (const color of used) expect(palettes[name]).toContain(color);
      expect(used.size).toBe(palettes[name].length);
    }
  });

  it('has all v1 palettes with valid hex colors', () => {
    expect(paletteNames).toEqual(
      expect.arrayContaining([
        'default',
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
