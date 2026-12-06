import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

type AlertVariant = 'error' | 'success' | 'warning' | 'info';

export function AlertBanner({
  variant = 'info',
  title,
  message,
  action,
  className,
}: {
  variant?: AlertVariant;
  title?: string;
  message: string;
  action?: ReactNode;
  className?: string;
}) {
  const styles: Record<AlertVariant, string> = {
    error: 'border-rose-200 bg-rose-50/90 text-rose-900',
    success: 'border-emerald-200 bg-emerald-50/90 text-emerald-900',
    warning: 'border-amber-200 bg-amber-50/90 text-amber-900',
    info: 'border-teal-200 bg-teal-50/70 text-teal-950',
  };

  const Icon =
    variant === 'error'
      ? AlertCircle
      : variant === 'success'
        ? CheckCircle2
        : variant === 'warning'
          ? AlertTriangle
          : Info;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm',
        styles[variant],
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          {title ? <p className="font-semibold">{title}</p> : null}
          <p className={cn('text-xs leading-relaxed', title ? 'mt-0.5 opacity-90' : 'text-sm')}>
            {message}
          </p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
