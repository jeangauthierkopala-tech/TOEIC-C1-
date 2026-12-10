import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-muted text-muted-foreground ring-border',
        indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-500/20',
        green: 'bg-success-soft text-success-ink ring-success/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25',
        red: 'bg-danger-soft text-danger-ink ring-danger/25 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/25',
        amber: 'bg-warning-soft text-[#B45309] ring-warning/25 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/25',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

function Badge({ className, variant, ...props }) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
