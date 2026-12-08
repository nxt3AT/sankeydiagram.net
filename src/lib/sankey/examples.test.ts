import {describe, expect, it} from 'vitest';
import {examples} from '@/lib/sankey/examples';
import {parseDiagram} from '@/lib/sankey/parser';

describe.each(examples)('example "$title"', ({input}) => {
  it('parses without issues into a diagram with positive flows', () => {
    const {flows, issues} = parseDiagram(input);
    expect(issues).toEqual([]);
    expect(flows.length).toBeGreaterThan(8);
    expect(flows.every((flow) => flow.value > 0)).toBe(true);
  });
});

it('has unique ids', () => {
  expect(new Set(examples.map((example) => example.id)).size).toBe(examples.length);
});
