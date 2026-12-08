import {useMemo, useState} from 'react';
import type {CSSProperties} from 'react';
import {Check, Maximize2, Minus, Plus, RotateCcw} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Popover, PopoverContent, PopoverDescription, PopoverTrigger} from '@/components/ui/popover';
import {FlowTooltip} from '@/components/sankey/FlowTooltip';
import {SankeySvg} from '@/components/sankey/SankeySvg';
import {useTweenedScene} from '@/components/sankey/use-tweened-scene';
import {useStage} from '@/components/sankey/use-stage';
import type {DraggedNode} from '@/components/sankey/use-stage';
import {useSankey} from '@/lib/sankey-context';
import {focusOn} from '@/lib/sankey/render/focus';
import type {Target} from '@/lib/sankey/render/focus';
import {layoutSettingKeys, placeScene, prepareScene} from '@/lib/sankey/render/scene';
import type {LayoutSettings} from '@/lib/sankey/render/scene';
import {describeTarget} from '@/lib/sankey/render/tooltip';
import {scrollThumb} from '@/lib/sankey/render/viewport';
import type {SankeySettings} from '@/lib/sankey/settings';
import {cn} from '@/lib/utils';

const CHECKERBOARD = 'repeating-conic-gradient(#8883 0% 25%, transparent 0% 50%) 0 0 / 20px 20px';

interface Hover {
  target: Target;
  at: {x: number; y: number};
}

/** The layout settings of `settings`, keeping the previous object while none of them changed. */
function useLayoutSettings(settings: SankeySettings): LayoutSettings {
  const picked = Object.fromEntries(
    layoutSettingKeys.map((key) => [key, settings[key]]),
  ) as LayoutSettings;
  const [stable, setStable] = useState(picked);
  if (layoutSettingKeys.every((key) => stable[key] === picked[key])) return stable;
  setStable(picked);
  return picked;
}

/** The editor's preview: the diagram on a zoomable stage where nodes can be dragged around. */
export function SankeyDiagram() {
  const {
    diagram,
    settings,
    nodePositions,
    setNodePosition,
    releaseNodePosition,
    resetNodePositions,
    savingEnabled,
    svgRef,
  } = useSankey();
  const [dragged, setDragged] = useState<DraggedNode | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);

  const layoutSettings = useLayoutSettings(settings);
  // Drag frames re-render this component; they must not redo the expensive layout.
  const prepared = useMemo(() => prepareScene(diagram, layoutSettings), [diagram, layoutSettings]);
  const positions = dragged
    ? {...nodePositions, [dragged.name]: {x: dragged.x, y: dragged.y}}
    : nodePositions;
  const scene = placeScene(prepared, settings, positions);

  const {stageRef, handlers, view, size, gesturing, isFitted, fit, zoomBy} = useStage({
    scene,
    homeX: prepared.layout.nodes.map((node) => node.x),
    onDragNode: setDragged,
    onMoveNode: setNodePosition,
    onReleaseNode: releaseNodePosition,
    onFocus: (target, at) => setHover(target && {target, at}),
  });

  // A drag frame has to follow the pointer exactly; everything else glides to its new place.
  const drawn = useTweenedScene(scene, !dragged && !gesturing);

  const target = hover?.target;
  const exists =
    target &&
    ('node' in target ? target.node < scene.nodes.length : target.link < scene.links.length);
  const focus = exists ? focusOn(scene, target) : null;
  const thumbs = {
    x: scrollThumb(view.x, scene.width * view.scale, size.width),
    y: scrollThumb(view.y, scene.height * view.scale, size.height),
  };
  const flowCount = diagram.flows.length;
  const hasMovedNodes = scene.nodes.some((node) => Object.hasOwn(nodePositions, node.name));

  return (
    <div className='bg-muted/50 flex h-full min-h-0 w-full flex-col overflow-hidden rounded-lg'>
      <div
        ref={stageRef}
        {...handlers}
        data-artboard-area
        data-gesture={gesturing || undefined}
        className={cn(
          'relative min-h-0 flex-1 touch-none overflow-hidden select-none',
          '[&_[data-node]]:cursor-grab data-gesture:[&_*]:cursor-grabbing',
          '[&_[data-link]]:transition-[fill-opacity,stroke-opacity]',
          '[&_rect[data-node]]:transition-[fill-opacity] [&_g[data-node]]:transition-opacity',
        )}
      >
        <div
          className='absolute top-0 left-0 origin-top-left shadow-md ring-1 ring-black/10 [--node-hit:calc(8px/var(--zoom))] pointer-coarse:[--node-hit:calc(24px/var(--zoom))]'
          style={
            {
              '--zoom': view.scale,
              transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
              background: scene.background ? undefined : CHECKERBOARD,
            } as CSSProperties
          }
        >
          <SankeySvg
            ref={svgRef}
            scene={drawn}
            label={`Sankey diagram with ${flowCount} ${flowCount === 1 ? 'flow' : 'flows'} between ${scene.nodes.length} nodes`}
            focus={focus}
            interactive
            className='block'
          />
        </div>

        {thumbs.x && (
          <div
            aria-hidden
            className='bg-neutral-500/60 pointer-events-none absolute bottom-1 h-1 rounded-full'
            style={{left: thumbs.x.start, width: thumbs.x.length}}
          />
        )}
        {thumbs.y && (
          <div
            aria-hidden
            className='bg-neutral-500/60 pointer-events-none absolute right-1 w-1 rounded-full'
            style={{top: thumbs.y.start, height: thumbs.y.length}}
          />
        )}

        {focus && hover && !gesturing && (
          <FlowTooltip
            tooltip={describeTarget(scene, focus, settings)}
            at={hover.at}
            stage={size}
          />
        )}
      </div>

      <div className='bg-card text-card-foreground flex items-center justify-between gap-2 border-t p-2 pointer-coarse:p-1'>
        <div className='flex min-w-0 items-center gap-2'>
          {savingEnabled && (
            <Popover>
              <PopoverTrigger
                aria-label='Autosave is on'
                className='text-muted-foreground hover:text-foreground hover:bg-muted/60 focus-visible:ring-ring/50 inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs transition-colors outline-none focus-visible:ring-3 pointer-coarse:h-11 pointer-coarse:px-2'
              >
                <Check aria-hidden className='size-3.5 shrink-0' />
                <span>Autosave</span>
              </PopoverTrigger>
              <PopoverContent align='start' side='top' className='w-64'>
                <PopoverDescription className='text-popover-foreground'>
                  Your diagram is saved automatically in this browser. Nothing is sent anywhere. You
                  can turn this off in Settings.
                </PopoverDescription>
              </PopoverContent>
            </Popover>
          )}
          {hasMovedNodes && (
            <Button
              variant='outline'
              size='xs'
              className='min-w-0 shrink pointer-coarse:h-11'
              onClick={resetNodePositions}
            >
              <RotateCcw data-icon='inline-start' />
              <span className='truncate'>Reset node positions</span>
            </Button>
          )}
        </div>
        <div className='flex shrink-0 items-center gap-1'>
          <Button
            variant='outline'
            size='icon-xs'
            className='pointer-coarse:size-11'
            aria-label='Zoom out'
            onClick={() => zoomBy(-1)}
          >
            <Minus />
          </Button>
          <span className='text-muted-foreground w-10 text-center text-xs tabular-nums'>
            {Math.round(view.scale * 100)}%
          </span>
          <Button
            variant='outline'
            size='icon-xs'
            className='pointer-coarse:size-11'
            aria-label='Zoom in'
            onClick={() => zoomBy(1)}
          >
            <Plus />
          </Button>
          <Button
            variant='outline'
            size='icon-xs'
            className='pointer-coarse:size-11'
            aria-label='Fit diagram to view'
            disabled={isFitted}
            onClick={fit}
          >
            <Maximize2 />
          </Button>
        </div>
      </div>
    </div>
  );
}
