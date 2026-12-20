import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Input } from '@/shared/components/ui/FormControls';
import { classLabel } from '@/shared/lib/labels';
import { useClasses, useStudentsPage } from '../../hooks/useSchoolAdmin';
import type { StudentDirectoryItem } from '../../types/schoolAdminTypes';

/** Finds one student by typing. The server searches, so it works for any size of school. */
export function StudentPicker({
  id,
  value,
  onChange,
}: {
  id: string;
  value: StudentDirectoryItem | null;
  onChange: (student: StudentDirectoryItem | null) => void;
}) {
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(text.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [text]);
  const classes = useClasses();
  const found = useStudentsPage({ page: 1, limit: 6, search, classId: '' }, search.length >= 2);
  const classOf = (student: StudentDirectoryItem) => {
    const c = classes.data?.find((item) => item.id === student.classId);
    return c ? classLabel(c) : 'No class';
  };

  if (value) {
    return (
      <div className="flex min-h-11 items-center justify-between gap-2 rounded-[10px] border border-brand-700 bg-brand-50 pl-3">
        <span className="text-sm">
          <strong className="font-semibold">{value.fullName}</strong>, {classOf(value)}
        </span>
        <button type="button" aria-label="Choose another student" onClick={() => onChange(null)} className="grid size-11 cursor-pointer place-items-center text-slate-600">
          <X className="size-4" />
        </button>
      </div>
    );
  }
  return (
    <div>
      <Input id={id} type="search" className="h-11" placeholder="Type a name or number" value={text} onChange={(event) => setText(event.target.value)} />
      {search.length >= 2 && found.data ? (
        <ul className="mt-1 overflow-hidden rounded-[10px] border border-hairline bg-white">
          {found.data.items.length === 0 ? <li className="px-3 py-2.5 text-sm text-slate-600">No student found.</li> : null}
          {found.data.items.map((student) => (
            <li key={student.id} className="border-b border-hairline last:border-0">
              <button
                type="button"
                onClick={() => {
                  onChange(student);
                  setText('');
                  setSearch('');
                }}
                className="min-h-11 w-full cursor-pointer px-3 py-1.5 text-left text-sm hover:bg-slate-50"
              >
                <strong className="font-semibold">{student.fullName}</strong>, {classOf(student)}
                <span className="block text-[13px] text-slate-600">{student.admissionNumber}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
