import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {resolvePage} from '@/content/pages';
import {parseDiagram} from '@/lib/sankey/parser';

const source = readFileSync('content/how-to/sankey-diagram-budget-guide.mdx', 'utf8');

const exampleBlocks = [...source.matchAll(/<SankeyExample\b[\s\S]*?\/>/g)].map(([block]) => {
  const input = block.match(/input=\{`([\s\S]*?)`\}/)?.[1];
  const editLabel = block.match(/editLabel=(?:"([^"]+)"|'([^']+)')/);
  return {
    block,
    input: input ?? '',
    editLabel: editLabel?.[1] ?? editLabel?.[2] ?? '',
    prominent: /\bprominent\b/.test(block),
  };
});

describe('/how-to/sankey-diagram-budget-guide', () => {
  it('keeps the URL and uses the template title and description', () => {
    const page = resolvePage('/how-to/sankey-diagram-budget-guide');
    expect(page).toBeDefined();
    expect(page?.title).toBe('Sankey Budget Template – Free Income & Expense Diagram');
    expect(page?.description.length).toBeLessThanOrEqual(160);
  });

  it('leads with the prominent starter template followed by four variations', () => {
    expect(exampleBlocks).toHaveLength(5);
    expect(exampleBlocks[0].editLabel).toBe('Use this budget template');
    expect(exampleBlocks[0].prominent).toBe(true);
  });

  it.each([
    ['starter monthly budget', 0, 3500],
    ['monthly household budget', 1, 5200],
    ['salary breakdown with taxes', 2, 7500],
    ["couple's shared finances", 3, 7600],
    ['annual income and expenses', 4, 95000],
  ])('%s parses cleanly and balances to %d', (_, index, expectedTotal) => {
    const {flows, issues} = parseDiagram(exampleBlocks[index].input);
    expect(issues).toEqual([]);
    expect(flows.length).toBeGreaterThan(0);
    expect(flows.every((flow) => flow.value > 0)).toBe(true);

    const incoming = new Map<string, number>();
    const outgoing = new Map<string, number>();
    for (const {source: from, target: to, value} of flows) {
      outgoing.set(from, (outgoing.get(from) ?? 0) + value);
      incoming.set(to, (incoming.get(to) ?? 0) + value);
    }

    const nodes = new Set([...incoming.keys(), ...outgoing.keys()]);
    let rootTotal = 0;
    let leafTotal = 0;
    for (const node of nodes) {
      const inSum = incoming.get(node) ?? 0;
      const outSum = outgoing.get(node) ?? 0;
      if (inSum > 0 && outSum > 0) expect(inSum, `unbalanced node "${node}"`).toBe(outSum);
      if (inSum === 0) rootTotal += outSum;
      if (outSum === 0) leafTotal += inSum;
    }

    expect(rootTotal).toBe(expectedTotal);
    expect(leafTotal).toBe(expectedTotal);
  });
});
