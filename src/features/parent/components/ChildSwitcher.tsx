import { SelectInput } from '@/shared/components/ui/FormControls';
import type { LinkedChildItem } from '../types/parentTypes';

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
    <SelectInput
      value={selectedId ?? ''}
      onChange={(e) => onSelect(e.target.value)}
      className="w-56"
      aria-label="Select child"
    >
      {childrenList.map((child) => (
        <option key={child.studentId} value={child.studentId}>
          {child.fullName} ({child.className})
        </option>
      ))}
    </SelectInput>
  );
}
