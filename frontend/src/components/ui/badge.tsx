import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold tracking-tight whitespace-nowrap transition-colors',
  {
    variants: {
      variant: {
        high: 'bg-rose-500/14 text-rose-700 ring-1 ring-inset ring-rose-500/25 dark:bg-rose-500/20 dark:text-rose-200 dark:ring-rose-400/30',
        medium:
          'bg-amber-500/15 text-amber-800 ring-1 ring-inset ring-amber-500/30 dark:bg-amber-500/20 dark:text-amber-200 dark:ring-amber-400/30',
        low: 'bg-emerald-500/15 text-emerald-800 ring-1 ring-inset ring-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-200 dark:ring-emerald-400/30',
        neutral:
          'bg-sky-500/14 text-sky-800 ring-1 ring-inset ring-sky-500/25 dark:bg-sky-400/18 dark:text-sky-200 dark:ring-sky-400/30',
        outline: 'border border-border text-muted-foreground bg-transparent',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

export function Badge({ className, variant, dot = true, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && <span className="h-2 w-2 rounded-full bg-current shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
}
