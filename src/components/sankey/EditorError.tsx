import {Button} from '@/components/ui/button';
import {clearEditorStorage} from '@/lib/sankey/editor-state';

/** Stands in for the editor when it throws, e.g. on a stored state it cannot handle. */
export function EditorError() {
  return (
    <div role='alert' className='mx-auto flex max-w-xl flex-col items-start gap-3 px-4 py-12'>
      <h2 className='text-xl font-semibold'>The editor ran into a problem</h2>
      <p className='text-muted-foreground text-sm'>
        Reloading usually fixes it. If it keeps happening, your saved diagram or settings may be the
        cause: resetting the saved data removes them from this browser.
      </p>
      <div className='flex flex-wrap gap-2'>
        <Button onClick={() => window.location.reload()}>Reload</Button>
        <Button
          variant='outline'
          onClick={() => {
            clearEditorStorage();
            window.location.reload();
          }}
        >
          Reset saved data and reload
        </Button>
      </div>
    </div>
  );
}
