import { cn } from '@/shared/lib/cn';

/** Collected, overdue and not yet due, as one bar. */
export function FeesBar({
  collected,
  overdue,
  later,
  className,
}: {
  collected: number;
  overdue: number;
  later: number;
  className?: string;
}) {
  const total = collected + overdue + later;
  const percent = (value: number) => `${Math.round((value / total) * 1000) / 10}%`;
  if (total === 0) return <div className={cn('rounded-md bg-slate-200', className)} />;
  return (
    <div
      role="img"
      aria-label={`${percent(collected)} collected, ${percent(overdue)} overdue, ${percent(later)} not due yet`}
      className={cn('flex gap-[3px] overflow-hidden rounded-md', className)}
    >
      {[
        { value: collected, color: 'bg-brand-600' },
        { value: overdue, color: 'bg-amber-500' },
        { value: later, color: 'bg-slate-300' },
      ]
        .filter((part) => part.value > 0)
        .map((part) => (
          <div key={part.color} className={cn('rounded-sm', part.color)} style={{ flexGrow: part.value, flexBasis: 0 }} />
        ))}
    </div>
  );
}
