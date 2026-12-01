import {describe, expect, it} from 'vitest';
import {anonymize} from '@/lib/sankey/anonymize';
import {parseDiagram} from '@/lib/sankey/parser';

function seeded(seed: number) {
  let state = seed;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
}

const input = [
  '// my secret budget',
  'Salary [3000] Budget',
  'Budget [1,200] Rent [red]',
  'Budget [(100+200)] Food',
  'Budget [fill] Savings',
  'Food [?] Shop',
  'Shop [5] Bin',
  'Salary [green]',
  'garbage line',
].join('\n');

describe('anonymize', () => {
  const output = anonymize(input, seeded(1));
  const before = parseDiagram(input).flows;
  const after = parseDiagram(output);

  it('keeps a valid diagram of the same shape', () => {
    expect(after.issues).toEqual([]);
    expect(after.flows).toHaveLength(before.length);
  });

  it('replaces names with random strings of the same length, consistently', () => {
    const names = new Map<string, string>();
    before.forEach((flow, i) => {
      for (const [original, replaced] of [
        [flow.source, after.flows[i].source],
        [flow.target, after.flows[i].target],
      ]) {
        expect(replaced).toHaveLength(original.length);
        expect(replaced).not.toBe(original);
        expect(names.get(original) ?? replaced).toBe(replaced);
        names.set(original, replaced);
      }
    });
    expect(new Set(names.values()).size).toBe(names.size);
    for (const secret of ['Salary', 'Budget', 'Rent', 'Savings'])
      expect(output).not.toContain(secret);
  });

  it('scales all values by one shared factor', () => {
    const resolved = before.map((flow, i) => after.flows[i].value / flow.value);
    for (const ratio of resolved.slice(1, 4)) expect(ratio).toBeCloseTo(resolved[0], 4);
    expect(resolved[0]).not.toBeCloseTo(1, 2);
  });

  it('keeps [?], [fill] and colors, drops comments and unreadable lines', () => {
    expect(output).toContain('[?]');
    expect(output).toContain('[fill]');
    expect(output).toContain('[red]');
    expect(output).not.toContain('//');
    expect(output).not.toContain('garbage');
    expect(output.split('\n')).toHaveLength(7);
  });

  it('keeps the number of decimals of every value and drops unreadable amounts', () => {
    const result = anonymize('a [3000] b\na [1.25] c\na [0.5] d\na [abc] e', seeded(2));
    const amounts = result.split('\n').map((line) => /\[(.+?)\]/.exec(line)![1]);
    expect(amounts.map((amount) => amount.split('.')[1]?.length ?? 0)).toEqual([0, 2, 1]);
  });

  it('keeps the proportions of small numbers by scaling them up before rounding', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const result = parseDiagram(anonymize('a [1] b\na [2] c\na [3] d\na [0.5] e', seeded(seed)));
      const [one, two, three, half] = result.flows.map((flow) => flow.value);
      for (const [value, share] of [
        [two, 2],
        [three, 3],
        [half, 0.5],
      ]) {
        expect(Math.abs(value / one / share - 1)).toBeLessThan(0.03);
      }
    }
  });

  it('does not scale a value past the largest amount the parser reads', () => {
    const result = parseDiagram(anonymize('a [400000000000000] b\na [0.5] c', seeded(1)));
    expect(result.issues).toEqual([]);
  });

  it('leaves the size of values alone that are large enough already', () => {
    const [value] = parseDiagram(anonymize('a [3000] b\na [1200] c', seeded(1))).flows;
    expect(value.value).toBeGreaterThanOrEqual(1500);
    expect(value.value).toBeLessThan(6000);
  });

  it('counts the decimals of values that toString() writes with an exponent', () => {
    const result = anonymize('a [(1/10000000)] b', seeded(2));
    expect(/\[(.+?)\]/.exec(result)![1].split('.')[1]).toHaveLength(7);
  });

  it('stays unique even when there are more nodes than one-letter names', () => {
    const many = Array.from(
      {length: 200},
      (_, i) => `${String.fromCharCode(97 + (i % 26))}${i >= 26 ? i : ''} [1] hub`,
    ).join('\n');
    const result = parseDiagram(anonymize(many, seeded(3)));
    expect(new Set(result.flows.map((flow) => flow.source)).size).toBe(200);
  });

  it('is deterministic for a given random source', () => {
    expect(anonymize(input, seeded(5))).toBe(anonymize(input, seeded(5)));
    expect(anonymize(input, seeded(5))).not.toBe(anonymize(input, seeded(6)));
  });
});
