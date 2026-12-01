import {useId} from 'react';
import type {ReactNode} from 'react';
import type {LucideIcon} from 'lucide-react';
import {cn} from '@/lib/utils';

/** A headed block of the editor panel. */
export function PanelSection({
  title,
  icon: Icon,
  className,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn('flex flex-col gap-2', className)}>
      <h3 id={id} className='flex items-center gap-2 text-sm font-semibold'>
        {Icon && <Icon aria-hidden className='text-muted-foreground size-4' />}
        {title}
      </h3>
      {children}
    </section>
  );
}
