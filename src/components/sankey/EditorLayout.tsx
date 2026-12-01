import type {ReactNode, Ref} from 'react';
import {cn} from '@/lib/utils';

interface EditorLayoutProps {
  panel: ReactNode;
  stage: ReactNode;
  panelOpen?: boolean;
  stageBoxRef?: Ref<HTMLDivElement>;
}

/**
 * Where there is room the editor is an app that fills the viewport below the header, with the panel
 * beside the stage. On phones the page scrolls instead: the stage stays pinned to the top while the
 * panel runs on below it, followed by the rest of the page.
 */
export function EditorLayout({panel, stage, panelOpen = true, stageBoxRef}: EditorLayoutProps) {
  return (
    // 3.5rem is the header's height from `sm` up (NavigationBar), and `split` never applies below `sm`.
    <div className='flex flex-col split:h-[calc(100dvh-3.5rem)] split:min-h-[11rem] split:flex-row'>
      <aside
        aria-label='Editor'
        className={cn(
          'bg-card relative flex flex-1 flex-col border-t split:min-h-0 split:w-[25rem] split:flex-none split:border-t-0 split:border-r',
          !panelOpen && 'split:hidden',
        )}
      >
        {panel}
      </aside>
      <div
        ref={stageBoxRef}
        data-stage
        className='bg-stage sticky top-0 z-10 order-first h-(--stage-h) shrink-0 p-2 split:relative split:z-auto split:order-none split:h-auto split:min-w-0 split:flex-1 split:p-3'
      >
        {stage}
      </div>
    </div>
  );
}
