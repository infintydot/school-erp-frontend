import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { useAcademicYears, useClasses, useSubjects } from '@/features/school-admin/hooks/useSchoolAdmin';
import { useTeachingDay } from '@/shared/lib/teaching';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Chip, DataTable, EmptyLine, Figure, NameCell, Panel, RemoveButton, RemoveDialog, Row, type ChipTone } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { cn } from '@/shared/lib/cn';
import { formatDateShort } from '@/shared/lib/formatters';
import { classLabel, plural, todayIso } from '@/shared/lib/labels';
import { useAddSyllabusChapter, useDeleteSyllabusChapter, useSyllabusList, useToggleSyllabusStatus } from '../hooks/useSubjectTeacher';
import type { SyllabusChapterItem } from '../types/subjectTeacherTypes';

export function SyllabusTrackerPage() {
  const { toast } = useToast();
  const classes = useClasses();
  const subjects = useSubjects();
  const teaching = useTeachingDay();
  const toggle = useToggleSyllabusStatus();
  const remove = useDeleteSyllabusChapter();
  // Opened from a class, the page starts on that class and subject.
  const [searchParams] = useSearchParams();
  const [chosenClass, setChosenClass] = useState(searchParams.get('classId') ?? '');
  const [chosenSubject, setChosenSubject] = useState(searchParams.get('subjectId') ?? '');
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<SyllabusChapterItem | null>(null);

  // A teacher starts on a class they teach. A coordinator has none, so they start on the first class.
  const own = teaching.data?.classes[0];
  const settled = !teaching.isLoading && classes.data !== undefined && subjects.data !== undefined;
  const classId = chosenClass || (settled ? own?.classId || classes.data?.[0]?.id || '' : '');
  const subjectId = chosenSubject || (settled ? own?.subjectId || subjects.data?.[0]?.id || '' : '');
  const syllabus = useSyllabusList(classId || null, subjectId || null);

  const chapters = [...(syllabus.data ?? [])].sort((a, b) => a.chapterNumber - b.chapterNumber);
  const today = todayIso();
  const done = chapters.filter((c) => c.status === 'completed').length;
  const planned = chapters.filter((c) => c.targetDate && c.targetDate.slice(0, 10) <= today).length;
  const next = chapters.find((c) => c.status !== 'completed');
  const state = (c: SyllabusChapterItem): { label: string; tone: ChipTone } => {
    if (c.status === 'completed') return { label: 'Done', tone: 'grey' };
    if (c.targetDate && c.targetDate.slice(0, 10) < today) return { label: 'Late', tone: 'amber' };
    return c === next ? { label: 'Next', tone: 'blue' } : { label: 'Later', tone: 'grey' };
  };

  const setStatus = async (c: SyllabusChapterItem, status: SyllabusChapterItem['status']) => {
    try {
      await toggle.mutateAsync({ id: c.id, status });
    } catch (err) {
      toast({ title: `Could not change ${c.title}`, description: getSafeErrorMessage(err), variant: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Syllabus"
        actions={
          <>
            <div className="w-28">
              <SelectInput aria-label="Class" className="h-11" value={classId} onChange={(e) => setChosenClass(e.target.value)}>
                {(classes.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {classLabel(c)}
                  </option>
                ))}
              </SelectInput>
            </div>
            <div className="w-40">
              <SelectInput aria-label="Subject" className="h-11" value={subjectId} onChange={(e) => setChosenSubject(e.target.value)}>
                {(subjects.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </SelectInput>
            </div>
            <Button size="lg" variant="outline" disabled={!classId || !subjectId} onClick={() => setAdding(true)}>
              <Plus className="size-[18px]" /> Add a chapter
            </Button>
          </>
        }
      />
      {syllabus.error ? <AlertBanner variant="error" message={getSafeErrorMessage(syllabus.error)} /> : null}
      {syllabus.isLoading || !settled ? <SkeletonBlock className="h-72" /> : null}

      {syllabus.data && chapters.length > 0 ? (
        <Panel>
          <div className="flex flex-wrap items-center gap-x-10 gap-y-4">
            <Figure value={`${done} of ${plural(chapters.length, 'chapter')}`}>
              {planned > done ? `${plural(planned - done, 'chapter')} behind the plan` : done > planned ? `${plural(done - planned, 'chapter')} ahead of the plan` : 'On time'}
            </Figure>
            <div
              role="img"
              aria-label={`${done} of ${chapters.length} chapters done. The plan for today is ${planned}.`}
              className="grid min-w-60 flex-1 gap-1"
              style={{ gridTemplateColumns: `repeat(${chapters.length}, minmax(0, 1fr))` }}
            >
              {chapters.map((c, i) => (
                <span key={c.id} className={cn('h-5 rounded', i < done ? 'bg-brand-600' : i < planned ? 'bg-amber-300' : 'bg-slate-200')} />
              ))}
            </div>
          </div>
        </Panel>
      ) : null}

      {syllabus.data ? (
        <Panel flush title="Chapters">
          {chapters.length === 0 ? (
            <EmptyLine>No chapters yet. Add them with the dates you plan to finish them.</EmptyLine>
          ) : (
            <DataTable
              min={640}
              columns={[
                { label: 'Chapter', width: 42 },
                { label: 'Planned for', width: 18 },
                { label: 'Status', width: 14 },
                { label: '', width: 26, align: 'right' },
              ]}
            >
              {chapters.map((c) => {
                const s = state(c);
                return (
                  <Row key={c.id}>
                    <NameCell name={`${c.chapterNumber}. ${c.title}`} />
                    <td>{c.targetDate ? formatDateShort(c.targetDate) : '–'}</td>
                    <td>
                      <Chip tone={s.tone}>{s.label}</Chip>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        <RemoveButton label={`Delete chapter ${c.title}`} onClick={() => setDeleting(c)} />
                        {c.status === 'completed' ? (
                          <Button variant="outline" disabled={toggle.isPending} aria-label={`${c.title} is not done yet`} onClick={() => void setStatus(c, 'pending')}>
                            Not done yet
                          </Button>
                        ) : (
                          <Button variant={c === next ? 'primary' : 'outline'} disabled={toggle.isPending} aria-label={`Mark ${c.title} as done`} onClick={() => void setStatus(c, 'completed')}>
                            Mark as done
                          </Button>
                        )}
                      </div>
                    </td>
                  </Row>
                );
              })}
            </DataTable>
          )}
        </Panel>
      ) : null}

      <Modal open={adding} onOpenChange={setAdding} title="Add a chapter">
        {adding ? <ChapterForm classId={classId} subjectId={subjectId} firstNumber={(chapters[chapters.length - 1]?.chapterNumber ?? 0) + 1} /> : null}
      </Modal>
      {deleting ? <RemoveDialog title="Delete chapter" name={deleting.title} onClose={() => setDeleting(null)} onRemove={() => remove.mutateAsync(deleting.id)} /> : null}
    </div>
  );
}

/** Stays open after saving, so a whole year can be typed in one go. */
function ChapterForm({ classId, subjectId, firstNumber }: { classId: string; subjectId: string; firstNumber: number }) {
  const { toast } = useToast();
  const years = useAcademicYears();
  const add = useAddSyllabusChapter();
  const [number, setNumber] = useState(String(firstNumber));
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayIso);
  const [error, setError] = useState<string | null>(null);
  const year = years.data?.find((y) => y.isCurrent) ?? years.data?.[0];

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const chapterNumber = Number(number);
    if (!year) return setError('Create an academic year first.');
    if (title.trim().length < 2) return setError('Enter the name of the chapter.');
    if (!Number.isInteger(chapterNumber) || chapterNumber < 1) return setError('Enter the chapter number.');
    try {
      await add.mutateAsync({ academicYearId: year.id, classId, subjectId, chapterNumber, title: title.trim(), targetDate: date });
      toast({ title: `${title.trim()} added`, variant: 'success' });
      setNumber(String(chapterNumber + 1));
      setTitle('');
      document.getElementById('ch-title')?.focus();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };
  return (
    <form onSubmit={(event) => void save(event)} className="space-y-3.5">
      <div className="grid grid-cols-[90px_minmax(0,1fr)] gap-3">
        <FieldWrapper label="Number" htmlFor="ch-number" required>
          <Input id="ch-number" type="number" min={1} value={number} onChange={(e) => setNumber(e.target.value)} />
        </FieldWrapper>
        <FieldWrapper label="Chapter" htmlFor="ch-title" required>
          <Input id="ch-title" value={title} placeholder="Fractions" onChange={(e) => setTitle(e.target.value)} />
        </FieldWrapper>
      </div>
      <FieldWrapper label="Finish by" htmlFor="ch-date" required>
        <Input id="ch-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
      </FieldWrapper>
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <Button type="submit" size="lg" className="w-full" isLoading={add.isPending}>
        Add chapter
      </Button>
    </form>
  );
}
