import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { ExamSectionsEditor } from '@/features/subject-teacher/components/ExamSectionsEditor';
import { readSections, sectionsMax, type SectionDraft } from '@/features/subject-teacher/examSections';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { EmptyLine, Fact, Note, Panel, RemoveButton, RemoveDialog, Split } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { cn } from '@/shared/lib/cn';
import { addDays, classLabel, dayLabel, EXAM_TYPES, mondayOf, plural, todayIso } from '@/shared/lib/labels';
import { hasSubAdminDept } from '@/shared/types/auth';
import {
  useAcademicYears,
  useClasses,
  useCreateSchoolExam,
  useDeleteSchoolExam,
  useSchoolExams,
  useStaffList,
  useSubjects,
  useUpdateSchoolExam,
} from '../hooks/useSchoolAdmin';
import type { SchoolExamItem } from '../types/schoolAdminTypes';

/** Two exams in one hall at the same time. */
function findClashes(exams: SchoolExamItem[]): Array<[SchoolExamItem, SchoolExamItem]> {
  const pairs: Array<[SchoolExamItem, SchoolExamItem]> = [];
  exams.forEach((a, i) => {
    for (const b of exams.slice(i + 1)) {
      const sameHall = a.roomNumber && a.roomNumber.trim().toLowerCase() === b.roomNumber?.trim().toLowerCase();
      if (!sameHall || a.examDate !== b.examDate || !a.startTime || !a.endTime || !b.startTime || !b.endTime) continue;
      if (a.startTime < b.endTime && b.startTime < a.endTime) pairs.push([a, b]);
    }
  });
  return pairs;
}

export function ExamTimetablePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const classes = useClasses();
  const subjects = useSubjects();
  const staff = useStaffList();
  const [classFilter, setClassFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [chosenWeek, setChosenWeek] = useState<string | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<SchoolExamItem | null>(null);
  const exams = useSchoolExams({ examType: typeFilter || undefined });
  const deleteExam = useDeleteSchoolExam();

  const canManage =
    user?.effectiveRoles.includes('SCHOOL_ADMIN') ||
    user?.effectiveRoles.includes('EXAM_COORDINATOR') ||
    hasSubAdminDept(user, 'exams');

  const all = exams.data ?? [];
  const today = todayIso();
  // Open on the week with the next exam, so the page is never empty without a reason.
  const next = all.map((e) => e.examDate).filter((d) => d >= mondayOf(today)).sort()[0];
  const week = chosenWeek ?? mondayOf(next ?? today);
  const inWeek = all.filter((e) => e.examDate >= week && e.examDate < addDays(week, 7) && (!classFilter || e.classId === classFilter));
  const days = [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(week, n)).filter((day, n) => n < 5 || inWeek.some((e) => e.examDate === day));
  const rows = (classes.data ?? []).filter((c) => inWeek.some((e) => e.classId === c.id));
  const picked = inWeek.find((e) => e.id === pickedId) ?? inWeek[0];
  const clashes = findClashes(inWeek);
  const clashing = new Set(clashes.flat().map((e) => e.id));

  const className = (id: string) => {
    const c = classes.data?.find((item) => item.id === id);
    return c ? classLabel(c) : 'Class';
  };
  const subjectName = (id: string) => subjects.data?.find((s) => s.id === id)?.name ?? 'Exam';
  const move = (count: number) => {
    setChosenWeek(addDays(week, count * 7));
    setPickedId(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Exam timetable"
        actions={
          <>
            <div className="w-40">
              <SelectInput aria-label="Type of exam" className="h-11" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="">All exams</option>
                {EXAM_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </SelectInput>
            </div>
            {canManage ? (
              <Button size="lg" onClick={() => setAdding(days.includes(today) ? today : week)}>
                <Plus className="size-[18px]" /> Add an exam
              </Button>
            ) : null}
          </>
        }
      />
      {exams.error ? <AlertBanner variant="error" message={getSafeErrorMessage(exams.error)} /> : null}

      <div className="flex flex-wrap items-center gap-2.5">
        <Button size="lg" variant="outline" className="px-3" aria-label="Week before" onClick={() => move(-1)}>
          <ChevronLeft className="size-5" />
        </Button>
        <Button size="lg" variant="outline" className="px-3" aria-label="Next week" onClick={() => move(1)}>
          <ChevronRight className="size-5" />
        </Button>
        <h2 className="text-lg font-semibold">
          {dayLabel(week, { day: 'numeric', month: 'short' })} to {dayLabel(days[days.length - 1]!, { day: 'numeric', month: 'short', year: 'numeric' })}
        </h2>
        <span className="text-sm text-slate-600">{plural(inWeek.length, 'exam')}</span>
        <div className="w-36 sm:ml-auto">
          <SelectInput aria-label="Class" className="h-11" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="">All classes</option>
            {(classes.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {classLabel(c)}
              </option>
            ))}
          </SelectInput>
        </div>
      </div>

      {clashes.map(([a, b]) => (
        <Note key={`${a.id}-${b.id}`} tone="amber" className="flex flex-wrap items-center gap-3">
          <span className="min-w-60 flex-1">
            <strong className="font-semibold">
              {a.roomNumber} is booked twice on {dayLabel(a.examDate, { weekday: 'long' })} at {a.startTime! > b.startTime! ? a.startTime : b.startTime}.
            </strong>{' '}
            Move {className(a.classId)} or {className(b.classId)}.
          </span>
          <Button variant="outline" onClick={() => setPickedId(a.id)}>
            Open {className(a.classId)} {subjectName(a.subjectId)}
          </Button>
        </Note>
      ))}

      {exams.isLoading || classes.isLoading ? (
        <SkeletonBlock className="h-96" />
      ) : inWeek.length === 0 ? (
        <Panel flush>
          <EmptyLine>No exams in this week. {all.length === 0 && canManage ? 'Add the first one.' : 'Use the arrows to see other weeks.'}</EmptyLine>
        </Panel>
      ) : (
        <Split className="lg:grid-cols-[minmax(0,2.4fr)_minmax(290px,1fr)]">
          <Panel flush>
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[720px] table-fixed text-left text-sm">
                <thead>
                  <tr className="[&>*]:border-b [&>*]:border-slate-300 [&>*]:px-1.5 [&>*]:py-2.5 [&>*]:text-[13px] [&>*]:font-semibold [&>*]:text-slate-600">
                    <th scope="col" className="w-20 pl-5!">
                      Class
                    </th>
                    {days.map((day) => (
                      <th key={day} scope="col" className={day === today ? 'text-brand-700!' : undefined}>
                        {dayLabel(day, { weekday: 'short', day: 'numeric' })}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => (
                    <tr key={c.id} className="[&>*]:h-20 [&>*]:border-b [&>*]:border-hairline [&>*]:p-1.5 [&>*]:align-top last:[&>*]:border-b-0">
                      <th scope="row" className="pt-3.5! pl-5! font-semibold">
                        {classLabel(c)}
                      </th>
                      {days.map((day) => (
                        <td key={day}>
                          <div className="space-y-1.5">
                            {inWeek
                              .filter((e) => e.classId === c.id && e.examDate === day)
                              .map((e) => {
                                const on = e.id === picked?.id;
                                return (
                                  <button
                                    key={e.id}
                                    type="button"
                                    aria-pressed={on}
                                    onClick={() => {
                                      setPickedId(e.id);
                                      document.getElementById('exam')?.scrollIntoView({ block: 'nearest' });
                                    }}
                                    className={cn(
                                      'hyphens-auto break-words',
                                      'w-full cursor-pointer rounded-[9px] border border-transparent px-2.5 py-2 text-left text-[13px] leading-snug',
                                      on ? 'bg-brand-700 text-white' : clashing.has(e.id) ? 'border-amber-500 bg-amber-100 text-amber-800' : 'bg-slate-100 hover:bg-slate-200',
                                    )}
                                  >
                                    <span className="block text-sm font-semibold">{subjectName(e.subjectId)}</span>
                                    {e.startTime ? (
                                      <span className="block">
                                        {e.startTime}
                                        {e.endTime ? `–${e.endTime}` : ''}
                                      </span>
                                    ) : null}
                                    {e.roomNumber ? <span className="block truncate">{e.roomNumber}</span> : null}
                                  </button>
                                );
                              })}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          {picked ? (
            <Panel id="exam" title={`${className(picked.classId)} ${subjectName(picked.subjectId)}`} sub={picked.title}>
              {canManage ? (
                <ExamForm key={picked.id} exam={picked} />
              ) : (
                <div className="space-y-2.5">
                  <Fact label="Date">{dayLabel(picked.examDate, { weekday: 'long', day: 'numeric', month: 'long' })}</Fact>
                  <Fact label="Time">{picked.startTime ? `${picked.startTime}–${picked.endTime ?? ''}` : 'Not set'}</Fact>
                  <Fact label="Hall">{picked.roomNumber || 'Not set'}</Fact>
                  <Fact label="Marks">{picked.maxMarks}</Fact>
                  <Fact label="Teacher on duty">{staff.data?.find((s) => s.id === picked.invigilatorStaffId)?.fullName ?? 'Not chosen'}</Fact>
                  <Fact label="Chapters">{picked.chapterTopic || 'Not set'}</Fact>
                </div>
              )}
              {user?.effectiveRoles.includes('EXAM_COORDINATOR') ? (
                <Button size="lg" variant="outline" className="w-full" onClick={() => navigate(`/subject-teacher/marks?examId=${encodeURIComponent(picked.id)}`)}>
                  Open marks
                </Button>
              ) : null}
              {canManage ? (
                <div className="text-center">
                  <RemoveButton onClick={() => setDeleting(picked)}>Delete this exam</RemoveButton>
                </div>
              ) : null}
            </Panel>
          ) : null}
        </Split>
      )}

      <Modal open={adding !== null} onOpenChange={(open) => !open && setAdding(null)} title="Add an exam" maxWidth="max-w-xl">
        {adding !== null ? (
          <ExamForm
            firstDate={adding}
            onSaved={(exam) => {
              setChosenWeek(mondayOf(exam.examDate));
              setPickedId(exam.id);
              setAdding(null);
            }}
          />
        ) : null}
      </Modal>
      {deleting ? (
        <RemoveDialog
          title="Delete exam"
          name={`${className(deleting.classId)} ${subjectName(deleting.subjectId)}, ${deleting.title}`}
          onClose={() => setDeleting(null)}
          onRemove={() => deleteExam.mutateAsync(deleting.id)}
        />
      ) : null}
    </div>
  );
}

/** Changes one exam, or adds one when none is given. Use the exam id as the key. */
function ExamForm({ exam, firstDate, onSaved }: { exam?: SchoolExamItem; firstDate?: string; onSaved?: (exam: { id: string; examDate: string }) => void }) {
  const { toast } = useToast();
  const years = useAcademicYears();
  const classes = useClasses();
  const subjects = useSubjects();
  const staff = useStaffList();
  const create = useCreateSchoolExam();
  const update = useUpdateSchoolExam();
  const [yearId, setYearId] = useState('');
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState(exam?.title ?? '');
  const [examType, setExamType] = useState<SchoolExamItem['examType']>(exam?.examType ?? 'quarterly');
  const [examDate, setExamDate] = useState(exam?.examDate ?? firstDate ?? todayIso());
  const [startTime, setStartTime] = useState(exam ? (exam.startTime ?? '') : '09:30');
  const [endTime, setEndTime] = useState(exam ? (exam.endTime ?? '') : '12:30');
  const [room, setRoom] = useState(exam?.roomNumber ?? '');
  const [teacherId, setTeacherId] = useState(exam?.invigilatorStaffId ?? '');
  const [marks, setMarks] = useState(String(exam?.maxMarks ?? 100));
  const [chapters, setChapters] = useState(exam?.chapterTopic ?? '');
  const [sections, setSections] = useState<SectionDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const year = yearId || years.data?.find((y) => y.isCurrent)?.id || years.data?.[0]?.id || '';
  const total = sections.length > 0 ? sectionsMax(sections) : Number(marks);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!exam && (!year || !classId || !subjectId)) return setError('Choose the year, class and subject.');
    if (title.trim().length < 2) return setError('Give the exam a name.');
    if (!(total > 0)) return setError('Enter the marks.');
    if (startTime && endTime && endTime <= startTime) return setError('The exam must end after it starts.');
    const details = {
      title: title.trim(),
      examType,
      examDate,
      startTime: startTime || null,
      endTime: endTime || null,
      roomNumber: room.trim() || null,
      invigilatorStaffId: teacherId || null,
      maxMarks: total,
      chapterTopic: chapters.trim() || null,
    };
    try {
      if (exam) {
        await update.mutateAsync({ examId: exam.id, changes: details });
        toast({ title: 'Exam saved', variant: 'success' });
      } else {
        const parsed = readSections(sections);
        if (parsed.error !== null) return setError(parsed.error);
        const made = await create.mutateAsync({ ...details, academicYearId: year, classId, subjectId, sections: parsed.sections });
        toast({ title: 'Exam added', variant: 'success' });
        onSaved?.({ id: made.id, examDate });
      }
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <form onSubmit={(event) => void save(event)} className="space-y-3.5">
      {exam ? null : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Class" htmlFor="ex-class" required>
              <SelectInput id="ex-class" value={classId} onChange={(e) => setClassId(e.target.value)}>
                <option value="">Choose</option>
                {(classes.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {classLabel(c)}
                  </option>
                ))}
              </SelectInput>
            </FieldWrapper>
            <FieldWrapper label="Subject" htmlFor="ex-subject" required>
              <SelectInput id="ex-subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                <option value="">Choose</option>
                {(subjects.data ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </SelectInput>
            </FieldWrapper>
          </div>
          <FieldWrapper label="Academic year" htmlFor="ex-year" required>
            <SelectInput id="ex-year" value={year} onChange={(e) => setYearId(e.target.value)}>
              {(years.data ?? []).map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
        </>
      )}
      <div className="grid grid-cols-2 gap-3">
        <FieldWrapper label="Name" htmlFor="ex-name" required>
          <Input id="ex-name" value={title} placeholder="Half-yearly exam" onChange={(e) => setTitle(e.target.value)} />
        </FieldWrapper>
        <FieldWrapper label="Type" htmlFor="ex-type">
          <SelectInput id="ex-type" value={examType} onChange={(e) => setExamType(e.target.value as SchoolExamItem['examType'])}>
            {EXAM_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </SelectInput>
        </FieldWrapper>
      </div>
      <FieldWrapper label="Date" htmlFor="ex-date" required>
        <Input id="ex-date" type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
      </FieldWrapper>
      <div className="grid grid-cols-2 gap-3">
        <FieldWrapper label="Starts" htmlFor="ex-start">
          <Input id="ex-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        </FieldWrapper>
        <FieldWrapper label="Ends" htmlFor="ex-end">
          <Input id="ex-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
        </FieldWrapper>
        <FieldWrapper label="Hall" htmlFor="ex-hall">
          <Input id="ex-hall" value={room} placeholder="Hall A" onChange={(e) => setRoom(e.target.value)} />
        </FieldWrapper>
        <FieldWrapper label="Marks" htmlFor="ex-marks" required>
          <Input
            id="ex-marks"
            type="number"
            min={1}
            max={1000}
            value={sections.length > 0 ? total : marks}
            readOnly={sections.length > 0}
            onChange={(e) => setMarks(e.target.value)}
          />
        </FieldWrapper>
      </div>
      <FieldWrapper label="Teacher on duty" htmlFor="ex-teacher">
        <SelectInput id="ex-teacher" value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
          <option value="">Choose later</option>
          {(staff.data ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.fullName}
            </option>
          ))}
        </SelectInput>
      </FieldWrapper>
      <FieldWrapper label="Chapters" htmlFor="ex-chapters">
        <Textarea id="ex-chapters" className="min-h-16" value={chapters} placeholder="Chapters 1 to 5" onChange={(e) => setChapters(e.target.value)} />
      </FieldWrapper>
      {exam ? null : <ExamSectionsEditor value={sections} onChange={setSections} />}
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <Button type="submit" size="lg" className="w-full" isLoading={create.isPending || update.isPending}>
        {exam ? 'Save changes' : 'Add exam'}
      </Button>
    </form>
  );
}
