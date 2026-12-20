import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { useHomeworkTargets } from '@/features/homework/useHomework';
import { useAcademicYears, useClasses, useSubjects } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Chip, DataTable, EmptyLine, NameCell, Panel, RemoveButton, RemoveDialog, Row, Split } from '@/shared/components/ui/Kit';
import { cn } from '@/shared/lib/cn';
import { formatDateShort } from '@/shared/lib/formatters';
import { classLabel, EXAM_TYPES, todayIso } from '@/shared/lib/labels';
import { ExamSectionsEditor } from '../components/ExamSectionsEditor';
import { readSections, sectionsMax, type SectionDraft } from '../examSections';
import { useCreatedExams, useCreateExam, useDeleteExam } from '../hooks/useSubjectTeacher';
import type { TeacherExamItem } from '../types/subjectTeacherTypes';

export function SubjectExamsPage() {
  const exams = useCreatedExams();
  const classes = useClasses();
  const subjects = useSubjects();
  const remove = useDeleteExam();
  const [deleting, setDeleting] = useState<TeacherExamItem | null>(null);

  const where = (e: TeacherExamItem) => {
    const c = classes.data?.find((item) => item.id === e.classId);
    return `${c ? classLabel(c) : 'Class'} ${subjects.data?.find((s) => s.id === e.subjectId)?.name ?? ''}, out of ${e.maxMarks}`;
  };
  const today = todayIso();
  const all = exams.data ?? [];
  const newest = (list: TeacherExamItem[]) => [...list].sort((a, b) => b.examDate.localeCompare(a.examDate));
  const groups = [
    { title: 'Marks to enter', sub: 'Students and parents see marks only after you publish them.', items: newest(all.filter((e) => e.examDate <= today && !e.marksPublishedAt)), empty: 'No marks are waiting.', main: true },
    { title: 'Coming up', items: newest(all.filter((e) => e.examDate > today && !e.marksPublishedAt)).reverse(), empty: 'No exams are planned.' },
    { title: 'Published', items: newest(all.filter((e) => e.marksPublishedAt)), empty: null },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Exams" />
      {exams.error ? <AlertBanner variant="error" message={getSafeErrorMessage(exams.error)} /> : null}
      <Split>
        <div className="min-w-0 space-y-6">
          {exams.isLoading ? <SkeletonBlock className="h-72" /> : null}
          {exams.data
            ? groups
                .filter((g) => g.items.length > 0 || g.empty)
                .map((g) => (
                  <Panel key={g.title} flush title={g.title} sub={g.sub}>
                    {g.items.length === 0 ? (
                      <EmptyLine>{g.empty}</EmptyLine>
                    ) : (
                      <DataTable
                        min={560}
                        columns={[
                          { label: 'Exam', width: 42 },
                          { label: 'Date', width: 20 },
                          { label: 'Type', width: 16 },
                          { label: '', width: 22, align: 'right' },
                        ]}
                      >
                        {g.items.map((e) => (
                          <Row key={e.id}>
                            <NameCell name={e.title} detail={where(e)} />
                            <td className="whitespace-nowrap">{formatDateShort(e.examDate)}</td>
                            <td>
                              <Chip>{EXAM_TYPES.find((t) => t.value === e.examType)?.label ?? e.examType}</Chip>
                            </td>
                            <td>
                              <div className="flex items-center justify-end gap-2">
                                <RemoveButton label={`Delete ${e.title}, ${where(e)}`} onClick={() => setDeleting(e)} />
                                <Link
                                  to={`/subject-teacher/marks?examId=${encodeURIComponent(e.id)}`}
                                  className={cn(
                                    'inline-flex h-10 items-center rounded-[10px] px-4 font-semibold whitespace-nowrap',
                                    g.main ? 'bg-brand-700 text-white hover:bg-brand-800' : 'border border-slate-300 bg-white text-brand-700 hover:bg-slate-50',
                                  )}
                                >
                                  {g.main ? 'Enter marks' : 'Open'}
                                </Link>
                              </div>
                            </td>
                          </Row>
                        ))}
                      </DataTable>
                    )}
                  </Panel>
                ))
            : null}
        </div>
        <NewExam />
      </Split>
      {deleting ? (
        <RemoveDialog title="Delete exam and its marks" name={`${deleting.title}, ${where(deleting)}`} onClose={() => setDeleting(null)} onRemove={() => remove.mutateAsync(deleting.id)} />
      ) : null}
    </div>
  );
}

function NewExam() {
  const { toast } = useToast();
  const targets = useHomeworkTargets();
  const years = useAcademicYears();
  const create = useCreateExam();
  const [chosen, setChosen] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<TeacherExamItem['examType']>('monthly');
  const [date, setDate] = useState(todayIso);
  const [marks, setMarks] = useState('25');
  const [sections, setSections] = useState<SectionDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const list = targets.data ?? [];
  const target = list[chosen === '' ? 0 : Number(chosen)];
  const year = years.data?.find((y) => y.isCurrent) ?? years.data?.[0];
  const total = sections.length > 0 ? sectionsMax(sections) : Number(marks);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!target || !year) return setError('The school has not given you a class and subject yet.');
    if (title.trim().length < 2) return setError('Give the test a name.');
    if (!Number.isInteger(total) || total < 5 || total > 1000) return setError('Marks must be a whole number from 5 to 1000.');
    const parsed = readSections(sections);
    if (parsed.error !== null) return setError(parsed.error);
    try {
      await create.mutateAsync({
        academicYearId: year.id,
        classId: target.classId,
        subjectId: target.subjectId,
        title: title.trim(),
        examType: type,
        maxMarks: total,
        examDate: date,
        sections: parsed.sections,
      });
      toast({ title: `${title.trim()} added`, variant: 'success' });
      setTitle('');
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <Panel title="New test">
      <form onSubmit={(event) => void save(event)} className="space-y-3.5">
        <FieldWrapper label="Class and subject" htmlFor="nt-target" required>
          <SelectInput id="nt-target" value={chosen === '' ? '0' : chosen} onChange={(e) => setChosen(e.target.value)}>
            {list.length === 0 ? <option value="0">No class yet</option> : null}
            {list.map((t, i) => (
              <option key={`${t.classId}-${t.subjectId}`} value={String(i)}>
                {classLabel(t)} {t.subjectName}
              </option>
            ))}
          </SelectInput>
        </FieldWrapper>
        <FieldWrapper label="Name" htmlFor="nt-name" required>
          <Input id="nt-name" value={title} placeholder="Monthly test, January" onChange={(e) => setTitle(e.target.value)} />
        </FieldWrapper>
        <FieldWrapper label="Type" htmlFor="nt-type">
          <SelectInput id="nt-type" value={type} onChange={(e) => setType(e.target.value as TeacherExamItem['examType'])}>
            {EXAM_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </SelectInput>
        </FieldWrapper>
        <div className="grid grid-cols-2 gap-3">
          <FieldWrapper label="Date" htmlFor="nt-date" required>
            <Input id="nt-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Out of" htmlFor="nt-marks" required>
            <Input id="nt-marks" type="number" value={sections.length > 0 ? total : marks} readOnly={sections.length > 0} onChange={(e) => setMarks(e.target.value)} />
          </FieldWrapper>
        </div>
        <ExamSectionsEditor value={sections} onChange={setSections} />
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <Button type="submit" size="lg" className="w-full" isLoading={create.isPending}>
          Add test
        </Button>
      </form>
    </Panel>
  );
}
