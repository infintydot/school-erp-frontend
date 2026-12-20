import { useEffect, useState } from 'react';
import { GraduationCap, Phone, Search } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { EmptyState, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { cn } from '@/shared/lib/cn';
import { formatDateShort } from '@/shared/lib/formatters';
import { useStudentsPage } from '../../hooks/useSchoolAdmin';
import type { ClassSectionItem, StudentDirectoryItem } from '../../types/schoolAdminTypes';
import { EditStudentModal } from './EditStudentModal';
import { Detail, PersonHeader } from './PersonPanel';

const PAGE_SIZE = 10;
const STATUS_LABELS = { active: 'Active', graduated: 'Graduated', transferred: 'Transferred', inactive: 'Inactive' };

/** The value after typing has stopped for a moment, so not every letter asks the server. */
function useSettled(value: string): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), 300);
    return () => window.clearTimeout(timer);
  }, [value]);
  return settled;
}

export function StudentsTab({
  classes,
  initialSearch,
  onDelete,
}: {
  classes: ClassSectionItem[];
  initialSearch: string;
  /** Not set for people who may not delete students. */
  onDelete?: (student: StudentDirectoryItem) => void;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [classId, setClassId] = useState('');
  const [page, setPageNumber] = useState(1);
  const [editing, setEditing] = useState<StudentDirectoryItem | null>(null);
  // A new class or roll number can move the student off this page. Keep showing them after a save.
  const [justSaved, setJustSaved] = useState<StudentDirectoryItem | null>(null);
  const setPage = (next: number) => {
    setPageNumber(next);
    setJustSaved(null);
  };
  const [pickedId, setPickedId] = useState<string | null>(null);
  const settledSearch = useSettled(search.trim());
  const students = useStudentsPage({ page, limit: PAGE_SIZE, search: settledSearch, classId });

  const classNames = new Map(classes.map((c) => [c.id, `${c.gradeName}-${c.section}`]));
  const classOf = (s: StudentDirectoryItem) => (s.classId ? classNames.get(s.classId) : undefined) ?? 'No class';
  const rows = students.data?.items ?? [];
  const total = students.data?.total ?? 0;
  const picked = rows.find((s) => s.id === pickedId) ?? justSaved ?? rows[0];
  const start = (page - 1) * PAGE_SIZE;

  // Deleting the last student on the last page leaves an empty page behind.
  if (students.data && !students.isPlaceholderData && page > 1 && rows.length === 0) setPage(page - 1);

  if (students.error) return <AlertBanner variant="error" message={getSafeErrorMessage(students.error)} />;

  return (
    <div className="grid items-start gap-6 text-sm tabular-nums lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
      <Card className="min-w-0 overflow-hidden">
        <div className="flex flex-wrap gap-3 px-5 py-4">
          <label className="flex h-11 flex-[1_1_240px] items-center gap-2 rounded-[10px] border border-slate-300 px-3 text-slate-500 focus-within:border-brand-700 focus-within:ring-2 focus-within:ring-brand-700/20">
            <Search className="size-[18px] shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              aria-label="Find a student or parent"
              placeholder="Find a student or parent"
              className="min-w-0 flex-1 bg-transparent text-slate-900 outline-none placeholder:text-slate-500"
            />
          </label>
          <div className="w-40">
            <SelectInput
              aria-label="Class"
              className="h-11"
              value={classId}
              onChange={(event) => {
                setClassId(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.gradeName}-{c.section}
                </option>
              ))}
            </SelectInput>
          </div>
        </div>
        {!students.data ? (
          <SkeletonBlock className="m-5 mt-0 h-96" />
        ) : rows.length === 0 ? (
          <p className="border-t border-hairline px-5 py-8 text-slate-600">
            {settledSearch || classId ? 'No student matches this search.' : 'No students yet. Admit the first one, or import a list.'}
          </p>
        ) : (
          <>
            <div className={cn('overflow-x-auto', students.isPlaceholderData && 'opacity-60')}>
              <table className="w-full min-w-[620px] text-left">
                <thead className="bg-white text-[13px] text-slate-600 [&_th]:border-y [&_th]:border-slate-300 [&_th]:px-2 [&_th]:py-2.5 [&_th]:font-semibold">
                  <tr>
                    <th scope="col" className="w-[36%] pl-5!">Student</th>
                    <th scope="col" className="w-[14%]">Class</th>
                    <th scope="col" className="w-[14%]">Roll</th>
                    <th scope="col" className="w-[36%] pr-5!">Parent</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((s) => {
                    const on = s.id === picked?.id;
                    return (
                      <tr key={s.id} className={cn('h-[60px] [&>*]:border-b [&>*]:border-hairline [&>*]:px-2', on && 'bg-brand-50/60')}>
                        <th scope="row" className="pl-5! font-normal">
                          <button
                            type="button"
                            aria-pressed={on}
                            onClick={() => {
                              setPickedId(s.id);
                              setJustSaved(null);
                              // On a narrow screen the profile is below the list.
                              document.getElementById('person')?.scrollIntoView({ block: 'nearest' });
                            }}
                            className="min-h-12 w-full cursor-pointer text-left"
                          >
                            <strong className={cn('block font-semibold', on && 'text-brand-700')}>{s.fullName}</strong>
                            <span className="text-[13px] text-slate-600">
                              {s.admissionNumber}
                              {s.status && s.status !== 'active' ? `, ${STATUS_LABELS[s.status].toLowerCase()}` : ''}
                            </span>
                          </button>
                        </th>
                        <td className={s.classId ? undefined : 'text-amber-800'}>{classOf(s)}</td>
                        <td>{s.rollNumber || '–'}</td>
                        <td className="pr-5!">
                          {s.parentName ?? '–'}
                          <p className="text-[13px] text-slate-600">{s.parentPhone}</p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex min-h-[60px] items-center justify-between gap-3 px-5 py-2.5 text-slate-600">
              <span aria-live="polite">
                {start + 1} to {start + rows.length} of {total.toLocaleString('en-IN')}
              </span>
              <div className="flex gap-2">
                {page > 1 ? (
                  <Button variant="outline" onClick={() => setPage(page - 1)}>
                    Back
                  </Button>
                ) : null}
                {start + rows.length < total ? (
                  <Button variant="outline" disabled={students.isPlaceholderData} onClick={() => setPage(page + 1)}>
                    Next {Math.min(PAGE_SIZE, total - start - rows.length)}
                  </Button>
                ) : null}
              </div>
            </div>
          </>
        )}
      </Card>

      <div id="person">
        {picked ? (
          <Card className="flex min-w-0 flex-col gap-[18px] p-6">
            <PersonHeader name={picked.fullName} detail={`Class ${classOf(picked)}${picked.rollNumber ? `, roll ${picked.rollNumber}` : ''}`} />
            <section className="rounded-xl bg-slate-100 p-4">
              <h3 className="font-sans text-[13px] font-normal text-slate-600">Parent</h3>
              <p className="font-semibold">{picked.parentName ?? 'Not saved'}</p>
              {picked.parentEmail ? <p className="break-all text-slate-600">{picked.parentEmail}</p> : null}
              {picked.parentPhone ? (
                <a
                  href={`tel:${picked.parentPhone}`}
                  className="mt-3 flex h-11 items-center justify-center gap-2 rounded-[10px] border border-slate-300 bg-white font-semibold text-brand-700 hover:bg-slate-50"
                >
                  <Phone className="size-4" /> {picked.parentPhone}
                </a>
              ) : null}
            </section>
            <dl className="flex flex-col gap-2.5">
              <Detail label="Admission number">{picked.admissionNumber}</Detail>
              {picked.status ? <Detail label="Status">{STATUS_LABELS[picked.status]}</Detail> : null}
              <Detail label="Date of birth">{picked.dateOfBirth ? formatDateShort(picked.dateOfBirth) : null}</Detail>
              <Detail label="Gender">{picked.gender ? picked.gender.charAt(0).toUpperCase() + picked.gender.slice(1) : null}</Detail>
              <Detail label="Blood group">{picked.bloodGroup}</Detail>
              <Detail label="Address">{picked.address}</Detail>
            </dl>
            <Button size="lg" variant="outline" onClick={() => setEditing(picked)}>
              Edit student
            </Button>
            {onDelete ? (
              <button
                type="button"
                onClick={() => {
                  setJustSaved(null);
                  onDelete(picked);
                }}
                className="min-h-11 cursor-pointer font-semibold text-rose-600 hover:underline">
                Delete student
              </button>
            ) : null}
          </Card>
        ) : students.data && total === 0 && !settledSearch && !classId ? (
          <EmptyState icon={<GraduationCap className="size-5" />} title="Student profiles" description="Choose a student in the list to see their details here." />
        ) : null}
      </div>
      {editing ? (
        <EditStudentModal
          key={editing.id}
          student={editing}
          classes={classes}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setPickedId(saved.id);
            setJustSaved(saved);
            setEditing(null);
          }}
        />
      ) : null}
    </div>
  );
}
