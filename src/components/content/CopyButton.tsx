import {useState} from 'react';
import type {ComponentProps} from 'react';
import {cn} from '@/lib/utils';

export function CopyButton({
  value,
  className,
  children,
  ...props
}: ComponentProps<'button'> & {value: string}) {
  const [feedback, setFeedback] = useState<'Copied!' | 'Copy failed'>();

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback('Copied!');
    } catch {
      // also reached without `navigator.clipboard`, e.g. outside secure contexts
      setFeedback('Copy failed');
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
