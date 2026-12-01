import {Undo2, X} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useSankey} from '@/lib/sankey-context';

/**
 * Floats over the editor, so it never moves the content. Says what just failed (`notice`), else offers
 * to bring back the replaced diagram.
 */
export function BackupNotice() {
  const {notice, dismissNotice, backup, restoreBackup, dismissBackup} = useSankey();
  if (!notice && !backup) return null;

  return (
    <div
      role='status'
      className='bg-popover text-popover-foreground ring-foreground/10 fixed inset-x-3 bottom-3 z-30 flex items-center gap-2 rounded-lg py-1.5 pr-1.5 pl-3 text-sm shadow-lg ring-1 split:absolute'
    >
      <p className='min-w-0 flex-1'>{notice ?? backup?.message}</p>
      {!notice && (
        <Button variant='outline' size='sm' onClick={restoreBackup}>
          <Undo2 />
          Restore previous
        </Button>
      )}
      <Button
        variant='ghost'
        size='icon-sm'
        aria-label={notice ? 'Dismiss' : 'Dismiss and discard the previous diagram'}
        title='Dismiss'
        onClick={notice ? dismissNotice : dismissBackup}
      >
        <X />
      </Button>
    </div>
  );
}
