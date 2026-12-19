import {describe, expect, it} from 'vitest';
import {HOME_EXAMPLES, TUTORIAL_EXAMPLE} from '@/components/HomeContent';
import {parseDiagram} from '@/lib/sankey/parser';
import {buildShareUrl, readShareUrl} from '@/lib/sankey/share-link';
import {nonDefaultSettings} from '@/lib/sankey/settings';

const allHomeExamples = [TUTORIAL_EXAMPLE, ...HOME_EXAMPLES];

describe('homepage examples', () => {
  it('covers personal finance, energy flows, and business revenue', () => {
    expect(HOME_EXAMPLES.map((example) => example.id)).toEqual([
      'personal-finance',
      'energy-flows',
      'business-revenue',
    ]);
  });

  it.each(allHomeExamples)('"$title" parses without issues into positive flows', (example) => {
    const {flows, issues} = parseDiagram(example.input);
    expect(issues).toEqual([]);
    expect(flows.length).toBeGreaterThan(0);
    expect(flows.every((flow) => flow.value > 0)).toBe(true);
    expect(example.alt.trim().length).toBeGreaterThan(0);
  });

  it.each(allHomeExamples)('"$title" open-in-editor link round-trips cleanly', (example) => {
    const url = buildShareUrl(example.input, example.settings);
    expect(url.startsWith('/?content=')).toBe(true);
    const shared = readShareUrl(url.slice(1));
    expect(shared).toBeDefined();
    expect(shared?.input).toBe(example.input);
    expect(shared?.settings).toEqual(nonDefaultSettings(example.settings ?? {}));
  });
});
