import type {ComponentProps} from 'react';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/components/ui/tabs';
import {cn} from '@/lib/utils';

/** The editor panel's tabs: a full-width bar with an underline, and content that scrolls beside the stage. */
export function PanelTabs({className, ...props}: ComponentProps<typeof Tabs>) {
  return <Tabs className={cn('flex-1 gap-0 split:min-h-0', className)} {...props} />;
}

export function PanelTabsList({className, ...props}: ComponentProps<typeof TabsList>) {
  return (
    <TabsList
      variant='line'
      className={cn('w-full gap-0 p-0 group-data-horizontal/tabs:h-auto', className)}
      {...props}
    />
  );
}

export function PanelTabsTrigger({className, ...props}: ComponentProps<typeof TabsTrigger>) {
  return (
    <TabsTrigger
      className={cn(
        'h-11 rounded-none px-2 split:h-10',
        'after:bg-primary group-data-horizontal/tabs:after:inset-x-2 group-data-horizontal/tabs:after:bottom-0 after:rounded-full',
        className,
      )}
      {...props}
    />
  );
}

export function PanelTabsContent({className, ...props}: ComponentProps<typeof TabsContent>) {
  return (
    <TabsContent
      className={cn(
        'p-3 split:min-h-0 split:overflow-y-auto split:overscroll-contain split:p-4',
        className,
      )}
      {...props}
    />
  );
}
