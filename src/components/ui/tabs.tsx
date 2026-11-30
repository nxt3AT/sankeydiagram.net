import {Tabs as TabsPrimitive} from '@base-ui/react/tabs';

import {cn} from '@/lib/utils';

function Tabs({className, ...props}: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot='tabs'
      className={cn('flex min-h-0 flex-col', className)}
      {...props}
    />
  );
}

function TabsList({className, ...props}: TabsPrimitive.List.Props) {
  return (
    <TabsPrimitive.List
      data-slot='tabs-list'
      className={cn('relative flex items-stretch border-b', className)}
      {...props}
    />
  );
}

function TabsTrigger({className, ...props}: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot='tabs-trigger'
      className={cn(
        'text-muted-foreground hover:text-foreground data-active:text-foreground focus-visible:ring-ring/50 relative flex min-h-11 flex-1 items-center justify-center gap-1.5 px-2 text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-inset split:min-h-10 [&_svg]:size-4 [&_svg]:shrink-0',
        'after:bg-primary after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:opacity-0 after:transition-opacity data-active:after:opacity-100',
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({className, ...props}: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot='tabs-content'
      className={cn('min-h-0 flex-1 outline-none', className)}
      {...props}
    />
  );
}

export {Tabs, TabsList, TabsTrigger, TabsContent};
