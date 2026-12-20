import { useState, type FormEvent } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { cn } from '@/shared/lib/cn';
import { useAddTeacherMapping } from '../../hooks/useSchoolAdmin';
import type { ClassSectionItem, StaffMemberItem, SubjectItem, TeacherAssignmentItem } from '../../types/schoolAdminTypes';

export type TeachingRemoval = { kind: 'classTeacher' | 'subjectMapping'; id: string; label: string };

/** Who teaches what, one class at a time. Teachers get their roles from this. */
export function TeachingTab({
  classes,
  subjects,
  staff,
  mappings,
  academicYearId,
  onRemove,
}: {
  classes: ClassSectionItem[];
  subjects: SubjectItem[];
  staff: StaffMemberItem[];
  mappings: TeacherAssignmentItem[] | undefined;
  academicYearId: string;
  /** Not set for people who may not remove assignments. */
  onRemove?: (target: TeachingRemoval) => void;
}) {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [onlyMissing, setOnlyMissing] = useState(false);
  if (!mappings) return <SkeletonBlock className="h-[600px]" />;
  if (classes.length === 0) {
    return <p className="rounded-xl bg-slate-100 p-5 text-sm text-slate-700">Add classes under Timetables first. Then choose their teachers here.</p>;
  }

  const staffNames = new Map(staff.map((s) => [s.id, s.fullName]));
  const missing = classes.filter((c) => !c.classTeacherStaffId);
  const shown = onlyMissing && missing.length > 0 ? missing : classes;
  const picked = shown.find((c) => c.id === pickedId) ?? shown[0]!;
  const nameOf = (c: ClassSectionItem) => `${c.gradeName}-${c.section}`;
  const teacherOf = (c: ClassSectionItem) =>
    c.classTeacherStaffId ? (staffNames.get(c.classTeacherStaffId) ?? c.classTeacherName ?? 'Assigned') : null;

  return (
    <div className="grid items-start gap-6 text-sm tabular-nums lg:grid-cols-[minmax(0,1fr)_minmax(340px,1fr)]">
      <Card className="min-w-0 overflow-hidden">
        <div className={cn('flex min-h-16 flex-wrap items-center justify-between gap-3 px-5 py-3', missing.length > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700')}>
          <span className="font-semibold">
            {missing.length > 0
              ? `${missing.length} ${missing.length === 1 ? 'class has' : 'classes have'} no class teacher`
              : 'Every class has a class teacher'}
          </span>
          {missing.length > 0 ? (
            <button type="button" onClick={() => setOnlyMissing(!onlyMissing)} className="h-10 cursor-pointer rounded-[10px] px-3 font-semibold hover:bg-amber-200">
              {onlyMissing ? 'Show all classes' : 'Show only these'}
            </button>
          ) : null}
        </div>
        <div className="max-h-[640px] overflow-auto">
          <table className="w-full text-left">
            <thead className="text-[13px] text-slate-600 [&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:border-b [&_th]:border-slate-300 [&_th]:bg-white [&_th]:px-2 [&_th]:py-2.5 [&_th]:font-semibold">
              <tr>
                <th scope="col" className="w-[24%] pl-5!">Class</th>
                <th scope="col" className="w-[50%]">Class teacher</th>
                <th scope="col" className="w-[26%] pr-5! text-right">Subjects</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => {
                const on = c.id === picked.id;
                const teacher = teacherOf(c);
                return (
                  <tr key={c.id} className={cn('[&>*]:border-b [&>*]:border-hairline [&>*]:px-2', on && 'bg-brand-50/60')}>
                    <th scope="row" className="pl-5! font-normal">
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          setPickedId(c.id);
                          document.getElementById('class-teachers')?.scrollIntoView({ block: 'nearest' });
                        }}
                        className={cn('min-h-12 w-full cursor-pointer text-left font-semibold', on && 'text-brand-700')}
                      >
                        {nameOf(c)}
                      </button>
                    </th>
                    <td className={teacher ? undefined : 'font-semibold text-amber-800'}>{teacher ?? 'None yet'}</td>
                    <td className="pr-5! text-right">{mappings.filter((m) => m.classId === c.id).length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <div id="class-teachers">
        <ClassTeachers
          key={picked.id}
          item={picked}
          className={nameOf(picked)}
          subjects={subjects}
          staff={staff}
          mappings={mappings.filter((m) => m.classId === picked.id)}
          academicYearId={academicYearId}
          onRemove={onRemove}
        />
      </div>
    </div>
  );
}

function ClassTeachers({
  item,
  className,
  subjects,
  staff,
  mappings,
  academicYearId,
  onRemove,
}: {
  item: ClassSectionItem;
  className: string;
  subjects: SubjectItem[];
  staff: StaffMemberItem[];
  mappings: TeacherAssignmentItem[];
  academicYearId: string;
  onRemove?: (target: TeachingRemoval) => void;
}) {
  const { toast } = useToast();
  const assign = useAddTeacherMapping();
  const [subjectId, setSubjectId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const people = [...staff].sort((a, b) => a.fullName.localeCompare(b.fullName));
  const free = subjects.filter((s) => !mappings.some((m) => m.subjectId === s.id));

  const save = async (staffId: string, subject: string | null) => {
    setError(null);
    if (subject && !academicYearId) {
      setError('Create an academic year under Timetables first.');
      return false;
    }
    try {
      await assign.mutateAsync({
        academicYearId,
        classId: item.id,
        staffId,
        ...(subject ? { subjectId: subject, roleType: 'SUBJECT_TEACHER' } : { roleType: 'CLASS_TEACHER' }),
      });
      toast({ title: `Teacher saved for ${className}`, variant: 'success' });
      return true;
    } catch (err) {
      setError(getSafeErrorMessage(err));
      return false;
    }
  };
  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (!subjectId || !teacherId) {
      setError('Choose a subject and a teacher.');
      return;
    }
    if (await save(teacherId, subjectId)) {
      setSubjectId('');
      setTeacherId('');
    }
  };
  const teachers = people.map((s) => (
    <option key={s.id} value={s.id}>
      {s.fullName}
    </option>
  ));
  const removeButton = (target: TeachingRemoval, label: string) =>
    onRemove ? (
      <button type="button" aria-label={label} onClick={() => onRemove(target)} className="h-10 shrink-0 cursor-pointer px-1 font-semibold text-rose-600 hover:underline">
        Remove
      </button>
    ) : null;

  return (
    <Card className="flex min-w-0 flex-col gap-5 p-6">
      <h2 className="text-lg leading-snug font-semibold">Teachers of {className}</h2>
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <div>
        <label htmlFor="class-teacher" className="mb-1.5 block font-semibold">
          Class teacher
        </label>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <SelectInput
              id="class-teacher"
              className="h-11"
              value={item.classTeacherStaffId ?? ''}
              disabled={assign.isPending}
              onChange={(event) => void (event.target.value ? save(event.target.value, null) : undefined)}
            >
              <option value="" disabled>
                Choose a teacher
              </option>
              {teachers}
            </SelectInput>
          </div>
          {item.classTeacherStaffId
            ? removeButton({ kind: 'classTeacher', id: item.id, label: `the class teacher of ${className}` }, `Remove the class teacher of ${className}`)
            : null}
        </div>
      </div>

      <section>
        <h3 className="mb-1.5 font-sans font-semibold">Subjects</h3>
        {mappings.length === 0 ? <p className="text-slate-600">No subject teachers yet.</p> : null}
        <ul className="flex flex-col gap-2">
          {mappings.map((m) => {
            const subject = subjects.find((s) => s.id === m.subjectId)?.name ?? 'Subject';
            return (
              <li key={m.id} className="grid grid-cols-[minmax(80px,0.7fr)_minmax(0,1fr)_auto] items-center gap-2">
                <span className="truncate">{subject}</span>
                <SelectInput
                  aria-label={`Teacher for ${subject}`}
                  value={m.staffId}
                  disabled={assign.isPending}
                  onChange={(event) => void save(event.target.value, m.subjectId)}
                >
                  {staff.some((s) => s.id === m.staffId) ? null : <option value={m.staffId}>Former staff member</option>}
                  {teachers}
                </SelectInput>
                {removeButton({ kind: 'subjectMapping', id: m.id, label: `the ${subject} teacher of ${className}` }, `Remove the ${subject} teacher`)}
              </li>
            );
          })}
        </ul>
      </section>

      {free.length > 0 ? (
        <form onSubmit={(event) => void add(event)} className="rounded-xl bg-slate-100 p-4">
          <h3 className="mb-2 font-sans font-semibold">Add a subject teacher</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            <SelectInput aria-label="Subject" value={subjectId} onChange={(event) => setSubjectId(event.target.value)}>
              <option value="">Choose a subject</option>
              {free.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </SelectInput>
            <SelectInput aria-label="Teacher" value={teacherId} onChange={(event) => setTeacherId(event.target.value)}>
              <option value="">Choose a teacher</option>
              {teachers}
            </SelectInput>
          </div>
          <Button type="submit" className="mt-3 w-full" isLoading={assign.isPending}>
            Add teacher
          </Button>
        </form>
      ) : subjects.length === 0 ? (
        <p className="text-slate-600">Add subjects under Timetables before you choose their teachers.</p>
      ) : null}
    </Card>
  );
}
