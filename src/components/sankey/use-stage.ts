import {useCallback, useEffect, useRef, useState, useSyncExternalStore} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {draggedPosition} from '@/lib/sankey/render/drag';
import type {Target} from '@/lib/sankey/render/focus';
import type {Scene, SceneNode} from '@/lib/sankey/render/scene';
import {SMALL_SCREEN} from '@/lib/sankey/editor-state';
import {
  clampView,
  fitHeightView,
  fitView,
  overflowOf,
  wheelZoomFactor,
  zoomAt,
} from '@/lib/sankey/render/viewport';
import type {Size, View} from '@/lib/sankey/render/viewport';

const TAP_DISTANCE = 5;
const DOUBLE_TAP_MS = 350;
const BUTTON_ZOOM = 1.25;
const WHEEL_LINE_PIXELS = 16;
/** On small screens the default view never shrinks labels below this many CSS pixels. */
const MIN_LABEL_PX = 10;

function subscribeSmallScreen(notify: () => void) {
  const query = window.matchMedia(SMALL_SCREEN);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}
const isSmallScreen = () => window.matchMedia(SMALL_SCREEN).matches;

interface Point {
  x: number;
  y: number;
}

export interface DraggedNode extends Point {
  name: string;
}

type Gesture =
  | {kind: 'pan'; start: Point; view: View; target: Target | null; moved: boolean}
  | {kind: 'node'; start: Point; index: number; origin: SceneNode; view: View; moved: boolean}
  | {kind: 'pinch'; distance: number; center: Point; view: View};

interface StageOptions {
  scene: Scene;
  /** The automatic x of every node, which dragged nodes snap back to. */
  homeX: readonly number[];
  /** The node being dragged, live, or null once it was dropped or the drag was aborted. */
  onDragNode: (drag: DraggedNode | null) => void;
  onMoveNode: (name: string, x: number, y: number) => void;
  onReleaseNode: (name: string) => void;
  /** Mouse hover and touch taps; null when nothing is under the pointer. */
  onFocus: (target: Target | null, at: Point) => void;
}

const targetOf = (element: EventTarget | null): Target | null => {
  if (!(element instanceof Element)) return null;
  const node = element.closest('[data-node]')?.getAttribute('data-node');
  if (node) return {node: Number(node)};
  const link = element.closest('[data-link]')?.getAttribute('data-link');
  return link ? {link: Number(link)} : null;
};

const stagePoint = (event: ReactPointerEvent<HTMLDivElement>): Point => {
  const rect = event.currentTarget.getBoundingClientRect();
  return {x: event.clientX - rect.left, y: event.clientY - rect.top};
};

/**
 * Zoom, pan and node dragging of the stage, driven by pointer events (mouse, touch and pen alike).
 * Updates are applied once per animation frame.
 */
export function useStage({
  scene,
  homeX,
  onDragNode,
  onMoveNode,
  onReleaseNode,
  onFocus,
}: StageOptions) {
  const [size, setSize] = useState<Size>({width: 0, height: 0});
  const [custom, setCustom] = useState<View | null>(null);
  const [gesturing, setGesturing] = useState(false);

  const small = useSyncExternalStore(subscribeSmallScreen, isSmallScreen, () => false);

  const canvas = {width: scene.width, height: scene.height};
  const home = small
    ? fitHeightView(size, canvas, MIN_LABEL_PX / scene.fontSize)
    : fitView(size, canvas);
  const view = clampView(custom ?? home, size, canvas);
  const place = (next: View) => setCustom(clampView(next, size, canvas));

  const latest = useRef({size, canvas, home, view, onFocus});
  useEffect(() => {
    latest.current = {size, canvas, home, view, onFocus};
  });

  const dragged = useRef<DraggedNode | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture | null>(null);
  const lastTap = useRef<{node: number; time: number} | null>(null);
  const frame = useRef(0);
  const pending = useRef<(() => void) | null>(null);

  function flush() {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    pending.current?.();
    pending.current = null;
  }

  function schedule(update: () => void) {
    pending.current = update;
    if (frame.current) return;
    frame.current = requestAnimationFrame(flush);
  }

  // The identity must stay stable: a new ref callback runs again on every render, and it sets state.
  const stageRef = useCallback((stage: HTMLDivElement | null) => {
    if (!stage) return;
    const resize = (width: number, height: number) =>
      setSize((current) =>
        current.width === width && current.height === height ? current : {width, height},
      );
    resize(stage.clientWidth, stage.clientHeight);
    const observer = new ResizeObserver(([entry]) => {
      resize(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(stage);

    const onWheel = (event: WheelEvent) => {
      const zooming = event.ctrlKey || event.metaKey;
      const current = latest.current;
      const overflow = overflowOf(current.view, current.size, current.canvas);
      // Like a scroll container, only consume a scroll that has somewhere to go; the page gets the rest.
      const scrollsOverflow =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? overflow.x : overflow.y;
      if (!zooming && !scrollsOverflow) return;
      event.preventDefault();
      const lines = event.deltaMode === 1 ? WHEEL_LINE_PIXELS : 1;
      const rect = stage.getBoundingClientRect();
      const anchor = {x: event.clientX - rect.left, y: event.clientY - rect.top};
      latest.current.onFocus(null, anchor);
      setCustom((previous) => {
        const {size: stageSize, canvas: artboard, home: fitted} = latest.current;
        const base = clampView(previous ?? fitted, stageSize, artboard);
        const next = zooming
          ? zoomAt(base, anchor, wheelZoomFactor(event.deltaY * lines))
          : {...base, x: base.x - event.deltaX * lines, y: base.y - event.deltaY * lines};
        return clampView(next, stageSize, artboard);
      });
    };
    stage.addEventListener('wheel', onWheel, {passive: false});
    return () => {
      observer.disconnect();
      stage.removeEventListener('wheel', onWheel);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  function startPinch() {
    const [a, b] = [...pointers.current.values()];
    gesture.current = {
      kind: 'pinch',
      distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      center: {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2},
      view,
    };
    dragged.current = null;
    onDragNode(null);
    setGesturing(true);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = stagePoint(event);
    pointers.current.set(event.pointerId, point);
    if (pointers.current.size === 2) return startPinch();
    if (pointers.current.size > 2) return;

    const target = targetOf(event.target);
    gesture.current =
      target && 'node' in target
        ? {
            kind: 'node',
            start: point,
            index: target.node,
            origin: scene.nodes[target.node],
            view,
            moved: false,
          }
        : {kind: 'pan', start: point, view, target, moved: false};
    setGesturing(true);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const point = stagePoint(event);
    const active = gesture.current;
    if (!active) {
      if (event.pointerType !== 'touch') onFocus(targetOf(event.target), point);
      return;
    }
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, point);

    if (active.kind === 'pinch') {
      const [a, b] = [...pointers.current.values()];
      const center = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
      const factor = Math.hypot(a.x - b.x, a.y - b.y) / active.distance;
      const zoomed = zoomAt(active.view, active.center, factor);
      schedule(() =>
        place({
          ...zoomed,
          x: zoomed.x + center.x - active.center.x,
          y: zoomed.y + center.y - active.center.y,
        }),
      );
      return;
    }

    const dx = point.x - active.start.x;
    const dy = point.y - active.start.y;
    if (Math.hypot(dx, dy) > TAP_DISTANCE) active.moved = true;
    if (!active.moved) return;
    onFocus(null, point);

    if (active.kind === 'pan') {
      schedule(() => place({...active.view, x: active.view.x + dx, y: active.view.y + dy}));
      return;
    }
    const {origin} = active;
    const position = draggedPosition(
      origin,
      {x: dx / active.view.scale, y: dy / active.view.scale},
      canvas,
      homeX[active.index],
    );
    dragged.current = {name: origin.name, ...position};
    schedule(() => onDragNode(dragged.current));
  }

  function finish(event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) setGesturing(false);
    const active = gesture.current;
    if (!active) return;
    if (active.kind === 'pinch') {
      if (pointers.current.size < 2) gesture.current = null;
    } else {
      gesture.current = null;
      flush();
    }
    if (cancelled || active.kind === 'pinch') {
      dragged.current = null;
      onDragNode(null);
      return;
    }

    if (active.kind === 'node' && active.moved && dragged.current) {
      onMoveNode(dragged.current.name, dragged.current.x, dragged.current.y);
      dragged.current = null;
      onDragNode(null);
    } else if (!active.moved) {
      tap(active, stagePoint(event));
    }
  }

  function tap(active: Extract<Gesture, {kind: 'node' | 'pan'}>, point: Point) {
    if (active.kind === 'pan') {
      onFocus(active.target, point);
      return;
    }
    const now = performance.now();
    const previous = lastTap.current;
    if (previous?.node === active.index && now - previous.time < DOUBLE_TAP_MS) {
      lastTap.current = null;
      onReleaseNode(scene.nodes[active.index].name);
    } else {
      lastTap.current = {node: active.index, time: now};
      onFocus({node: active.index}, point);
    }
  }

  return {
    stageRef,
    view,
    isFitted: custom === null,
    size,
    gesturing,
    fit: () => setCustom(null),
    zoomBy: (direction: 1 | -1) => {
      const anchor = {x: size.width / 2, y: size.height / 2};
      place(zoomAt(view, anchor, BUTTON_ZOOM ** direction));
    },
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => finish(event, false),
      onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => finish(event, true),
      onPointerLeave: (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.pointerType !== 'touch' && !gesture.current) onFocus(null, stagePoint(event));
      },
    },
  };
}
