import {useMemo, useState} from 'react';
import {Maximize2, Minus, Plus, RotateCcw} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {FlowTooltip} from '@/components/sankey/FlowTooltip';
import {SankeySvg} from '@/components/sankey/SankeySvg';
import {useStage} from '@/components/sankey/use-stage';
import type {DraggedNode} from '@/components/sankey/use-stage';
import {useSankey} from '@/lib/sankey-context';
import {focusOn} from '@/lib/sankey/render/focus';
import type {Target} from '@/lib/sankey/render/focus';
import {layoutSettingKeys, placeScene, prepareScene} from '@/lib/sankey/render/scene';
import {describeTarget} from '@/lib/sankey/render/tooltip';
import {cn} from '@/lib/utils';

const CHECKERBOARD = 'repeating-conic-gradient(#8883 0% 25%, transparent 0% 50%) 0 0 / 20px 20px';

interface Hover {
  target: Target;
  at: {x: number; y: number};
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
    svgRef,
  } = useSankey();
  const [dragged, setDragged] = useState<DraggedNode | null>(null);
  const [hover, setHover] = useState<Hover | null>(null);

  const layoutKey = layoutSettingKeys.map((key) => settings[key]).join('\u0001');
  const prepared = useMemo(() => prepareScene(diagram, settings), [diagram, layoutKey]);
  const columnX = useMemo(() => prepared.layout.nodes.map((node) => node.x), [prepared]);

  const positions = dragged
    ? {...nodePositions, [dragged.name]: {x: dragged.x, y: dragged.y}}
    : nodePositions;
  const scene = useMemo(
    () => placeScene(prepared, settings, positions),
    [prepared, settings, positions],
  );

  const stage = useStage({
    scene,
    columnX,
    onDragNode: setDragged,
    onMoveNode: setNodePosition,
    onReleaseNode: releaseNodePosition,
    onFocus: (target, at) => setHover(target && {target, at}),
  });

  if (diagram.flows.length === 0) {
    return (
      <div className='text-muted-foreground flex h-full items-center justify-center text-sm'>
        Enter some data on the left to generate a Sankey diagram.
      </div>
    );
  }

  const target = hover?.target;
  const exists =
    target &&
    ('node' in target ? target.node < scene.nodes.length : target.link < scene.links.length);
  const {view} = stage;

  return (
    <div
      ref={stage.stageRef}
      {...stage.handlers}
      data-gesture={stage.gesturing || undefined}
      className={cn(
        'bg-muted/50 relative h-full min-h-64 w-full touch-none overflow-hidden rounded-lg select-none',
        '[&_[data-node]]:cursor-grab data-gesture:[&_*]:cursor-grabbing',
        '[&_[data-link]]:transition-opacity [&_[data-node]]:transition-opacity',
      )}
    >
      <div
        className='absolute top-0 left-0 origin-top-left shadow-md ring-1 ring-black/10'
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          background: scene.background ? undefined : CHECKERBOARD,
        }}
      >
        <SankeySvg
          ref={svgRef}
          scene={scene}
          focus={exists ? focusOn(scene, target) : null}
          className='block'
        />
      </div>

      {exists && hover && !stage.gesturing && (
        <FlowTooltip
          tooltip={describeTarget(scene, target, settings)}
          at={hover.at}
          stage={stage.size}
        />
      )}

      <div
        className='absolute right-2 bottom-2 left-2 flex items-center justify-between gap-2'
        onPointerDown={(event) => event.stopPropagation()}
      >
        {Object.keys(nodePositions).length > 0 ? (
          <Button variant='outline' size='xs' onClick={resetNodePositions}>
            <RotateCcw data-icon='inline-start' />
            Reset Node Positions
          </Button>
        ) : (
          <span />
        )}
        <div className='flex items-center gap-1'>
          <Button
            variant='outline'
            size='icon-xs'
            aria-label='Zoom out'
            onClick={() => stage.zoomBy(-1)}
          >
            <Minus />
          </Button>
          <span className='text-muted-foreground w-10 text-center text-xs tabular-nums'>
            {Math.round(view.scale * 100)}%
          </span>
          <Button
            variant='outline'
            size='icon-xs'
            aria-label='Zoom in'
            onClick={() => stage.zoomBy(1)}
          >
            <Plus />
          </Button>
          <Button
            variant='outline'
            size='icon-xs'
            aria-label='Fit diagram to view'
            disabled={stage.isFitted}
            onClick={stage.fit}
          >
            <Maximize2 />
          </Button>
        </div>
      </div>
    </div>
  );
}
