import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
  {
    variants: {
      tone: {
        teal: 'bg-teal-50 text-teal-800 border border-teal-200/70',
        emerald: 'bg-emerald-50 text-emerald-800 border border-emerald-200/70',
        amber: 'bg-amber-50 text-amber-800 border border-amber-200/70',
        rose: 'bg-rose-50 text-rose-800 border border-rose-200/70',
        indigo: 'bg-indigo-50 text-indigo-800 border border-indigo-200/70',
        slate: 'bg-slate-100 text-slate-700 border border-slate-200/70',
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
