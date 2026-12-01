import {useRef, useState} from 'react';
import type {ComponentProps} from 'react';
import {Check, Loader2} from 'lucide-react';
import type {LucideIcon} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {cn} from '@/lib/utils';

type Status = {type: 'idle'} | {type: 'busy'} | {type: 'done'} | {type: 'error'; message: string};

const DONE_MS = 2000;

function describeError(error: unknown): string {
  if (error instanceof DOMException && error.name === 'NotAllowedError') {
    return 'Your browser blocked access to the clipboard.';
  }
  return error instanceof Error && error.message ? error.message : 'Something went wrong.';
}

interface ActionButtonProps extends Omit<ComponentProps<typeof Button>, 'onClick'> {
  icon: LucideIcon;
  doneLabel: string;
  onAction: () => void | Promise<void>;
}

/** A button that runs an action, shows its progress and success, and says why it failed. */
export function ActionButton({
  icon: Icon,
  doneLabel,
  onAction,
  className,
  children,
  ...props
}: ActionButtonProps) {
  const [status, setStatus] = useState<Status>({type: 'idle'});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function run() {
    clearTimeout(timer.current);
    setStatus({type: 'busy'});
    try {
      await onAction();
      setStatus({type: 'done'});
      timer.current = setTimeout(() => setStatus({type: 'idle'}), DONE_MS);
    } catch (error) {
      setStatus({type: 'error', message: describeError(error)});
    }
  }

  return (
    <div className='flex flex-col gap-1'>
      <Button
        {...props}
        className={cn('w-full justify-start', className)}
        disabled={props.disabled || status.type === 'busy'}
        onClick={run}
      >
        {status.type === 'busy' ? (
          <Loader2 className='animate-spin' />
        ) : status.type === 'done' ? (
          <Check />
        ) : (
          <Icon />
        )}
        {status.type === 'done' ? doneLabel : children}
      </Button>
      <p role='status' className='text-destructive text-xs empty:hidden'>
        {status.type === 'error' && status.message}
      </p>
    </div>
  );
}
