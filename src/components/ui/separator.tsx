import {Separator as SeparatorPrimitive} from '@base-ui/react/separator';

import {cn} from '@/lib/utils';

function Separator({className, orientation = 'horizontal', ...props}: SeparatorPrimitive.Props) {
  return (
    <SeparatorPrimitive
      data-slot='separator'
      orientation={orientation}
      className={cn(
        'bg-border shrink-0 data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch',
        className,
      )}
      {...props}
    />
  );
}

function SeparatorWithText({
  className,
  children,
  ...props
}: SeparatorPrimitive.Props & {children: React.ReactNode}) {
  return (
    <div className={cn('flex w-full items-center gap-2', className)}>
      <Separator orientation='horizontal' {...props} className={'flex-shrink!'} />
      <span className='shrink-0 text-xs'>{children}</span>
      <Separator orientation='horizontal' {...props} className={'flex-shrink!'} />
    </div>
  );
}

export {Separator, SeparatorWithText};
