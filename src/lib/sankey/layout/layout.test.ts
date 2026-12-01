import {describe, expect, it} from 'vitest';
import {layoutSankey, placeLayout} from '@/lib/sankey/layout';
import {LOOP_TURN} from '@/lib/sankey/layout/path';
import type {LayoutOptions, PlacedLink, SankeyGraph, SankeyLayout} from '@/lib/sankey/layout';
import {examples} from '@/lib/sankey/examples';
import {parseDiagram} from '@/lib/sankey/parser';

const options: LayoutOptions = {
  width: 1200,
  height: 800,
  padding: {top: 30, right: 60, bottom: 30, left: 60},
  nodeWidth: 10,
  nodeGap: 30,
  sortByLine: false,
};

function layout(input: string, overrides: Partial<LayoutOptions> = {}) {
  return layoutSankey(parseDiagram(input).flows, {...options, ...overrides});
}

function graph(input: string, overrides: Partial<LayoutOptions> = {}) {
  return placeLayout(layout(input, overrides));
}

const EPSILON = 1e-6;

function pathPoints(path: string): [number, number][] {
  return [...path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((match) => [
    Number(match[1]),
    Number(match[2]),
  ]);
}

function randomFlows(count: number, nodes: number, seed = 1): string {
  let state = seed;
  const next = () => (state = (state * 48271) % 2147483647) / 2147483647;
  return Array.from({length: count}, () => {
    const from = Math.floor(next() * nodes);
    const to = from + 1 + Math.floor(next() * 4);
    return `n${from} [${1 + Math.floor(next() * 50)}] n${to}`;
  }).join('\n');
}

/** Flows between random nodes of neighboring (sometimes one apart) columns, `rows` nodes per column. */
function layeredFlows(count: number, columns: number, rows: number, seed = 1): string {
  let state = seed;
  const next = (below: number) =>
    Math.floor(((state = (state * 48271) % 2147483647) / 2147483647) * below);
  return Array.from({length: count}, () => {
    const from = next(columns - 2);
    const to = from + 1 + next(2);
    return `c${from}r${next(rows)} [${1 + next(50)}] c${to}r${next(rows)}`;
  }).join('\n');
}

const chain = (count: number) =>
  Array.from({length: count}, (_, i) => `n${i} [10] n${i + 1}`).join('\n');

const widthOf = (links: PlacedLink[]) => links.reduce((sum, link) => sum + link.width, 0);

/** Checks the invariants every layout has to satisfy, including links stacked flush on both sides. */
function expectConsistent(result: SankeyGraph, canvas = options) {
  const biggest = result.nodes.reduce((best, node) => (node.value > best.value ? node : best));
  const pixelsPerValue = biggest.height / biggest.value;

  const byColumn = Map.groupBy(result.nodes, (node) => node.column);
  for (const nodes of byColumn.values()) {
    const sorted = nodes.toSorted((a, b) => a.y - b.y);
    sorted.slice(1).forEach((node, i) => {
      expect(node.y).toBeGreaterThanOrEqual(sorted[i].y + sorted[i].height - EPSILON);
    });
  }

  for (const node of result.nodes) {
    expect(node.height).toBeGreaterThanOrEqual(node.value * pixelsPerValue - EPSILON);
    expect(node.y).toBeGreaterThanOrEqual(canvas.padding.top - EPSILON);
    expect(node.y + node.height).toBeLessThanOrEqual(
      canvas.height - canvas.padding.bottom + EPSILON,
    );
    expect(node.x).toBeGreaterThanOrEqual(canvas.padding.left - EPSILON);
    expect(node.x + canvas.nodeWidth).toBeLessThanOrEqual(
      canvas.width - canvas.padding.right + EPSILON,
    );

    for (const [side, total, slot] of [
      ['source', node.outflow, (link: PlacedLink) => link.sourceY],
      ['target', node.inflow, (link: PlacedLink) => link.targetY],
    ] as const) {
      const links = result.links
        .filter((link) => result.nodes[link[side]] === node)
        .toSorted((a, b) => slot(a) - slot(b));
      const loops = links.filter((link) => link.loop);
      const forward = links.filter((link) => !link.loop);
      // Ordinary links hang from the top of the bar, loops stand on its bottom.
      for (const [stack, top] of [
        [forward, node.y],
        [loops, node.y + node.height - widthOf(loops)],
      ] as const) {
        let expectedY = top;
        for (const link of stack) {
          expect(slot(link)).toBeCloseTo(expectedY, 6);
          expect(link.width).toBeCloseTo(link.value * pixelsPerValue, 6);
          expectedY += link.width;
        }
      }
      expect(widthOf(links)).toBeCloseTo(total * pixelsPerValue, 6);
    }
  }

  for (const link of result.links) {
    // Flows thinner than a pixel are drawn a pixel thick around the center of their slot.
    const slack = Math.max(0.1, (link.drawnWidth - link.width) / 2 + 0.1);
    for (const [x, y] of pathPoints(link.path)) {
      expect(x).toBeGreaterThanOrEqual(canvas.padding.left - 0.1);
      expect(x).toBeLessThanOrEqual(canvas.width - canvas.padding.right + 0.1);
      expect(y).toBeGreaterThanOrEqual(canvas.padding.top - slack);
      expect(y).toBeLessThanOrEqual(canvas.height - canvas.padding.bottom + slack);
    }
  }
}

const crossings = (result: SankeyGraph) => {
  const links = result.links.map((link) => [
    result.nodes[link.source].y,
    result.nodes[link.target].y,
  ]);
  return links.flatMap((first, i) =>
    links.slice(i + 1).filter((second) => (first[0] - second[0]) * (first[1] - second[1]) < 0),
  ).length;
};

/** Pairs of links that cross between two columns, long links counted at the columns they skip. */
function crossingCount(base: SankeyLayout, result: SankeyGraph): number {
  const lines = result.links.flatMap((link, i) => {
    if (link.loop) return [];
    const ys = [link.sourceY + link.width / 2, ...base.links[i].via.map((via) => via.y)];
    ys.push(link.targetY + link.width / 2);
    return [{first: base.nodes[link.source].column, ys}];
  });
  let count = 0;
  lines.forEach((a, i) => {
    for (const b of lines.slice(i + 1)) {
      const from = Math.max(a.first, b.first);
      const to = Math.min(a.first + a.ys.length, b.first + b.ys.length) - 1;
      for (let column = from; column < to; column++) {
        const before = a.ys[column - a.first] - b.ys[column - b.first];
        const after = a.ys[column + 1 - a.first] - b.ys[column + 1 - b.first];
        if (before * after < -EPSILON) count++;
      }
    }
  });
  return count;
}

describe('layoutSankey', () => {
  it('handles an empty diagram', () => {
    expect(layout('')).toEqual({nodes: [], links: [], nodeWidth: 10});
  });

  it('lays out a single flow', () => {
    const result = graph('a [10] b');
    expect(result.nodes.map((node) => node.column)).toEqual([0, 1]);
    expect(result.nodes[0].height).toBeCloseTo(result.nodes[1].height);
    expectConsistent(result);
  });

  it('uses one scale and keeps balanced nodes flush with their links', () => {
    const result = graph('a [30] b\na [10] c\nb [20] d\nb [10] e\nc [10] e');
    expectConsistent(result);
    const [a, b] = result.nodes;
    expect(a.height).toBeCloseTo((40 / 30) * b.height);
  });

  it('supports multiple roots and unbalanced nodes', () => {
    const result = graph('a [10] c\nb [5] c\nc [20] d\nd [3] e');
    expectConsistent(result);
    expect(result.nodes.find((node) => node.name === 'c')).toMatchObject({
      inflow: 15,
      outflow: 20,
      value: 20,
    });
  });

  it('moves a root next to the first node it feeds', () => {
    const result = graph('a [10] b\nb [10] c\nc [10] d\nbonus [5] d');
    const columns = Object.fromEntries(result.nodes.map((node) => [node.name, node.column]));
    expect(columns).toEqual({a: 0, b: 1, c: 2, d: 3, bonus: 2});
  });

  it('draws links that skip columns around the nodes in between', () => {
    const result = graph('a [10] b\nb [10] c\nc [10] d\na [10] d\nx [10] c');
    expectConsistent(result);
    const long = layout('a [10] b\nb [10] c\nc [10] d\na [10] d\nx [10] c').links[3];
    expect(long.via).toHaveLength(2);
    const nodes = result.nodes.filter((node) => node.column > 0 && node.column < 3);
    for (const point of long.via) {
      for (const node of nodes) {
        if (Math.abs(node.x + 5 - point.x) < 1) {
          expect(point.y < node.y || point.y > node.y + node.height).toBe(true);
        }
      }
    }
  });

  it('orders long links consistently on both ends', () => {
    const result = graph('a [10] z\na [10] m\nm [5] z\nb [10] z');
    expectConsistent(result);
  });

  it('terminates on cycles and routes back links below the nodes', () => {
    const input = 'a [10] b\nb [10] c\nc [4] a\nc [6] d';
    const result = graph(input);
    expectConsistent(result);
    const back = layout(input).links[2];
    expect(back.lane).toBeDefined();
    const lowestNode = Math.max(...result.nodes.map((node) => node.y + node.height));
    expect(back.lane! - back.width / 2).toBeGreaterThanOrEqual(lowestNode - EPSILON);
  });

  it('keeps the columns of a diagram with cycles apart on any canvas, with loops on the canvas', () => {
    const input = 'a [10] b\nb [10] c\nc [4] a';
    for (const [width, height] of [
      [1920, 1080],
      [1080, 1920],
      [800, 1600],
      [400, 5000],
      [200, 200],
      [200, 10000],
      [10000, 200],
      [10000, 10000],
    ]) {
      const base = layout(input, {width, height});
      const xs = base.nodes.map((node) => node.x);
      expect(xs[1] - xs[0], `${width}x${height}`).toBeGreaterThan(base.nodeWidth);
      expect(xs[2] - xs[1], `${width}x${height}`).toBeGreaterThan(base.nodeWidth);
      expect(xs[2] + base.nodeWidth).toBeLessThanOrEqual(width);
      const links = placeLayout(base).links;
      expect(links.map((link) => link.loop)).toEqual([false, false, true]);
      const points = pathPoints(links[2].path);
      const px = points.map(([x]) => x);
      const py = points.map(([, y]) => y);
      const half = links[2].width / 2;
      expect(Math.min(...px) - half).toBeGreaterThanOrEqual(-EPSILON);
      expect(Math.max(...px) + half).toBeLessThanOrEqual(width + EPSILON);
      expect(Math.max(...py) + half).toBeLessThanOrEqual(height + EPSILON);
    }
  });

  it('keeps the bars at their minimum height when the padding is larger than the canvas', () => {
    for (const [height, padding] of [
      [500, 240],
      [200, 60],
      [100, 400],
    ]) {
      const result = layout('a [1] b', {
        height,
        padding: {top: padding, right: 60, bottom: padding + 20, left: 60},
      });
      for (const node of result.nodes) {
        expect(node.height).toBeGreaterThanOrEqual(3);
        expect(node.y).toBeGreaterThanOrEqual(0);
        expect(node.y + node.height).toBeLessThanOrEqual(height);
      }
    }
  });

  it('terminates on a flow of equal size in both directions', () => {
    const result = graph('a [10] b\nb [10] a');
    expectConsistent(result);
  });

  it('terminates on tangled cycles and self-contained loops', () => {
    expectConsistent(graph('a [1] b\nb [1] c\nc [1] a\nb [1] a\nc [1] b\nd [1] d2\nd2 [1] d'));
  });

  it('leaves out flows without a value, and nodes that only have such flows', () => {
    const result = graph('a [0] b\na [5] c\nz [0] y\nc [0] d\nc [3] e');
    expectConsistent(result);
    expect(result.nodes.map((node) => node.name).toSorted()).toEqual(['a', 'c', 'e']);
    expect(result.links.map((link) => link.index)).toEqual([1, 4]);
  });

  it('lays out nothing when every flow is zero', () => {
    expect(layout('a [0] b\nb [0] a')).toEqual({nodes: [], links: [], nodeWidth: 10});
  });

  it('keeps tiny nodes visible and inside the canvas', () => {
    const result = graph('Big [100000] x\nBig [1] y');
    const tiny = result.nodes.find((node) => node.name === 'y')!;
    expect(tiny.height).toBeGreaterThanOrEqual(3);
    for (const node of result.nodes) {
      expect(node.y).toBeGreaterThanOrEqual(options.padding.top - EPSILON);
      expect(node.y + node.height).toBeLessThanOrEqual(
        options.height - options.padding.bottom + EPSILON,
      );
    }
  });

  it('copes with canvases smaller than the paddings', () => {
    const result = graph('a [10] b\nb [5] c', {width: 50, height: 40});
    for (const node of result.nodes) {
      expect(
        Number.isFinite(node.x) && Number.isFinite(node.y) && Number.isFinite(node.height),
      ).toBe(true);
    }
  });

  it('is deterministic', () => {
    const input = randomFlows(80, 12);
    expect(layout(input)).toEqual(layout(input));
  });

  it('handles 300+ flows with the invariants intact', () => {
    const result = graph(randomFlows(320, 40, 3), {width: 2400, height: 1600});
    expectConsistent(result, {...options, width: 2400, height: 1600});
    expect(result.links).toHaveLength(320);
  });

  it('keeps every bar inside the canvas with many nodes and loops', () => {
    const state = {seed: 7};
    const next = () => (state.seed = (state.seed * 48271) % 2147483647) / 2147483647;
    const input = Array.from({length: 300}, () => {
      return `n${Math.floor(next() * 60)} [${1 + Math.floor(next() * 50)}] n${Math.floor(next() * 60)}`;
    }).join('\n');
    expectConsistent(graph(input), options);
    const wide = Array.from({length: 300}, (_, i) => `src [${1 + (i % 7)}] t${i}`).join('\n');
    expectConsistent(graph(wide), options);
  });

  it('keeps crowded columns inside the canvas by shrinking gaps', () => {
    const input = Array.from({length: 60}, (_, i) => `src [1] t${i}`).join('\n');
    expectConsistent(graph(input, {height: 400}), {...options, height: 400});
  });

  it('reduces crossings compared to input order', () => {
    const input = 'x [1] t2\ns1 [1] t1\ns2 [1] t2';
    expect(crossings(graph(input))).toBe(0);
    expect(crossings(graph(input, {sortByLine: true}))).toBeGreaterThan(0);
  });

  it('never crosses links more often than input order does', () => {
    const inputs = [
      ...examples.map(({id, input}) => ({id, input})),
      ...[1, 2, 3, 4, 5].map((seed) => ({id: `random ${seed}`, input: randomFlows(80, 15, seed)})),
    ];
    for (const {id, input} of inputs) {
      const ordered = layout(input);
      const inInputOrder = layout(input, {sortByLine: true});
      expect(crossingCount(ordered, placeLayout(ordered)), id).toBeLessThanOrEqual(
        crossingCount(inInputOrder, placeLayout(inInputOrder)),
      );
    }
  });

  it('finds the crossing-free order when there is one, however the input is shuffled', () => {
    const rows = Array.from({length: 12}, (_, i) => i);
    const shuffled = (seed: number) =>
      rows.toSorted((a, b) => ((a * seed + 7) % 13) - ((b * seed + 7) % 13));
    const input = [
      ...shuffled(5).map((i) => `a${i} [${1 + (i % 4)}] b${i}`),
      ...shuffled(7).map((i) => `b${i} [${1 + (i % 4)}] c${i}`),
    ].join('\n');
    const result = layout(input);
    expect(crossingCount(result, placeLayout(result))).toBe(0);
    const inInputOrder = layout(input, {sortByLine: true});
    expect(crossingCount(inInputOrder, placeLayout(inInputOrder))).toBeGreaterThan(0);
  });

  it('lays out 1000 flows over 8 columns within a generous time budget', () => {
    const input = layeredFlows(1000, 8, 25, 9);
    const started = performance.now();
    const result = layout(input, {width: 2400, height: 1600});
    placeLayout(result);
    expect(performance.now() - started).toBeLessThan(5000);
  });

  it('keeps strict input order per column with sortByLine', () => {
    const result = graph('z [5] q\ny [5] p\nx [5] o\nw [5] n', {sortByLine: true});
    const column = (index: number) =>
      result.nodes
        .filter((node) => node.column === index)
        .toSorted((a, b) => a.y - b.y)
        .map((node) => node.name);
    expect(column(0)).toEqual(['z', 'y', 'x', 'w']);
    expect(column(1)).toEqual(['q', 'p', 'o', 'n']);
  });

  it('keeps strict input order with long links in the mix', () => {
    const result = graph('a [5] b\nb [5] c\nc [5] d\na [2] d\ne [3] d', {sortByLine: true});
    expectConsistent(result);
    const last = result.nodes.filter((node) => node.column === 3).toSorted((a, b) => a.y - b.y);
    expect(last.map((node) => node.name)).toEqual(['d']);
  });
});

const slotOf = (result: SankeyGraph, target: string) =>
  result.links.find((link) => result.nodes[link.target].name === target)!.sourceY;

describe('placeLayout', () => {
  const input = 'a [10] b\na [5] c\nb [8] d\nc [5] d';

  it('leaves the layout alone without overrides', () => {
    const base = layout(input);
    expect(placeLayout(base).nodes).toEqual(base.nodes);
  });

  it('moves a node to its manual position and attaches its links there', () => {
    const base = layout(input);
    const before = placeLayout(base);
    const after = placeLayout(base, {b: {x: 500, y: 600}});

    const moved = after.nodes.find((node) => node.name === 'b')!;
    expect(moved).toMatchObject({x: 500, y: 600});
    expect(after.nodes.find((node) => node.name === 'a')).toEqual(
      before.nodes.find((node) => node.name === 'a'),
    );

    const incoming = after.links.find((link) => after.nodes[link.target].name === 'b')!;
    const outgoing = after.links.find((link) => after.nodes[link.source].name === 'b')!;
    expect(incoming.targetY).toBeCloseTo(600);
    expect(outgoing.sourceY).toBeCloseTo(600);
    const endOfIncoming = pathPoints(incoming.path).reduce((best, point) =>
      point[0] > best[0] ? point : best,
    );
    expect(endOfIncoming[0]).toBeCloseTo(500, 0);
  });

  it('restacks links in the order of where they lead to', () => {
    const base = layout('s [5] x\ns [5] y');
    const [x, y] = ['x', 'y'].map((name) =>
      placeLayout(base).nodes.find((node) => node.name === name)!,
    );

    const swapped = placeLayout(base, {x: {x: x.x, y: y.y + 100}, y: {x: y.x, y: x.y}});
    expect(slotOf(swapped, 'y')).toBeLessThan(slotOf(swapped, 'x'));
    const normal = placeLayout(base);
    expect(slotOf(normal, 'x') < slotOf(normal, 'y')).toBe(x.y < y.y);
  });

  it('ignores positions of nodes that do not exist', () => {
    const base = layout(input);
    expect(placeLayout(base, {gone: {x: 1, y: 1}, constructor: {x: 1, y: 1}}).nodes).toEqual(
      base.nodes,
    );
  });
});

const edges = (path: string) => pathPoints(path).map(([x, y]) => `${x},${y}`);

const heightOf = (path: string) => {
  const ys = pathPoints(path).map(([, y]) => y);
  return Math.max(...ys) - Math.min(...ys);
};

describe('link paths', () => {
  it('is a compact closed outline', () => {
    const link = graph('a [10] b').links[0];
    expect(link.loop).toBe(false);
    expect(link.path.length).toBeLessThan(200);
    expect(link.path).toMatch(/^M[\d.,-]+(C[\d., -]+)+L[\d.,-]+(C[\d., -]+)+Z$/);
  });

  it('leaves and enters nodes horizontally, flush with the link slot', () => {
    const base = layout('a [10] b\na [10] c');
    const link = placeLayout(base, {b: {x: 900, y: 700}}).links[0];
    const points = pathPoints(link.path);
    expect(points[0][1]).toBeCloseTo(link.sourceY, 0);
    expect(points[1][1]).toBeCloseTo(points[0][1], 0);
    expect(points[0][0]).toBeCloseTo(base.nodes[link.source].x + base.nodeWidth, 0);
  });

  it('tiles sibling ribbons exactly, however steep they are', () => {
    const base = layout('a [4] b\na [6] b\na [2] c');
    const result = placeLayout(base, {b: {x: base.nodes[1].x, y: 750}});
    const [first, second] = result.links;
    const [upper, lower] = [first, second].toSorted((a, b) => a.sourceY - b.sourceY);
    expect(upper.sourceY + upper.width).toBeCloseTo(lower.sourceY, 6);
    expect(upper.targetY + upper.width).toBeCloseTo(lower.targetY, 6);
    const lowerEdgeOfUpper = new Set(edges(upper.path).slice(-4));
    const upperEdgeOfLower = edges(lower.path).slice(0, 4);
    expect(upperEdgeOfLower.filter((point) => lowerEdgeOfUpper.has(point)).length).toBeGreaterThan(
      0,
    );
    expect(heightOf(result.links[0].path)).toBeGreaterThan(400);
  });

  it('keeps the thickness of a ribbon at its slot size on both ends, however steep it is', () => {
    const base = layout('a [10] b');
    const steep = placeLayout(base, {b: {x: base.nodes[1].x, y: 700}}).links[0];
    const [topStart, , , topEnd, bottomEnd, , , bottomStart] = pathPoints(steep.path);
    expect(bottomStart[1] - topStart[1]).toBeCloseTo(steep.width, 0);
    expect(bottomEnd[1] - topEnd[1]).toBeCloseTo(steep.width, 0);
  });

  it('draws tiny flows at least a pixel thick but keeps the layout proportional', () => {
    const base = layout('Big [100000] x\nBig [1] y');
    const tiny = placeLayout(base).links[1];
    expect(tiny.width).toBeLessThan(0.1);
    expect(tiny.drawnWidth).toBe(1);
    expect(heightOf(tiny.path)).toBeGreaterThanOrEqual(1);
  });

  it('draws links against the flow as loops below the nodes', () => {
    const result = graph('a [10] b\nb [10] c\nc [4] a\nc [6] d');
    const loops = result.links.filter((link) => link.loop);
    expect(loops).toHaveLength(1);
    expect(loops[0].path).not.toContain('NaN');
  });

  it('turns the innermost loop of the lowest node in a half circle, however thin it is', () => {
    for (const input of ['a [5] b\nb [2] a\nb [3] c', 'a [1000] b\nb [5] a\nb [995] c']) {
      const base = layout(input);
      const loop = base.links[1];
      const inner = loop.reach! - loop.width / 2;
      const bottom = Math.max(...base.nodes.map((node) => node.y + node.height));
      expect(inner).toBeCloseTo(LOOP_TURN, 6);
      expect(loop.lane! - loop.width / 2 - bottom).toBeCloseTo(2 * inner, 6);
      // Without a straight piece before or between the two quarter turns.
      const [start, run, , , , down] = pathPoints(placeLayout(base).links[1].path);
      expect(run[0]).toBeCloseTo(start[0], 1);
      expect(down[1]).toBeCloseTo(start[1] + loop.reach!, 1);
    }
  });

  it('counts a loop passing the nodes below its own as their overhang too, on both ends', () => {
    const base = layout('s [4] a\ns [6] e\na [4] b\nb [4] c\nb [6] d\nc [4] a', {sortByLine: true});
    const node = (name: string) => base.nodes.find((candidate) => candidate.name === name)!;
    const [a, c, d, e, s] = ['a', 'c', 'd', 'e', 's'].map(node);
    expect(d.y).toBeGreaterThan(c.y);
    expect(e.y).toBeGreaterThan(a.y);
    expect(c.overhang.right).toBeGreaterThan(0);
    expect(d.overhang).toEqual({left: 0, right: c.overhang.right});
    expect(e.overhang).toEqual({left: a.overhang.left, right: 0});
    expect(s.overhang).toEqual({left: 0, right: 0});
  });

  it('attaches loops to the bottom of their nodes, also where the links do not fill the bar', () => {
    const result = graph('a [10] b\nb [5] c\nb [5] a');
    const [a, b] = result.nodes;
    const loop = result.links[2];
    expect(loop.loop).toBe(true);
    expect(loop.targetY + loop.width).toBeCloseTo(a.y + a.height, 6);
    expect(loop.sourceY + loop.width).toBeCloseTo(b.y + b.height, 6);
    expect(result.links[0].sourceY).toBeCloseTo(a.y, 6);
  });

  it('nests loops so that the one reaching over fewer columns runs closer to the nodes', () => {
    const base = layout('a [5] b\nb [5] c\nc [5] d\nd [2] c\nd [3] a');
    const lane = (source: string) =>
      base.links.find((link) => base.nodes[link.source].name === source && link.lane)?.lane;
    const [short, long] = [base.links[3], base.links[4]].map((link) => link.lane!);
    expect(short).toBeLessThan(long);
    expect(lane('d')).toBeDefined();
  });

  it('orders the slots of nested loops so that they never cross: the outer loop takes the upper slot', () => {
    const base = layout('a [5] b\nb [5] c\nc [5] d\nd [2] c\nd [3] a');
    const result = placeLayout(base);
    const [short, long] = [result.links[3], result.links[4]];
    expect(short.loop && long.loop).toBe(true);
    expect(long.sourceY).toBeLessThan(short.sourceY);
    const innerReach = base.links[3].reach!;
    expect(base.links[4].reach!).toBeGreaterThan(innerReach + base.links[3].width);
  });

  it('rounds the corners of loops with their own thickness plus the turn, however far out they run', () => {
    const base = layout('a [5] b\nb [5] c\nc [5] d\nd [3] c\nd [4] b\nd [5] a');
    const result = placeLayout(base);
    base.links.forEach((link, i) => {
      if (link.reach === undefined) return;
      const [start, run] = pathPoints(result.links[i].path);
      const radius = link.reach - (run[0] - start[0]);
      expect(radius).toBeLessThanOrEqual(link.width + LOOP_TURN + 0.01);
      expect(radius).toBeGreaterThan(0);
    });
    const outer = base.links.filter((link) => link.reach !== undefined).map((link) => link.reach!);
    expect(Math.max(...outer)).toBeGreaterThan(Math.min(...outer));
  });

  it('turns a link into a loop when its target is dragged behind its source', () => {
    const base = layout('a [10] b');
    const moved = placeLayout(base, {b: {x: base.nodes[0].x - 80, y: 300}}).links[0];
    expect(moved.loop).toBe(true);
    expect(moved.path).not.toContain('NaN');
  });

  it('never takes a link for a loop because the columns are closer than a node is wide', () => {
    for (const [count, width, nodeWidth] of [
      [100, 960, 10],
      [20, 400, 20],
    ]) {
      const base = layout(chain(count), {width, nodeWidth});
      expect(base.nodes[1].x - base.nodes[0].x).toBeLessThanOrEqual(nodeWidth);
      expect(placeLayout(base).links.every((link) => !link.loop)).toBe(true);
    }
  });

  it('turns a link of a tight chain into a loop only once its target is dragged left of its source', () => {
    const base = layout(`n0 [10] n1\nn1 [10] n2`, {
      nodeWidth: 100,
      width: 150,
      padding: {top: 0, right: 0, bottom: 0, left: 0},
    });
    const [source, target] = base.nodes;
    const drag = (x: number) => placeLayout(base, {n1: {x, y: target.y}}).links[0].loop;
    expect(target.x - source.x).toBeLessThan(base.nodeWidth);
    expect(drag(target.x)).toBe(false);
    expect(drag(source.x + (target.x - source.x) / 2 + 1)).toBe(false);
    expect(drag(source.x)).toBe(true);
    expect(drag(source.x - 30)).toBe(true);
  });

  it('moves the waypoints of links that skip columns along with a dragged end', () => {
    const input = 'a [10] b\nb [10] c\nc [10] d\na [10] d\nx [10] c';
    const base = layout(input);
    const long = base.links[3];
    const [a, d] = [base.nodes[0], base.nodes[3]];
    const shift = 300;
    const moved = placeLayout(base, {d: {x: d.x, y: d.y + shift}}).links[3];
    const [via] = long.via;
    const t = (via.x - a.x - base.nodeWidth) / (d.x - a.x - base.nodeWidth);
    const expected = via.y + shift * t;
    const window = 0.45 * (via.x - a.x - base.nodeWidth);
    const gaps = pathPoints(moved.path)
      .filter(([x]) => Math.abs(x - via.x) < window)
      .map(([, y]) => Math.abs(y - expected));
    expect(Math.min(...gaps)).toBeLessThan(long.width);
  });
});
