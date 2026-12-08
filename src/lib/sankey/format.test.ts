import {describe, expect, it} from 'vitest';
import {diagramTotal, formatValue} from '@/lib/sankey/format';
import type {ValueFormatSettings} from '@/lib/sankey/format';
import {parseDiagram} from '@/lib/sankey/parser';
import {defaultSettings} from '@/lib/sankey/settings';

const format = (value: number, settings: Partial<ValueFormatSettings> = {}, total = 1000) =>
  formatValue(value, {...defaultSettings, ...settings}, total);

describe('formatValue', () => {
  it('rounds to the precision (up to 15 digits) and hides trailing zeros by default', () => {
    expect(format(100)).toBe('100');
    expect(format(12.345)).toBe('12.3');
    expect(format(12.25, {precision: 2})).toBe('12.25');
    expect(format(7, {precision: 0})).toBe('7');
    expect(format(7.5, {precision: 0})).toBe('8');
    expect(format(1 / 3, {precision: 15})).toBe('0.333333333333333');
    expect(format(0.004)).toBe('0');
  });

  it('can keep trailing zeros', () => {
    expect(format(100, {hideZeros: false})).toBe('100.0');
    expect(format(100, {hideZeros: false, precision: 3})).toBe('100.000');
  });

  it('adds en-US thousands separators', () => {
    expect(format(5000000, {separators: true})).toBe('5,000,000');
    expect(format(1234.5, {separators: true})).toBe('1,234.5');
    expect(format(5000000)).toBe('5000000');
  });

  it('wraps values in prefix and suffix', () => {
    expect(format(1500, {prefix: '€', suffix: ' k'})).toBe('€1500 k');
  });

  it('hides numbers entirely', () => {
    expect(format(5, {hideNumbers: true, valueMode: 'both'})).toBe('');
  });

  it('shows percentages of the total with the same precision', () => {
    expect(format(375, {valueMode: 'percent'}, 1000)).toBe('37.5%');
    expect(format(1, {valueMode: 'percent', precision: 2}, 3)).toBe('33.33%');
    expect(format(1000, {valueMode: 'percent'}, 1000)).toBe('100%');
    expect(format(1, {valueMode: 'percent', precision: 0}, 3)).toBe('33%');
  });

  it('leaves prefix and suffix out of percentages', () => {
    expect(format(250, {valueMode: 'percent', prefix: '€', suffix: ' k'})).toBe('25%');
  });

  it('shows both', () => {
    expect(format(1500, {valueMode: 'both', separators: true}, 4000)).toBe('1,500 (37.5%)');
    expect(format(1500, {valueMode: 'both', prefix: '€'}, 4000)).toBe('€1500 (37.5%)');
  });

  it('survives a zero total', () => {
    expect(format(0, {valueMode: 'percent'}, 0)).toBe('0%');
    expect(format(5, {valueMode: 'percent'}, 0)).toBe('0%');
  });
});

const total = (input: string) => diagramTotal(parseDiagram(input).flows);

describe('diagramTotal', () => {
  it('sums what leaves nodes without incoming flows, however unbalanced the rest is', () => {
    expect(total('a [60] c\nb [40] c\nc [100] d')).toBe(100);
    expect(total('a [60] b\na [40] c\nb [60] d')).toBe(100);
    expect(total('a [10] b\nb [30] c')).toBe(10);
  });

  it('falls back to the largest node value without roots', () => {
    expect(total('a [10] b\nb [20] a')).toBe(20);
  });

  it('ignores zero-value flows when finding roots', () => {
    expect(total('Salary [900] Budget\nFreelance [100] Budget\nBonus [0] Salary')).toBe(1000);
    expect(total('Bonus [0] Salary')).toBe(0);
    expect(total('a [10] b\nb [20] a\nc [0] a')).toBe(20);
  });

  it('is 0 for nothing', () => {
    expect(total('')).toBe(0);
  });
});

describe('negative zero', () => {
  it('is printed as 0', () => {
    const settings = {...defaultSettings, valueMode: 'both'} as const;
    expect(formatValue(-0, settings, 10)).toBe('0 (0%)');
  });
});
