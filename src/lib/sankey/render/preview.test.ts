import {expect, it} from 'vitest';
import {examples, starterBudget} from '@/lib/sankey/examples';
import {parseDiagram} from '@/lib/sankey/parser';
import {previewSettings} from '@/lib/sankey/render/preview';
import {prepareScene} from '@/lib/sankey/render/scene';
import {defaultSettings} from '@/lib/sankey/settings';

it.each([...examples, {id: 'starter', input: starterBudget}])(
  'wraps the $id preview only between words',
  ({input}) => {
    const {layout, labels} = prepareScene(parseDiagram(input), {
      ...defaultSettings,
      ...previewSettings,
    });
    for (const [i, node] of layout.nodes.entries()) {
      expect(labels[i].lines.join(' ')).toBe(node.name);
    }
  },
);
