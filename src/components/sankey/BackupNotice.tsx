import {Undo2, X} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useSankey} from '@/lib/sankey-context';

/** Offers to bring back the diagram that was just replaced. */
export function BackupNotice() {
  const {backup, restoreBackup, dismissBackup} = useSankey();
  if (!backup) return null;

  return (
    <div
      role='status'
      className='bg-accent flex items-center gap-2 border-b py-1.5 pr-1.5 pl-3 text-sm'
    >
      <p className='min-w-0 flex-1'>
        {backup.message} <span className='text-muted-foreground'>The previous one is saved.</span>
      </p>
      <Button variant='outline' size='sm' onClick={restoreBackup}>
        <Undo2 />
        Undo
      </Button>
      <Button
        variant='ghost'
        size='icon-sm'
        aria-label='Dismiss and discard the saved diagram'
        title='Dismiss'
        onClick={dismissBackup}
      >
        <X />
      </Button>
    </div>
  );
}
