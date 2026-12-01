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

  it('cuts a word wider than the room without losing a character', () => {
    const word = 'Supercalifragilisticexpialidocious';
    const {lines, width} = wrapLabel(word, 60, 120, 20);
    expect(lines.length).toBeGreaterThan(2);
    expect(lines.join('')).toBe(word);
    expect(width).toBeLessThanOrEqual(120);
  });

  it('prefers to cut a long word after a separator', () => {
    const {lines} = wrapLabel(
      'identifier_with_separators_1234567890',
      0,
      textWidth('identifier_with_', 20, 600) + 4,
      20,
    );
    expect(lines.slice(0, -1).every((line) => /[_]$/.test(line))).toBe(true);
    expect(lines.join('')).toBe('identifier_with_separators_1234567890');
  });

  it('wraps normal words before cutting any', () => {
    expect(wrapLabel('Net Income', 0, textWidth('Income', 20, 600) + 4, 20).lines).toEqual([
      'Net',
      'Income',
    ]);
  });

  it('copes with blank names', () => {
    expect(wrapLabel('', 0, 100, 20).lines).toEqual(['']);
  });

  it('never cuts through a grapheme such as an emoji sequence or a letter with its accent', () => {
    const family = '👨‍👩‍👧‍👦';
    const emoji = wrapLabel(family.repeat(6), 0, 100, 20);
    expect(emoji.lines.length).toBeGreaterThan(1);
    expect(emoji.lines.every((line) => /^(?:👨‍👩‍👧‍👦)+$/u.test(line))).toBe(true);

    const accented = 'e\u0301'.repeat(30);
    const lines = wrapLabel(accented, 0, 100, 20).lines;
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join('')).toBe(accented);
    expect(lines.every((line) => /^(?:e\u0301)+$/u.test(line))).toBe(true);
  });
});
