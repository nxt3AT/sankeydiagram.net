import {describe, expect, it} from 'vitest';
import {parseDiagram} from '@/lib/sankey/parser';
import {focusOn} from '@/lib/sankey/render/focus';
import {placeScene, prepareScene} from '@/lib/sankey/render/scene';
import {describeTarget} from '@/lib/sankey/render/tooltip';
import {examples} from '@/lib/sankey/examples';
import type {Scene} from '@/lib/sankey/render/scene';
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
      expect(typeof link.paint === 'object' && result.gradients[link.paint.gradient]).toBeTruthy();
    }
  });

  it('gives different color pairs different gradients, even when their digits concatenate alike', () => {
    const result = scene(
      {},
      'p [1] a [#abc]\nr [1] b [#def123]\na [1] b\nq [1] x [#abcdef]\ns [1] y [#123]\nx [1] y',
    );
    const used = result.links.flatMap((link) =>
      typeof link.paint === 'object' ? [link.paint.gradient] : [],
    );
    expect(new Set(used).size).toBe(result.gradients.length);
    expect(result.gradients.map((gradient) => gradient.stops[0])).toEqual(['#abc', '#abcdef']);
  });

  it('runs the gradient of a loop from right to left, so it leaves its source in the source color', () => {
    const result = scene({}, 'a [10] b\nb [5] a');
    const [forward, loop] = result.links.map((link) =>
      typeof link.paint === 'object' ? result.gradients[link.paint.gradient].stops : [],
    );
    expect(result.links[1].loop).toBe(true);
    expect(forward[0]).toBe(result.nodes[0].fill);
    expect(loop.at(-1)).toBe(result.nodes[1].fill);
    expect(loop[0]).not.toBe(result.nodes[0].fill);
  });

  it('shares a gradient between flows with the same colors', () => {
    const result = scene(
      {flowColorBasedOnFirstWord: true},
      'alpha 1 [1] beta 1\nalpha 2 [2] beta 2',
    );
    expect(result.gradients).toHaveLength(1);
    expect(result.links).toHaveLength(2);
    expect(result.links[0].paint).toEqual(result.links[1].paint);
  });

  it('merges repeated flows with the same endpoints and color into a single ribbon', () => {
    const result = scene(
      {},
      `Income [16000] Rent
${'Rent [800] Landlord\n'.repeat(8)}Rent [2] Landlord [red]
Rent [3] Landlord [#f00]
Rent [5] Landlord [#ff0000ff]
Rent [4] Landlord [blue]
Landlord [1] Rent`,
    );
    expect(result.links.map((link) => link.value)).toEqual([16000, 6400, 10, 4, 1]);
  });

  it('colors flows by one end only on request', () => {
    const result = scene({flowColorMode: 'source'});
    expect(result.gradients).toEqual([]);
    expect(result.links[0].paint).toBe(result.nodes[result.links[0].source].fill);
    expect(result.links[0].source).toBe(0);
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

  it('is deterministic: no hidden state in colors, labels or text measuring', () => {
    expect(scene()).toEqual(scene());
  });

  it('shows no values with hidden numbers', () => {
    expect(scene({hideNumbers: true}).nodes.every((node) => node.label.value === '')).toBe(true);
  });
});

const rounded = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;
const lowest = (result: Scene) => Math.max(...result.nodes.map((node) => node.y + node.height));

function labelBox({label}: Scene['nodes'][number], {lineHeight}: Scene) {
  const left =
    label.anchor === 'start'
      ? label.x
      : label.anchor === 'end'
        ? label.x - label.width
        : label.x - label.width / 2;
  return {
    left,
    right: left + label.width,
    lines: label.lines.length,
    height: label.lines.length * lineHeight,
  };
}

describe('label layout', () => {
  const budget = examples.find((example) => example.id === 'budget')!.input;
  const leaves = `Source [240] Hub\n${Array.from({length: 24}, (_, i) => `Hub [10] Leaf number ${i + 1}`).join('\n')}`;

  it('keeps a margin to the canvas edges for the outermost labels, like the other canvas sizes', () => {
    for (const size of [{}, {canvasWidth: 1080, canvasHeight: 1920}, {fontSize: 32}]) {
      const result = scene(size, budget);
      for (const node of result.nodes) {
        const {left, right} = labelBox(node, result);
        expect(left).toBeGreaterThanOrEqual(16 - 0.01);
        expect(right).toBeLessThanOrEqual(result.width - 16 + 0.01);
      }
    }
  });

  it('never lets a label run across its own node, even for one unbreakable word', () => {
    const text =
      'Source [100] Hub\nHub [60] Short\nHub [40] Supercalifragilisticexpialidocious_unbreakable_identifier_1234567890';
    for (const placement of ['outside', 'inside'] as const) {
      for (const size of [
        {},
        {canvasWidth: 640, canvasHeight: 400, fontSize: 12},
        {fontSize: 40},
      ]) {
        const result = scene({nodeTextPlacement: placement, ...size}, text);
        for (const node of result.nodes) {
          const {left, right} = labelBox(node, result);
          expect(left >= node.x + node.width || right <= node.x).toBe(true);
        }
      }
    }
  });

  it('keeps the labels of the last column on one line when they fit, on landscape and portrait canvases', () => {
    for (const [text, size] of [
      [budget, {}],
      [budget, {canvasWidth: 1080, canvasHeight: 1920}],
      [leaves, {}],
    ] as const) {
      const result = scene(size, text);
      const lastColumn = Math.max(...result.nodes.map((node) => node.x));
      for (const node of result.nodes.filter((n) => n.x === lastColumn)) {
        expect(node.label.lines, node.name).toHaveLength(1);
      }
    }
  });

  it('never lets labels overlap when there is room, even when some wrap', () => {
    const result = scene(
      {canvasWidth: 1000, canvasHeight: 1100},
      `${leaves}\nHub [10] A very long name that has to wrap onto lines`,
    );
    const boxes = result.nodes.map((node) =>
      Object.assign(labelBox(node, result), {
        top: node.label.y - result.fontSize * 0.35 - result.lineHeight / 2,
      }),
    );
    boxes.forEach((a, i) => {
      for (const b of boxes.slice(i + 1)) {
        const apart =
          a.right <= b.left ||
          b.right <= a.left ||
          a.top + a.height <= b.top + 0.01 ||
          b.top + b.height <= a.top + 0.01;
        expect(apart).toBe(true);
      }
    });
  });

  it('keeps nodes and labels on the canvas at huge font sizes and on tiny canvases', () => {
    for (const size of [{fontSize: 80}, {canvasWidth: 100, canvasHeight: 100, fontSize: 6}]) {
      const result = scene(size, budget);
      for (const node of result.nodes) {
        expect(node.y).toBeGreaterThanOrEqual(0);
        expect(node.y + node.height).toBeLessThanOrEqual(result.height);
        const {height} = labelBox(node, result);
        const center =
          node.label.y -
          result.fontSize * 0.35 +
          ((node.label.lines.length - 1) * result.lineHeight) / 2;
        expect(center - height / 2).toBeGreaterThanOrEqual(-0.01);
        expect(center + height / 2).toBeLessThanOrEqual(result.height + 0.01);
      }
    }
  });

  it('keeps bars at their minimum height when the padding would take the whole canvas', () => {
    for (const size of [
      {canvasWidth: 1920, canvasHeight: 500, fontSize: 200},
      {canvasWidth: 1920, canvasHeight: 400, fontSize: 200},
      {canvasWidth: 200, canvasHeight: 200, fontSize: 40},
    ]) {
      for (const nodeTextPlacement of ['outside', 'above'] as const) {
        const result = scene({...size, nodeTextPlacement}, 'a [1] b');
        for (const node of result.nodes) {
          expect(node.height).toBeGreaterThanOrEqual(3);
          expect(node.y).toBeGreaterThanOrEqual(0);
          expect(node.y + node.height).toBeLessThanOrEqual(result.height);
        }
      }
    }
  });

  it('draws finite paths when the labels leave the columns no width at all', () => {
    const result = scene(
      {canvasWidth: 200, canvasHeight: 200, fontSize: 60, nodeWidth: 0},
      'a [5] b\nb [5] c',
    );
    expect(result.links).toHaveLength(2);
    for (const link of result.links) expect(link.path).not.toMatch(/NaN|Infinity/);
  });

  it('keeps labels above their nodes within the canvas margins, also on tiny canvases and for dragged nodes', () => {
    const income = examples.find((example) => example.id === 'income-statement')!.input;
    const settings = {
      ...defaultSettings,
      nodeTextPlacement: 'above',
      canvasWidth: 200,
      canvasHeight: 200,
    } as const;
    const prepared = prepareScene(parseDiagram(income), settings);
    const dragged = Object.fromEntries(
      prepared.layout.nodes.flatMap((node, i) => (i < 2 ? [[node.name, {x: 200, y: 100}]] : [])),
    );
    for (const positions of [{}, dragged]) {
      const result = placeScene(prepared, settings, positions);
      for (const node of result.nodes) {
        const {left, right} = labelBox(node, result);
        expect(left).toBeGreaterThanOrEqual(16 - 0.01);
        expect(right).toBeLessThanOrEqual(result.width - 16 + 0.01);
      }
    }
  });

  it('puts the label of a node with loops on its free side, right next to the node', () => {
    const result = scene({}, 'a [10] b\nb [10] c\nc [10] d\nd [4] b\nd [6] e\ne [6] f');
    const b = result.nodes.find((node) => node.name === 'b')!;
    const {left, right} = labelBox(b, result);
    const distance = Math.min(Math.abs(left - (b.x + b.width)), Math.abs(b.x - right));
    expect(distance).toBeLessThan(2 * 9 + 1);
  });
});

describe('scene details', () => {
  it('leaves out flows without a value and their nodes', () => {
    const result = scene({}, 'a [10] b\nb [0] c\nb [4] d');
    expect(result.nodes.map((node) => node.name).toSorted()).toEqual(['a', 'b', 'd']);
    expect(result.links.map((link) => link.value)).toEqual([10, 4]);
    expect(scene({}, 'a [0] b').nodes).toEqual([]);
  });

  it('refers to the nodes of a link by index', () => {
    const result = scene({}, 'a [1] b\nc [2] a');
    for (const link of result.links) {
      expect(result.nodes[link.source].name).toBe(link.value === 1 ? 'a' : 'c');
      expect(result.nodes[link.target].name).toBe(link.value === 1 ? 'b' : 'a');
    }
  });

  it('rounds coordinates to two decimals', () => {
    const result = scene({canvasWidth: 1237, canvasHeight: 811}, 'a [3] b\na [7] c\nb [1] d');
    for (const node of result.nodes) {
      for (const value of [node.x, node.y, node.height, node.label.x, node.label.y]) {
        expect(rounded(value), String(value)).toBe(true);
      }
    }
    for (const link of result.links) expect(link.path).not.toMatch(/\.\d{3}/);
  });

  it('owns the room of the watermark', () => {
    const shown = scene();
    const hidden = scene({disableWatermark: true});
    expect(shown.watermark?.y).toBeGreaterThan(shown.height - 20);
    expect(shown.watermark?.y).toBeLessThan(shown.height);
    expect(hidden.watermark).toBeNull();
    expect(lowest(shown)).toBeLessThan(lowest(hidden));
    expect(lowest(shown)).toBeLessThan(shown.watermark!.y - 13);
  });

  it('draws values in a slightly transparent ink, on any canvas', () => {
    for (const canvasTheme of ['light', 'dark'] as const) {
      const result = scene({canvasTheme});
      expect(result.muted.startsWith(result.ink)).toBe(true);
      expect(result.muted).toHaveLength(result.ink.length + 2);
    }
  });
});

describe('focus and tooltips', () => {
  const result = scene();
  const index = (name: string) => result.nodes.findIndex((node) => node.name === name);

  it('emphasises a node with its flows and neighbors', () => {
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
    const tooltip = describeTarget(result, focusOn(result, {link: 1}), {
      ...defaultSettings,
      suffix: ' €',
    });
    expect(tooltip.title).toBe('Budget → Rent');
    expect(tooltip.lines).toEqual(['1200 €', '40% of total', '70.6% of Budget']);
  });

  it('draws a repeated flow as one ribbon and describes its combined amount', () => {
    const text = `Income [16000] Rent\n${'Rent [800] Landlord\n'.repeat(8)}`;
    const repeated = scene({}, text);

    expect(repeated.links).toHaveLength(2);
    const focus = focusOn(repeated, {link: 1});
    expect([...focus.links]).toEqual([1]);
    expect(describeTarget(repeated, focus, {...defaultSettings, separators: true})).toEqual({
      title: 'Rent → Landlord',
      lines: ['6,400', '40% of total', '100% of Rent'],
    });
  });

  it('keeps differently colored flows and flows with other endpoints independently hoverable', () => {
    const colored = scene(
      {},
      `Income [10] Rent
Rent [2] Landlord [red]
Rent [3] Landlord [#f00]
Rent [4] Landlord [blue]
Landlord [1] Rent [red]
Rent [1] Savings [red]`,
    );

    expect(colored.links.map((link) => link.value)).toEqual([10, 5, 4, 1, 1]);
    for (const [link, expected] of [
      [1, '5'],
      [2, '4'],
      [3, '1'],
      [4, '1'],
    ] as const) {
      const focus = focusOn(colored, {link});
      expect([...focus.links]).toEqual([link]);
      expect(describeTarget(colored, focus, defaultSettings).lines[0]).toBe(expected);
    }
  });

  it('combines separate flows that resolve to the same paint in hover focus and tooltips', () => {
    const matched = scene(
      {flowColorMode: 'target'},
      `Landlord [#ff0000]
Income [10] Rent
Rent [2] Landlord
Rent [3] Landlord [red]`,
    );

    expect(matched.links).toHaveLength(3);
    const focus = focusOn(matched, {link: 1});
    expect([...focus.links]).toEqual([1, 2]);
    expect(describeTarget(matched, focus, defaultSettings)).toEqual({
      title: 'Rent → Landlord',
      lines: ['5', '50% of total', '100% of Rent'],
    });
  });

  it('describes nodes, also when numbers are hidden in the diagram', () => {
    const tooltip = describeTarget(result, focusOn(result, {node: index('Budget')}), {
      ...defaultSettings,
      hideNumbers: true,
    });
    expect(tooltip.title).toBe('Budget');
    expect(tooltip.lines[0]).toBe('3000');
  });
});
