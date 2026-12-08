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
        // below 22rem four tabs would overflow the panel
        'h-11 min-w-0 rounded-none px-2 max-[22rem]:gap-1 max-[22rem]:px-1 split:h-10',
        'after:bg-primary group-data-horizontal/tabs:after:inset-x-2 group-data-horizontal/tabs:after:bottom-0 after:rounded-full',
        className,
      )}
      {...props}
    />
  );
}

/** The input panel stays mounted, so switching tabs keeps the textarea's scroll position, caret and focus. */
export function PanelTabsContent({className, value, ...props}: ComponentProps<typeof TabsContent>) {
  return (
    <TabsContent
      value={value}
      keepMounted={value === 'input'}
      className={cn(
        // the panel is a tab stop (its first element is not always focusable), so it shows focus like everything else;
        // only horizontal overscroll is contained so vertical scrolling still chains to the page
        'focus-visible:ring-ring/50 p-3 focus-visible:ring-3 focus-visible:ring-inset split:min-h-0 split:overflow-y-auto split:overscroll-x-contain split:p-4',
        className,
      )}
      {...props}
    />
  );
}
