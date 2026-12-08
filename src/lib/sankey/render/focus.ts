import {normalizeHex} from '@/lib/colors';
import type {Scene, SceneLink} from '@/lib/sankey/render/scene';

export type Target = {node: number} | {link: number};

/** The parts of a diagram that stay emphasized while a node or a flow is hovered. */
export interface Focus {
  target: Target;
  nodes: ReadonlySet<number>;
  links: ReadonlySet<number>;
}

/** A gradient index or normalized hex color so equivalent paints match. */
function paintKey({paint}: SceneLink): string | number {
  return typeof paint === 'string' ? normalizeHex(paint) : paint.gradient;
}

/** Emphasizes a node's neighbors or the ribbons that share the hovered flow's ends and paint. */
export function focusOn(scene: Scene, target: Target): Focus {
  const nodes = new Set<number>();
  const links = new Set<number>();
  if ('link' in target) {
    const hovered = scene.links[target.link];
    const paint = paintKey(hovered);
    scene.links.forEach((link, i) => {
      if (
        link.source === hovered.source &&
        link.target === hovered.target &&
        paintKey(link) === paint
      ) {
        links.add(i);
      }
    });
    nodes.add(hovered.source).add(hovered.target);
    return {target, nodes, links};
  }
  nodes.add(target.node);
  scene.links.forEach((link, i) => {
    if (link.source !== target.node && link.target !== target.node) return;
    links.add(i);
    nodes.add(link.source).add(link.target);
  });
  return {target, nodes, links};
}
