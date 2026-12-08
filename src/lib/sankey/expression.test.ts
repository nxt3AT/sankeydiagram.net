import {describe, expect, it} from 'vitest';
import {evaluateExpression, parseAmount, parseNumber} from '@/lib/sankey/expression';

describe('evaluateExpression', () => {
  it.each([
    ['1+1', 2],
    ['32.5*2', 65],
    ['10000/12', 10000 / 12],
    ['2+3*4', 14],
    ['(2+3)*4', 20],
    ['2.5+(2+3)', 7.5],
    ['((1+2)*(3+4))', 21],
    ['-3+5', 2],
    ['2*-3', -6],
    ['-(1+2)', -3],
    ['--4', 4],
    ['+4', 4],
    [' 1 + 2 ', 3],
    ['10-4-3', 3],
    ['100/10/5', 2],
    ['.5+.5', 1],
  ])('evaluates %s', (expression, expected) => {
    expect(evaluateExpression(expression)).toBeCloseTo(expected);
  });

  it.each(['', '1+', '*2', '(1+2', '1+2)', '1..2+1', '1 2', '()', '2**3', '1+a'])(
    'rejects %j as NaN',
    (expression) => {
      expect(evaluateExpression(expression)).toBeNaN();
    },
  );

  it.each([
    ['1/0', Infinity],
    ['-1/0', -Infinity],
    ['0/0', NaN],
  ])('does not hide division by zero: %s is %d', (expression, expected) => {
    expect(evaluateExpression(expression)).toBe(expected);
  });

  it('refuses absurdly long expressions instead of overflowing the stack', () => {
    expect(evaluateExpression('('.repeat(100000) + '1' + ')'.repeat(100000))).toBeNaN();
  });
});

describe('parseNumber', () => {
  it.each([
    ['1500', 1500],
    ['1.5', 1.5],
    ['.5', 0.5],
    ['5.', 5],
    ['1,500', 1500],
    ['1,500,000', 1500000],
    ['1,500.50', 1500.5],
    ['1.500,50', 1500.5],
    ['1,5', 1.5],
    ['0,25', 0.25],
    ['1234,5', 1234.5],
    ['1,50', 1.5],
    ['-2,5', -2.5],
    ['-1,500', -1500],
  ])('reads %s as %d', (text, expected) => {
    expect(parseNumber(text)).toBe(expected);
  });

  it.each(['', ',', '.', '1.2.3', '1,5,3', '1,,5'])('rejects %j', (text) => {
    expect(parseNumber(text)).toBeNaN();
  });
});

describe('parseAmount', () => {
  it('recognises the special amounts case-insensitively and reads numbers and expressions', () => {
    expect(parseAmount('?')).toEqual({type: 'auto'});
    expect(parseAmount('fill')).toEqual({type: 'fill'});
    expect(parseAmount('FILL')).toEqual({type: 'fill'});
    expect(parseAmount('100')).toEqual({type: 'number', value: 100});
    expect(parseAmount('(32.5*2)')).toEqual({type: 'number', value: 65});
  });

  it.each([
    ['1.2.3', 'Cannot read the amount "1.2.3": use a number, [(math)], [?] or [fill]'],
    ['(1/0)', 'Invalid math expression "(1/0)" (check the parentheses and division by zero)'],
  ])('describes what is wrong with %s', (raw, message) => {
    expect(parseAmount(raw)).toEqual({type: 'error', message});
  });
});

describe('absurd magnitudes', () => {
  it('rejects amounts above 1e15, also as math results', () => {
    expect(parseAmount('1000000000000000')).toEqual({type: 'number', value: 1e15});
    for (const raw of ['1000000000000001', '1' + '0'.repeat(400), '(1000000*1000000000*10)']) {
      expect(parseAmount(raw)).toMatchObject({
        type: 'error',
        message: expect.stringContaining('too large'),
      });
    }
  });
});
