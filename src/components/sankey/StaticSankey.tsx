import {MoveHorizontal} from 'lucide-react';
import {staticSettings} from '@/content/diagram';
import {diagramPath} from '@/content/paths';
import type {SankeySettings} from '@/lib/sankey/settings';
import {cn} from '@/lib/utils';

interface StaticSankeyProps {
  imageName: string;
  settings?: Partial<SankeySettings>;
  /** Accessible description of what the diagram shows. */
  alt: string;
  className?: string;
  /** Fit the whole diagram into a card, keeping node names and omitting values. */
  preview?: boolean;
}

/**
 * A non-interactive diagram that scales to its container, scrolling sideways on narrow screens
 * (with an icon below that hints at it) instead of shrinking its text; renders identically when prerendered.
 */
export function StaticSankey({
  imageName,
  settings,
  alt,
  className,
  preview = false,
}: StaticSankeyProps) {
  const {canvasWidth, canvasHeight} = staticSettings(settings, preview);
  const image = (
    <img
      src={diagramPath(imageName)}
      alt={alt}
      width={canvasWidth}
      height={canvasHeight}
      loading='lazy'
      className={cn('block h-auto w-full', preview ? className : 'min-w-180')}
    />
  );
  if (preview) return image;
  return (
    <div className='@container'>
      <div className={cn('overflow-x-auto', className)}>{image}</div>
      {/* Shown while the container is too narrow for the diagram's min-w-180 (45rem), so it scrolls. */}
      <MoveHorizontal
        aria-hidden
        className='text-muted-foreground mx-auto mt-2 hidden size-4 @max-[45rem]:block'
      />
    </div>
  );
}
