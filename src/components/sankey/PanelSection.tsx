import {useId} from 'react';
import type {ReactNode} from 'react';
import type {LucideIcon} from 'lucide-react';
import {cn} from '@/lib/utils';

/** A titled block of the editor panel. The title labels the section but is not a document heading: the panel is app chrome. */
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
      <div id={id} className='flex items-center gap-2 text-sm font-semibold'>
        {Icon && <Icon aria-hidden className='text-muted-foreground size-4' />}
        {title}
      </div>
      {children}
    </section>
  );
}
