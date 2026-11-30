import {describe, expect, it} from 'vitest';
import {parseDiagram} from '@/lib/sankey/parser';
import {focusOn} from '@/lib/sankey/render/focus';
import {placeScene, prepareScene} from '@/lib/sankey/render/scene';
import {describeTarget} from '@/lib/sankey/render/tooltip';
import {defaultSettings} from '@/lib/sankey/settings';
import type {SankeySettings} from '@/lib/sankey/settings';

const input = `Salary [3000] Budget
Budget [1200] Rent
Budget [?] Food
Food [300] Market
Food [200] Restaurants`;

function scene(overrides: Partial<SankeySettings> = {}, text = input) {
  const settings = {...defaultSettings, ...overrides};
  return placeScene(prepareScene(parseDiagram(text), settings), settings);
}

describe('scene', () => {
  it('colors every node differently and blends flows between node colors', () => {
    const result = scene();
    expect(new Set(result.nodes.map((node) => node.fill)).size).toBe(result.nodes.length);
    expect(result.gradients.length).toBeGreaterThan(0);
    for (const link of result.links) {
      const id = /^url\(#(.+)\)$/.exec(link.paint)?.[1];
      expect(result.gradients.some((gradient) => gradient.id === id)).toBe(true);
    }
  });

  it('colors flows by one end only on request', () => {
    const result = scene({flowColorMode: 'source'});
    expect(result.gradients).toEqual([]);
    expect(result.links[0].paint).toBe(result.nodes[result.links[0].source].fill);
  });

  it('draws nodes in the ink color without node colors, but keeps colored flows', () => {
    const result = scene({nodeUseColors: false, flowColorMode: 'target'});
    expect(new Set(result.nodes.map((node) => node.fill))).toEqual(new Set([result.ink]));
    expect(result.links[0].paint).not.toBe(result.ink);
  });

  it('follows the canvas theme and transparency', () => {
    expect(scene().background).toBe('#ffffff');
    expect(scene({canvasTheme: 'dark'}).background).not.toBe('#ffffff');
    expect(scene({transparentBackground: true}).background).toBeNull();
  });

  it('keeps all labels inside the canvas for every placement', () => {
    for (const nodeTextPlacement of ['inside', 'outside', 'above'] as const) {
      const result = scene({nodeTextPlacement, canvasWidth: 900, canvasHeight: 500});
      for (const {label} of result.nodes) {
        const left =
          label.anchor === 'start'
            ? label.x
            : label.anchor === 'end'
              ? label.x - label.width
              : label.x - label.width / 2;
        expect(left).toBeGreaterThanOrEqual(0);
        expect(left + label.width).toBeLessThanOrEqual(900);
        expect(label.y).toBeGreaterThan(0);
        expect(label.y).toBeLessThan(500);
      }
    }
  });

  it('is deterministic and independent of the DOM', () => {
    expect(scene()).toEqual(scene());
  });

  it('shows no values with hidden numbers', () => {
    expect(scene({hideNumbers: true}).nodes.every((node) => node.label.value === '')).toBe(true);
  });
});

describe('focus and tooltips', () => {
  const result = scene();
  const index = (name: string) => result.nodes.findIndex((node) => node.name === name);

  it('emphasises a node with its flows and neighbours', () => {
    const focus = focusOn(result, {node: index('Budget')});
    expect(focus.links.size).toBe(3);
    expect([...focus.nodes].map((i) => result.nodes[i].name).toSorted()).toEqual([
      'Budget',
      'Food',
      'Rent',
      'Salary',
    ]);
  });

  it('emphasises a flow with its two nodes', () => {
    const focus = focusOn(result, {link: 0});
    expect(focus.links.size).toBe(1);
    expect(focus.nodes.size).toBe(2);
  });

  it('describes flows with their shares of the total and of the source', () => {
    const tooltip = describeTarget(result, {link: 1}, {...defaultSettings, suffix: ' €'});
    expect(tooltip.title).toBe('Budget → Rent');
    expect(tooltip.lines).toEqual(['1200 €', '40% of total', '70.6% of Budget']);
  });

  it('describes nodes, also when numbers are hidden in the diagram', () => {
    const tooltip = describeTarget(
      result,
      {node: index('Budget')},
      {...defaultSettings, hideNumbers: true},
    );
    expect(tooltip.title).toBe('Budget');
    expect(tooltip.lines[0]).toBe('3000');
  });
});
