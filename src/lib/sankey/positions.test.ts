import {describe, expect, it} from 'vitest';
import {sanitizePositions} from '@/lib/sankey/positions';
import {buildShareUrl, readShareUrl} from '@/lib/sankey/share-link';

describe('sanitizePositions', () => {
  it('keeps well-formed entries only', () => {
    expect(
      sanitizePositions({a: {x: 1, y: 2}, b: {x: '1', y: 2}, c: {x: Infinity, y: 0}, d: 5}),
    ).toEqual({a: {x: 1, y: 2}});
  });

  it('keeps a node named __proto__', () => {
    const positions = sanitizePositions(
      JSON.parse('{"__proto__":{"x":1,"y":2},"a":{"x":1,"y":1}}'),
    );
    expect(Object.keys(positions).toSorted()).toEqual(['__proto__', 'a']);
    expect(positions['__proto__']).toEqual({x: 1, y: 2});
  });

  it('round-trips such a node through a share link', () => {
    const nodePositions = sanitizePositions(JSON.parse('{"__proto__":{"x":3,"y":4}}'));
    const shared = readShareUrl(buildShareUrl('a [1] b', {}, nodePositions).slice(2));
    expect(Object.keys(shared?.nodePositions ?? {})).toEqual(['__proto__']);
  });
});
