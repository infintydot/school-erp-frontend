import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { useStudentsList } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { Choice, EmptyLine, Note, Panel, RemoveButton, RemoveDialog, Split } from '@/shared/components/ui/Kit';
import { StarPicker, Stars } from '@/shared/components/ui/Stars';
import { formatDateShort } from '@/shared/lib/formatters';
import { plainLabel } from '@/shared/lib/labels';
import { useOwnClasses } from '../hooks/useOwnClasses';
import { useBehaviorHistory, useDeleteBehavior, useSubmitBehavior } from '../hooks/useClassTeacher';
import type { BehaviorRatingInput } from '../schemas/classTeacherSchemas';
import type { ClassTeacherBehaviorLog } from '../types/classTeacherTypes';

const KINDS = [
  { value: 'conduct', label: 'Conduct' },
  { value: 'discipline', label: 'Discipline' },
  { value: 'participation', label: 'Taking part in class' },
  { value: 'sports', label: 'Sports' },
  { value: 'extracurricular', label: 'Arts and clubs' },
] as const;
const WORDS = ['Needs help', 'Can do better', 'Good', 'Very good', 'Excellent'];

export function BehaviorPage() {
  const { own, isSuccess } = useOwnClasses();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const students = useStudentsList();
  const submit = useSubmitBehavior();
  const remove = useDeleteBehavior();
  const [kind, setKind] = useState<BehaviorRatingInput['category']>('conduct');
  const [rating, setRating] = useState(5);
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ClassTeacherBehaviorLog | null>(null);

  const list = (students.data ?? [])
    .filter((s) => (s.status ?? 'active') === 'active' && own.some((c) => c.id === s.classId))
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
  const student = list.find((s) => s.id === searchParams.get('student')) ?? list[0];
  const history = useBehaviorHistory(student?.id ?? null, student?.fullName);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!student) return setError('Choose a student.');
    if (!student.classId) return setError('This student is not in a class yet.');
    if (remarks.trim().length < 3) return setError('Write what you saw, in at least 3 letters.');
    try {
      await submit.mutateAsync({ payload: { studentId: student.id, category: kind, rating, remarks: remarks.trim() }, classId: student.classId });
      toast({ title: `Rating saved for ${student.fullName}`, variant: 'success' });
      setRemarks('');
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Rate conduct" />
      {students.error ? <AlertBanner variant="error" message={getSafeErrorMessage(students.error)} /> : null}
      {isSuccess && own.length === 0 ? <Note tone="amber">Only a class teacher can rate students, and you have no class of your own yet. The school office can set this.</Note> : null}
      <Split even>
        <Panel>
          <form onSubmit={(event) => void save(event)} className="space-y-4">
            <FieldWrapper label="Student" htmlFor="bh-student">
              <SelectInput id="bh-student" className="h-12" value={student?.id ?? ''} onChange={(e) => setSearchParams({ student: e.target.value }, { replace: true })}>
                {list.length === 0 ? <option value="">{students.isLoading ? 'Loading…' : 'No students yet'}</option> : null}
                {list.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName}
                    {s.rollNumber ? `, roll ${s.rollNumber}` : ''}
                  </option>
                ))}
              </SelectInput>
            </FieldWrapper>
            <div>
              <p className="mb-1.5 text-[13px] font-semibold">What for?</p>
              <Choice label="What for?" options={KINDS} value={kind} onChange={setKind} />
            </div>
            <div className="rounded-[18px] border border-hairline py-4 text-center">
              <p aria-live="polite" className="font-display text-xl font-bold">
                {WORDS[rating - 1]}
              </p>
              <StarPicker value={rating} onChange={setRating} />
            </div>
            <FieldWrapper label="What did you see?" htmlFor="bh-remarks" required>
              <Textarea id="bh-remarks" rows={4} value={remarks} placeholder="Led the morning assembly and helped two classmates." onChange={(e) => setRemarks(e.target.value)} />
            </FieldWrapper>
            <Note tone="violet">{student?.parentName ?? 'The parent'} sees this rating and your words as soon as you save.</Note>
            {error ? <AlertBanner variant="error" message={error} /> : null}
            <Button type="submit" size="lg" className="h-12 w-full text-base" isLoading={submit.isPending}>
              Save rating
            </Button>
          </form>
        </Panel>
        <Panel flush title={student ? `Ratings of ${student.fullName}` : 'Ratings'}>
          {history.isLoading ? <SkeletonBlock className="m-5 h-24" /> : null}
          {history.data?.length === 0 ? <EmptyLine>No ratings yet.</EmptyLine> : null}
          {(history.data ?? []).map((r) => (
            <div key={r.id} className="border-t border-hairline px-5 py-3 sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <strong className="font-semibold">{KINDS.find((k) => k.value === r.category)?.label ?? plainLabel(r.category)}</strong>
                <Stars value={r.rating} />
              </div>
              <p className="text-slate-700">{r.remarks}</p>
              <div className="flex items-center justify-between gap-3 text-[13px] text-slate-600">
                {formatDateShort(r.createdAt)}
                <RemoveButton label={`Delete the rating of ${formatDateShort(r.createdAt)}`} onClick={() => setDeleting(r)} />
              </div>
            </div>
          ))}
        </Panel>
      </Split>
      {deleting ? (
        <RemoveDialog
          title="Delete rating"
          name={`${deleting.rating} of 5 stars, ${formatDateShort(deleting.createdAt)}`}
          onClose={() => setDeleting(null)}
          onRemove={() => remove.mutateAsync({ id: deleting.id, studentId: deleting.studentId })}
        />
      ) : null}
    </div>
  );
}
