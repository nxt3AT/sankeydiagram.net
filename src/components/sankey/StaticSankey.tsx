import {MoveHorizontal} from 'lucide-react';
import {articleSettings} from '@/content/diagram';
import {diagramPath} from '@/content/paths';
import type {SankeySettings} from '@/lib/sankey/settings';
import {cn} from '@/lib/utils';

interface StaticSankeyProps {
  imageName: string;
  settings?: Partial<SankeySettings>;
  /** Accessible description of what the diagram shows. */
  alt: string;
  className?: string;
}

/**
 * A non-interactive diagram that scales to its container, scrolling sideways on narrow screens
 * (with an icon below that hints at it) instead of shrinking its text; renders identically when prerendered.
 */
export function StaticSankey({imageName, settings, alt, className}: StaticSankeyProps) {
  const {canvasWidth, canvasHeight} = articleSettings(settings);
  return (
    <div className='@container'>
      <div className={cn('overflow-x-auto', className)}>
        <img
          src={diagramPath(imageName)}
          alt={alt}
          width={canvasWidth}
          height={canvasHeight}
          loading='lazy'
          className='block h-auto w-full min-w-180'
        />
      </div>
      {/* Shown while the container is too narrow for the diagram's min-w-180 (45rem), so it scrolls. */}
      <MoveHorizontal
        aria-hidden
        className='text-muted-foreground mx-auto mt-2 hidden size-4 @max-[45rem]:block'
      />
    </div>
  );
}
