import {EditorLayout} from '@/components/sankey/EditorLayout';

const bar = 'bg-muted rounded-md motion-safe:animate-pulse';

/** What the page shows until the client-only editor mounts. */
export function EditorSkeleton() {
  return (
    <EditorLayout
      panel={
        <div aria-hidden className='flex min-h-0 flex-1 flex-col'>
          <div className='flex h-11 gap-3 border-b px-3 py-3 split:h-10'>
            {[0, 1, 2, 3].map((tab) => (
              <div key={tab} className={`${bar} h-full flex-1`} />
            ))}
          </div>
          <div className='flex flex-1 flex-col gap-3 p-3 split:p-4'>
            <div className={`${bar} h-8 w-2/3`} />
            <div className={`${bar} min-h-48 flex-1`} />
          </div>
        </div>
      }
      stage={
        <div
          role='status'
          aria-label='Loading the editor'
          className='bg-background/60 flex h-full items-center justify-center gap-[12%] rounded-lg border px-[10%]'
        >
          {[40, 70, 30].map((height) => (
            <div key={height} className={`${bar} w-3 shrink-0`} style={{height: `${height}%`}} />
          ))}
        </div>
      }
    />
  );
}
