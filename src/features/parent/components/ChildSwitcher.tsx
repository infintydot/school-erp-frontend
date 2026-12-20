import { cn } from '@/shared/lib/cn';
import type { LinkedChildItem } from '../types/parentTypes';

/** One button per child. Shows nothing for a parent of one. */
export function ChildSwitcher({
  childrenList,
  selectedId,
  onSelect,
}: {
  childrenList: LinkedChildItem[];
  selectedId: string | null;
  onSelect: (studentId: string) => void;
}) {
  if (childrenList.length <= 1) return null;
  return (
    <div role="group" aria-label="Choose a child" className="flex flex-wrap gap-2">
      {childrenList.map((child) => {
        const on = child.studentId === selectedId;
        return (
          <button
            key={child.studentId}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(child.studentId)}
            className={cn(
              'flex h-11 cursor-pointer items-center gap-2 rounded-full border pr-4 pl-1.5 text-[15px]',
              on ? 'border-brand-700 bg-brand-700 font-semibold text-white' : 'border-slate-300 bg-white font-medium',
            )}
          >
            <span aria-hidden="true" className={cn('grid size-8 place-items-center rounded-full text-[13px]', on ? 'bg-white text-brand-700' : 'bg-slate-200')}>
              {child.fullName.charAt(0)}
            </span>
            {child.fullName.split(' ')[0]}
          </button>
        );
      })}
    </div>
  );
}
