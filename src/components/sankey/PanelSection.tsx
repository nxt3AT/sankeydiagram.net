import {useId} from 'react';
import type {ReactNode} from 'react';
import {cn} from '@/lib/utils';

/** A headed block of the editor panel. */
export function PanelSection({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn('flex flex-col gap-2', className)}>
      <h3 id={id} className='text-muted-foreground text-xs font-semibold tracking-wide uppercase'>
        {title}
      </h3>
      {children}
    </section>
  );
}
