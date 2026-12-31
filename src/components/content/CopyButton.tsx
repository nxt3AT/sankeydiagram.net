import {useState} from 'react';
import type {ComponentProps} from 'react';
import {cn} from '@/lib/utils';

export interface CopyMessages {
  success: string;
  error: string;
}

const DEFAULT_MESSAGES: CopyMessages = {success: 'Copied!', error: 'Copy failed'};

export function CopyButton({
  value,
  className,
  children,
  messages = DEFAULT_MESSAGES,
  ...props
}: ComponentProps<'button'> & {value: string; messages?: CopyMessages}) {
  const [feedback, setFeedback] = useState<string>();

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback(messages.success);
    } catch {
      // also reached without `navigator.clipboard`, e.g. outside secure contexts
      setFeedback(messages.error);
    }
    setTimeout(() => setFeedback(undefined), 1000);
  }

  return (
    <button
      type='button'
      onClick={copy}
      title={`Copy ${value}`}
      className={cn('relative cursor-copy rounded hover:underline', className)}
      {...props}
    >
      {children}
      {feedback && (
        <span
          role='status'
          className='absolute bottom-full left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-foreground px-2 py-0.5 text-xs text-background'
        >
          {feedback}
        </span>
      )}
    </button>
  );
}
