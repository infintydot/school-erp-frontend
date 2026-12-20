import type { ReactNode } from 'react';
import { getInitials } from '@/shared/lib/formatters';

export function PersonHeader({ name, detail }: { name: string; detail: string }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-highlight-soft text-base font-semibold text-highlight"
      >
        {getInitials(name)}
      </span>
      <div className="min-w-0">
        <h2 className="text-lg leading-snug font-semibold">{name}</h2>
        <p className="text-slate-600">{detail}</p>
      </div>
    </div>
  );
}

/** One line of a profile. An empty value reads "Not saved", so a gap is easy to spot. */
export function Detail({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-slate-600">{label}</dt>
      <dd className="min-w-0 text-right break-words">{children || <span className="text-slate-500">Not saved</span>}</dd>
    </div>
  );
}
