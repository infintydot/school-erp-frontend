import type { ReactNode } from 'react';

export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-hairline pt-4 first:border-0 first:pt-0">
      <legend className="float-left mb-3 w-full font-display text-base font-semibold">{title}</legend>
      <div className="clear-both grid gap-x-3 gap-y-3.5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
