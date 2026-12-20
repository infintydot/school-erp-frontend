import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap',
  {
    variants: {
      tone: {
        teal: 'bg-brand-50 text-brand-700',
        emerald: 'bg-brand-100 text-brand-800',
        amber: 'bg-amber-100 text-amber-800',
        rose: 'bg-rose-50 text-rose-600',
        indigo: 'bg-slate-200 text-slate-700',
        slate: 'bg-slate-100 text-slate-600',
      },
    },
    defaultVariants: {
      tone: 'slate',
    },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
