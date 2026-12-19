import {MoveHorizontal} from 'lucide-react';
import {previewSettings} from '@/lib/sankey/render/preview';
import {SankeySvg} from '@/components/sankey/SankeySvg';
import {parseDiagram} from '@/lib/sankey/parser';
import {placeScene, prepareScene} from '@/lib/sankey/render/scene';
import {defaultSettings} from '@/lib/sankey/settings';
import type {SankeySettings} from '@/lib/sankey/settings';
import {cn} from '@/lib/utils';

/** Articles draw diagrams on a small canvas with large text, so labels stay legible at article width. */
const ARTICLE_WIDTH = 1200;
const ARTICLE_FONT_SIZE = 18;

interface StaticSankeyProps {
  input: string;
  settings?: Partial<SankeySettings>;
  /** Accessible description of what the diagram shows. */
  label?: string;
  className?: string;
  /** Fit the whole diagram into a card, keeping node names and omitting values. */
  preview?: boolean;
}

/**
 * A non-interactive diagram that scales to its container, scrolling sideways on narrow screens
 * (with an icon below that hints at it) instead of shrinking its text; renders identically when prerendered.
 */
export function StaticSankey({
  input,
  settings,
  label,
  className,
  preview = false,
}: StaticSankeyProps) {
  const merged = {...defaultSettings, ...settings};
  const display = preview
    ? {...merged, ...previewSettings}
    : {
        ...merged,
        canvasWidth: ARTICLE_WIDTH,
        canvasHeight: Math.round(
          (ARTICLE_WIDTH * merged.canvasHeight) / Math.max(1, merged.canvasWidth),
        ),
        fontSize: ARTICLE_FONT_SIZE,
      };
  const scene = placeScene(prepareScene(parseDiagram(input), display), display);
  if (preview) {
    return (
      <SankeySvg scene={scene} label={label} className={cn('block h-auto w-full', className)} />
    );
  }
  return (
    <div className='@container'>
      <div className={cn('overflow-x-auto', className)}>
        <SankeySvg scene={scene} label={label} className='block h-auto w-full min-w-180' />
      </div>
      {/* Shown while the container is too narrow for the diagram's min-w-180 (45rem), so it scrolls. */}
      <MoveHorizontal
        aria-hidden
        className='text-muted-foreground mx-auto mt-2 hidden size-4 @max-[45rem]:block'
      />
    </div>
  );
}
