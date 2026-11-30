import type {ReactNode} from 'react';
import {cn} from '@/lib/utils';

interface EditorLayoutProps {
  panel: ReactNode;
  stage: ReactNode;
  panelOpen?: boolean;
}

/**
 * The editor fills the viewport below the header. The panel sits beside the stage where there is
 * room; otherwise the stage is pinned on top and the panel below it, so the diagram stays in view
 * while editing.
 */
export function EditorLayout({panel, stage, panelOpen = true}: EditorLayoutProps) {
  return (
    <div className='flex h-[calc(100dvh-3rem)] min-h-[32rem] flex-col split:min-h-[20rem] split:flex-row'>
      <aside
        aria-label='Editor'
        className={cn(
          'bg-card flex min-h-0 flex-1 flex-col border-t split:w-[25rem] split:flex-none split:border-t-0 split:border-r',
          !panelOpen && 'split:hidden',
        )}
      >
        {panel}
      </aside>
      <div className='bg-stage relative order-first h-[clamp(16rem,38dvh,26rem)] shrink-0 p-2 split:order-none split:h-auto split:min-w-0 split:flex-1 split:p-3'>
        {stage}
      </div>
    </div>
  );
}
