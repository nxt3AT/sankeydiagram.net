import {useState} from 'react';
import type {ComponentProps} from 'react';
import {cn} from '@/lib/utils';

export function CopyButton({
  value,
  className,
  children,
  ...props
}: ComponentProps<'button'> & {value: string}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1000);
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
      {copied && (
        <span
          role='status'
          className='absolute bottom-full left-0 z-10 rounded bg-foreground px-2 py-0.5 text-xs text-background'
        >
          Copied!
        </span>
      )}
    </button>
  );
}
