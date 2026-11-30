import {describe, expect, it} from 'vitest';
import {textWidth} from '@/lib/sankey/render/text';

describe('textWidth', () => {
  it('scales with the font size and the number of characters', () => {
    expect(textWidth('Groceries', 20)).toBeCloseTo(2 * textWidth('Groceries', 10));
    expect(textWidth('GroceriesGroceries', 16)).toBeCloseTo(2 * textWidth('Groceries', 16));
    expect(textWidth('', 16)).toBe(0);
  });

  it('stays within the range real text has', () => {
    for (const text of ['Salary', 'Wage 75,000$', 'Illinois', 'WWW MMM', 'The quick brown fox']) {
      const perChar = textWidth(text, 100) / [...text].length;
      expect(perChar).toBeGreaterThan(25);
      expect(perChar).toBeLessThan(100);
    }
  });

  it('knows narrow and wide letters and bolder weights', () => {
    expect(textWidth('iiii', 16)).toBeLessThan(textWidth('nnnn', 16));
    expect(textWidth('mmmm', 16)).toBeGreaterThan(textWidth('nnnn', 16));
    expect(textWidth('Budget', 16, 600)).toBeGreaterThan(textWidth('Budget', 16, 400));
    expect(textWidth('日本', 16)).toBeGreaterThan(textWidth('ab', 16));
  });
});
