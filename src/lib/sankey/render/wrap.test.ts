import {describe, expect, it} from 'vitest';
import {textWidth} from '@/lib/sankey/render/text';
import {wrapLabel} from '@/lib/sankey/render/wrap';

const name = 'Hospitals and Medical Centers of the Northern Region';

describe('wrapLabel', () => {
  it('keeps a label that fits on one line', () => {
    const width = textWidth(name, 20, 600);
    expect(wrapLabel(name, 0, width + 1, 20).lines).toEqual([name]);
  });

  it('wraps at word boundaries and never loses words', () => {
    const {lines, width} = wrapLabel(name, 80, 260, 20);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(' ')).toBe(name);
    expect(width).toBeLessThanOrEqual(260);
  });

  it('keeps the value with the last word', () => {
    const {lines, width} = wrapLabel('Net Income', 120, textWidth('Net Income', 20, 600) + 60, 20);
    expect(lines).toEqual(['Net', 'Income']);
    expect(width).toBeCloseTo(textWidth('Income', 20, 600) + 120);
  });

  it('leaves words that are too long for the room unbroken', () => {
    expect(wrapLabel('Supercalifragilistic', 0, 50, 20).lines).toEqual(['Supercalifragilistic']);
  });

  it('copes with blank names', () => {
    expect(wrapLabel('', 0, 100, 20).lines).toEqual(['']);
  });
});
