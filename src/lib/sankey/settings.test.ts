import {describe, expect, it} from 'vitest';
import {paletteNames} from '@/lib/sankey/palettes';
import {
  coerceSetting,
  defaultSettings,
  nonDefaultSettings,
  sanitizeSettings,
  settingDefinition,
  settingKeys,
} from '@/lib/sankey/settings';

describe('definitions', () => {
  it('give every setting a unique v1-style id, a label and a help text', () => {
    const ids = settingKeys.map((key) => settingDefinition(key).id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const key of settingKeys) {
      const {label, help} = settingDefinition(key);
      expect(label && help).toBeTruthy();
    }
  });

  it('derive defaults that are valid for their own definition', () => {
    for (const key of settingKeys) {
      expect(coerceSetting(key, defaultSettings[key])).toBe(defaultSettings[key]);
    }
    expect(defaultSettings).toMatchObject({
      precision: 1,
      hideZeros: true,
      valueMode: 'absolute',
      canvasWidth: 1920,
    });
  });
});

describe('coerceSetting', () => {
  it('clamps and rounds numbers, also from strings', () => {
    expect(coerceSetting('precision', '99')).toBe(15);
    expect(coerceSetting('precision', -3)).toBe(0);
    expect(coerceSetting('flowOpacity', '45.6')).toBe(46);
    expect(coerceSetting('nodeWidth', '-4')).toBe(0);
    expect(coerceSetting('canvasWidth', '2300')).toBe(2300);
    expect(coerceSetting('canvasWidth', 5_000_000)).toBe(10_000);
    expect(coerceSetting('canvasHeight', 100)).toBe(200);
  });

  it('rejects things that are no numbers', () => {
    for (const raw of ['', '  ', 'abc', NaN, Infinity, null, undefined, {}]) {
      expect(coerceSetting('precision', raw)).toBeUndefined();
    }
  });

  it('reads booleans from strings and booleans only', () => {
    expect(coerceSetting('hideZeros', 'false')).toBe(false);
    expect(coerceSetting('hideZeros', true)).toBe(true);
    expect(coerceSetting('hideZeros', 'yes')).toBeUndefined();
    expect(coerceSetting('hideZeros', 1)).toBeUndefined();
  });

  it('reads enums by name and by v1 index', () => {
    expect(coerceSetting('nodeTextPlacement', 'outside')).toBe('outside');
    expect(coerceSetting('nodeTextPlacement', '2')).toBe('above');
    expect(coerceSetting('colorScheme', '2')).toBe('paired');
    expect(coerceSetting('colorScheme', 4)).toBe('set3');
    expect(coerceSetting('colorScheme', 'nested')).toBe('nested');
    expect(coerceSetting('valueMode', 'both')).toBe('both');
  });

  it('rejects unknown enum values and indexes', () => {
    expect(coerceSetting('colorScheme', 'nope')).toBeUndefined();
    expect(coerceSetting('colorScheme', '99')).toBeUndefined();
    expect(coerceSetting('nodeTextPlacement', '-1')).toBeUndefined();
  });

  it('knows every palette the v1 index list refers to', () => {
    for (const index of ['0', '1', '2', '3', '4', '5', '6', '7']) {
      expect(paletteNames).toContain(coerceSetting('colorScheme', index));
    }
  });

  it('keeps strings as they are', () => {
    expect(coerceSetting('suffix', ' Billion USD')).toBe(' Billion USD');
    expect(coerceSetting('suffix', 5)).toBeUndefined();
  });
});

describe('sanitizeSettings and nonDefaultSettings', () => {
  it('keeps only valid known entries', () => {
    expect(sanitizeSettings({precision: 3, bogus: 1, hideZeros: 'x', colorScheme: 'set2'})).toEqual(
      {
        precision: 3,
        colorScheme: 'set2',
      },
    );
    expect(sanitizeSettings('nonsense')).toEqual({});
    expect(sanitizeSettings(null)).toEqual({});
  });

  it('drops values equal to their default', () => {
    expect(nonDefaultSettings({precision: 1, prefix: '€', hideZeros: true, nodeWidth: 3})).toEqual({
      prefix: '€',
      nodeWidth: 3,
    });
  });
});
