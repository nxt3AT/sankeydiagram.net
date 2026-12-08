import type {Scene, SceneLink, SceneNode} from '@/lib/sankey/render/scene';

const NUMBER = /-?\d+(?:\.\d+)?/g;

const round = (value: number) => Math.round(value * 100) / 100;
const lerp = (a: number, b: number, t: number) => round(a + (b - a) * t);

/** Where the text of a label starts, whichever side it is anchored on. */
function leftOf({x, width, anchor}: SceneNode['label']) {
  if (anchor === 'start') return x;
  return anchor === 'end' ? x - width : x - width / 2;
}

/** Matches the links of `scene` by their end nodes and, for parallel flows, by their order. */
function linksByKey(scene: Scene) {
  const seen = new Map<string, number>();
  const byKey = new Map<string, SceneLink>();
  const keys = scene.links.map((link) => {
    const pair = `${scene.nodes[link.source].name}\n${scene.nodes[link.target].name}`;
    const occurrence = seen.get(pair) ?? 0;
    seen.set(pair, occurrence + 1);
    return `${pair}\n${occurrence}`;
  });
  scene.links.forEach((link, i) => byKey.set(keys[i], link));
  return {keys, byKey};
}

/** Tweens `from.path` into `to.path` when both have the same commands, else returns null. */
function pathTween(from: SceneLink, to: SceneLink): ((t: number) => string) | null {
  if (from.loop !== to.loop) return null;
  const parts = to.path.split(NUMBER);
  if (from.path.split(NUMBER).join('#') !== parts.join('#')) return null;
  const a = from.path.match(NUMBER)!.map(Number);
  const b = to.path.match(NUMBER)!.map(Number);
  return (t) => parts.reduce((path, part, i) => path + lerp(a[i - 1], b[i - 1], t) + part);
}

/**
 * Prepares the in-between scenes from `from` to `to`: `t = 0` has the geometry of `from`, `t = 1`
 * is `to` itself. Only geometry moves; everything else, indexes included, is that of `to`, and
 * what has no counterpart in `from` (or a different shape) is shown as in `to` throughout.
 */
export function createTween(from: Scene, to: Scene): (t: number) => Scene {
  const fromNodes = new Map(from.nodes.map((node) => [node.name, node]));
  const nodeTweens = to.nodes.map((node) => {
    const start = fromNodes.get(node.name);
    if (!start) return null;
    // A label may change sides, so its left edge is what moves; the text is that of `to` all along.
    const anchorOffset = node.label.x - leftOf(node.label);
    return (t: number): SceneNode => ({
      ...node,
      x: lerp(start.x, node.x, t),
      y: lerp(start.y, node.y, t),
      width: lerp(start.width, node.width, t),
      height: lerp(start.height, node.height, t),
      label: {
        ...node.label,
        x: lerp(leftOf(start.label) + anchorOffset, node.label.x, t),
        y: lerp(start.label.y, node.label.y, t),
      },
    });
  });

  const earlier = linksByKey(from).byKey;
  const linkTweens = linksByKey(to).keys.map((key, i) => {
    const link = to.links[i];
    const start = earlier.get(key);
    const path = start && pathTween(start, link);
    if (!start || !path) return null;
    return (t: number): SceneLink => ({
      ...link,
      width: lerp(start.width, link.width, t),
      path: path(t),
    });
  });

  return (t) => {
    if (t >= 1) return to;
    return {
      ...to,
      nodes: to.nodes.map((node, i) => nodeTweens[i]?.(t) ?? node),
      links: to.links.map((link, i) => linkTweens[i]?.(t) ?? link),
    };
  };
}
