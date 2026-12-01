import type {Tooltip} from '@/lib/sankey/render/tooltip';
import type {Size} from '@/lib/sankey/render/viewport';

const OFFSET = 14;

interface FlowTooltipProps {
  tooltip: Tooltip;
  /** Pointer position and the size of the stage, to keep the tooltip inside it. */
  at: {x: number; y: number};
  stage: Size;
}

export function FlowTooltip({tooltip, at, stage}: FlowTooltipProps) {
  const above = at.y > stage.height / 2;
  return (
    <div
      role='tooltip'
      className='bg-popover text-popover-foreground pointer-events-none absolute z-10 w-max max-w-64 rounded-lg border px-2.5 py-1.5 text-xs shadow-md'
      style={{
        left: at.x,
        top: at.y,
        // Shifting by the share of its own width that the pointer is across the stage keeps it inside at any width.
        transform: `translate(${(-at.x / stage.width) * 100}%, ${above ? `calc(-100% - ${OFFSET}px)` : `${OFFSET}px`})`,
      }}
    >
      <p className='font-semibold'>{tooltip.title}</p>
      {tooltip.lines.map((line) => (
        <p key={line} className='text-muted-foreground'>
          {line}
        </p>
      ))}
    </div>
  );
}
