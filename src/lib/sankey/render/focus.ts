import type {Scene} from '@/lib/sankey/render/scene';

export type Target = {node: number} | {link: number};

/** The parts of a diagram that stay emphasized while a node or a flow is hovered. */
export interface Focus {
  nodes: ReadonlySet<number>;
  links: ReadonlySet<number>;
}

/** The target and everything directly connected to it; indexes point into the scene. */
export function focusOn(scene: Scene, target: Target): Focus {
  const nodes = new Set<number>();
  const links = new Set<number>();
  if ('link' in target) {
    const link = scene.links[target.link];
    links.add(target.link);
    nodes.add(link.source).add(link.target);
    return {nodes, links};
  }
  nodes.add(target.node);
  scene.links.forEach((link, i) => {
    if (link.source !== target.node && link.target !== target.node) return;
    links.add(i);
    nodes.add(link.source).add(link.target);
  });
  return {nodes, links};
}
