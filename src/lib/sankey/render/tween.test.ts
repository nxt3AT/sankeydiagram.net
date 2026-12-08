import {describe, expect, it} from 'vitest';
import {parseDiagram} from '@/lib/sankey/parser';
import {placeScene, prepareScene} from '@/lib/sankey/render/scene';
import {createTween} from '@/lib/sankey/render/tween';
import {defaultSettings} from '@/lib/sankey/settings';

const scene = (text: string) =>
  placeScene(prepareScene(parseDiagram(text), defaultSettings), defaultSettings);
const node = (result: ReturnType<typeof scene>, name: string) =>
  result.nodes.find((candidate) => candidate.name === name)!;

describe('createTween', () => {
  const from = scene('a [10] b\nb [10] c');
  const to = scene('a [10] b\nb [10] c\nq [30] r');

  it('starts with the geometry of the old scene and ends on the new scene itself', () => {
    const tween = createTween(from, to);
    expect(tween(1)).toBe(to);
    const start = tween(0);
    expect(node(start, 'a').height).toBe(node(from, 'a').height);
    expect(start.links[0].path).toBe(from.links[0].path);
    const [before, middle, after] = [from, tween(0.5), to].map(
      (result) => node(result, 'a').height,
    );
    expect(middle).toBeGreaterThan(Math.min(before, after));
    expect(middle).toBeLessThan(Math.max(before, after));
  });

  it('matches nodes by name, whatever their index', () => {
    const reordered = scene('x [5] a\na [10] b\nb [10] c');
    const middle = createTween(from, reordered)(0);
    expect(middle.nodes.map((n) => n.name)).toEqual(reordered.nodes.map((n) => n.name));
    expect(node(middle, 'c').y).toBe(node(from, 'c').y);
  });

  it('shows what only exists in the new scene as it is there', () => {
    const grown = scene('a [10] b\nb [10] c\nc [10] d');
    const start = createTween(from, grown)(0);
    expect(node(start, 'd')).toBe(node(grown, 'd'));
    expect(start.links[2]).toBe(grown.links[2]);
  });

  it('moves a label that changes sides from where its text was', () => {
    const inside = placeScene(
      prepareScene(parseDiagram('a [10] b'), {...defaultSettings, nodeTextPlacement: 'inside'}),
      {...defaultSettings, nodeTextPlacement: 'inside'},
    );
    const outside = scene('a [10] b');
    const before = node(inside, 'b').label;
    const after = node(outside, 'b').label;
    expect([before.anchor, after.anchor]).toEqual(['end', 'start']);
    const start = node(createTween(inside, outside)(0), 'b').label;
    expect(start.anchor).toBe('start');
    expect(start.x).toBeCloseTo(before.x - before.width, 1);
  });

  it('pairs parallel links in order', () => {
    const before = scene('a [10] b [red]\na [20] b [blue]');
    const after = scene('a [10] b [red]\na [40] b [blue]');
    const start = createTween(before, after)(0);
    expect(start.links).toHaveLength(2);
    expect(start.links.map((link) => link.width)).toEqual(before.links.map((link) => link.width));
  });

  it('snaps a link whose path has another shape', () => {
    const forward = scene('a [10] b');
    const loop = scene('a [10] b\nb [5] a');
    const start = createTween(forward, loop)(0);
    expect(start.links[1]).toBe(loop.links[1]);
    expect(start.links[1].loop).toBe(true);
  });
});
