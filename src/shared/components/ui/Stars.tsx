import { Star } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

const FIVE = [1, 2, 3, 4, 5];

/** A rating to read. */
export function Stars({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`${value} of 5 stars`} className="inline-flex gap-0.5">
      {FIVE.map((n) => (
        <Star key={n} aria-hidden="true" className={cn('size-4', n <= value ? 'fill-amber-500 text-amber-600' : 'text-slate-400')} />
      ))}
    </span>
  );
}

/** Five big stars to tap. */
export function StarPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div role="group" aria-label="Stars" className="flex justify-center gap-1">
      {FIVE.map((n) => (
        <button key={n} type="button" aria-label={n === 1 ? '1 star' : `${n} stars`} aria-pressed={n === value} onClick={() => onChange(n)} className="grid size-14 cursor-pointer place-items-center">
          <Star aria-hidden="true" strokeWidth={1.5} className={cn('size-11 text-amber-600', n <= value && 'fill-amber-300')} />
        </button>
      ))}
    </div>
  );
}
