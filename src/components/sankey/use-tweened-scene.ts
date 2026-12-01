import {useLayoutEffect, useRef, useState} from 'react';
import type {Scene} from '@/lib/sankey/render/scene';
import {createTween} from '@/lib/sankey/render/tween';

const DURATION_MS = 300;
/** Every frame redraws all bars, ribbons and labels, so bigger diagrams change instantly. */
const MAX_TWEENED_ELEMENTS = 300;

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Whether both scenes place the same things in the same spots (colours and the like aside). */
function sameGeometry(a: Scene, b: Scene) {
  return (
    a.width === b.width &&
    a.height === b.height &&
    a.nodes.length === b.nodes.length &&
    a.links.length === b.links.length &&
    a.nodes.every((node, i) => {
      const other = b.nodes[i];
      return (
        node.name === other.name &&
        node.x === other.x &&
        node.y === other.y &&
        node.width === other.width &&
        node.height === other.height &&
        node.label.x === other.label.x &&
        node.label.y === other.label.y
      );
    }) &&
    a.links.every((link, i) => link.width === b.links[i].width && link.path === b.links[i].path)
  );
}

/**
 * The scene to draw: `scene`, but when its geometry changes it glides there from what is on
 * screen. It never glides while `animate` is false, on the first render, when the canvas size
 * changes, for large diagrams or with reduced motion.
 */
export function useTweenedScene(scene: Scene, animate: boolean): Scene {
  // `placeScene` returns a new object on every render, so only a geometry change counts as one.
  const [target, setTarget] = useState({scene, animate});
  if (!sameGeometry(target.scene, scene)) setTarget({scene, animate});
  const [tween, setTween] = useState<{to: Scene; frame: Scene} | null>(null);
  const onScreen = useRef<Scene | null>(null);

  // A layout effect, so the first in-between frame replaces the target before anything is painted.
  useLayoutEffect(() => {
    const to = target.scene;
    const from = onScreen.current;
    onScreen.current = to;
    setTween(null);
    if (
      !from ||
      from === to ||
      !target.animate ||
      from.width !== to.width ||
      from.height !== to.height ||
      from.nodes.length + from.links.length > MAX_TWEENED_ELEMENTS ||
      to.nodes.length + to.links.length > MAX_TWEENED_ELEMENTS ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const at = createTween(from, to);
    const start = performance.now();
    let id = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      const frame = at(easeOut(t));
      onScreen.current = frame;
      setTween(t < 1 ? {to, frame} : null);
      if (t < 1) id = requestAnimationFrame(step);
    };
    step(start);
    return () => cancelAnimationFrame(id);
  }, [target]);

  return tween?.to === target.scene ? tween.frame : scene;
}
