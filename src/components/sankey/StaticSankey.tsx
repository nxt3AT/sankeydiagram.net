import {useCallback, useState} from 'react';
import {SankeySvg} from '@/components/sankey/SankeySvg';
import {parseDiagram} from '@/lib/sankey/parser';
import {placeScene, prepareScene} from '@/lib/sankey/render/scene';
import {defaultSettings} from '@/lib/sankey/settings';
import type {SankeySettings} from '@/lib/sankey/settings';
import {cn} from '@/lib/utils';

/** Articles draw diagrams on a small canvas with large text, so labels stay legible at article width. */
const ARTICLE_WIDTH = 1200;
const ARTICLE_FONT_SIZE = 18;
const FADE_WIDTH = 32;

/** Fades out the edges that have more to scroll to. */
function fadeMask({start, end}: {start: boolean; end: boolean}) {
  return `linear-gradient(to right, transparent, #000 ${start ? FADE_WIDTH : 0}px, #000 calc(100% - ${end ? FADE_WIDTH : 0}px), transparent)`;
}

interface StaticSankeyProps {
  input: string;
  settings?: Partial<SankeySettings>;
  /** Accessible description of what the diagram shows. */
  label?: string;
  className?: string;
}

/**
 * A non-interactive diagram that scales to its container, scrolling sideways on narrow screens
 * (with faded edges that hint at more) instead of shrinking its text; renders identically when prerendered.
 */
export function StaticSankey({input, settings, label, className}: StaticSankeyProps) {
  const [overflow, setOverflow] = useState({start: false, end: false});
  // The identity must stay stable: a new ref callback runs again on every render, and it sets state.
  const trackOverflow = useCallback((scroller: HTMLDivElement | null) => {
    if (!scroller) return;
    const update = () => {
      const {scrollLeft, scrollWidth, clientWidth} = scroller;
      const start = scrollLeft > 1;
      const end = scrollLeft + clientWidth < scrollWidth - 1;
      setOverflow((current) =>
        current.start === start && current.end === end ? current : {start, end},
      );
    };
    update();
    scroller.addEventListener('scroll', update, {passive: true});
    const observer = new ResizeObserver(update);
    observer.observe(scroller);
    return () => {
      scroller.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, []);
  const merged = {...defaultSettings, ...settings};
  const article = {
    ...merged,
    canvasWidth: ARTICLE_WIDTH,
    canvasHeight: Math.round(
      (ARTICLE_WIDTH * merged.canvasHeight) / Math.max(1, merged.canvasWidth),
    ),
    fontSize: ARTICLE_FONT_SIZE,
  };
  const scene = placeScene(prepareScene(parseDiagram(input), article), article);
  return (
    <div className={cn('overflow-hidden', className)}>
      <div ref={trackOverflow} className='overflow-x-auto' style={{maskImage: fadeMask(overflow)}}>
        <SankeySvg scene={scene} label={label} className='block h-auto w-full min-w-180' />
      </div>
    </div>
  );
}
