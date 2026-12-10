import * as React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';

const Tabs = TabsPrimitive.Root;
function TabsList({ className, ...props }) {
  return <TabsPrimitive.List data-slot="tabs-list" className={cn('inline-flex h-10 items-center rounded-xl bg-muted p-1 text-muted-foreground', className)} {...props} />;
}
function TabsTrigger({ className, ...props }) {
  return (
    <TabsPrimitive.Trigger data-slot="tabs-trigger"
      className={cn('inline-flex h-8 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm', className)}
      {...props} />
  );
}
const TabsContent = ({ className, ...props }) => <TabsPrimitive.Content data-slot="tabs-content" className={cn('outline-none', className)} {...props} />;

export { Tabs, TabsList, TabsTrigger, TabsContent };
