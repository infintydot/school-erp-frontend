import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { Calendar, FileSpreadsheet, List, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { ScheduleCalendar } from '@/shared/components/ui/ScheduleCalendar';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import {
  useAcademicYears,
  useClasses,
  useStudentsList,
  useSubjects,
} from '@/features/school-admin/hooks/useSchoolAdmin';
import { AnnouncementsFeedCard } from '@/shared/components/AnnouncementsFeedCard';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { formatDateShort } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import {
  useCreateExam,
  useCreatedExams,
  useDeleteExam,
} from '../hooks/useSubjectTeacher';
import { ExamSectionsEditor } from '../components/ExamSectionsEditor';
import { readSections, sectionsMax, type SectionDraft } from '../examSections';
import { createExamSchema, type CreateExamInput } from '../schemas/subjectTeacherSchemas';

export function SubjectExamsPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const years = useAcademicYears();
  const classes = useClasses();
  const subjects = useSubjects();
  const students = useStudentsList();
  const exams = useCreatedExams();
  const createExam = useCreateExam();
  const deleteExam = useDeleteExam();
  const [formErr, setFormErr] = useState<string | null>(null);
  const [sections, setSections] = useState<SectionDraft[]>([]);
  const [examViewMode, setExamViewMode] = useState<'list' | 'calendar'>('calendar');
  const [selectedExamCalDate, setSelectedExamCalDate] = useState<string | null>(
    new Date().toISOString().slice(0, 10),
  );
  const form = useForm<CreateExamInput>({
    resolver: zodResolver(createExamSchema),
    defaultValues: {
      academicYearId: '',
      classId: '',
      subjectId: '',
      title: '',
      examType: 'monthly',
      maxMarks: 100,
      examDate: new Date().toISOString().slice(0, 10),
    },
  });

  useEffect(() => {
    const current = years.data?.find((y) => y.isCurrent) ?? years.data?.[0];
    if (current && !form.getValues('academicYearId')) {
      form.setValue('academicYearId', current.id);
    }
  }, [years.data, form]);

  const changeSections = (next: SectionDraft[]) => {
    setSections(next);
    if (next.length > 0) form.setValue('maxMarks', sectionsMax(next));
  };

  const onSubmit = async (vals: CreateExamInput) => {
    setFormErr(null);
    const parsed = readSections(sections);
    if (parsed.error !== null) {
      setFormErr(parsed.error);
      return;
    }
    try {
      const created = await createExam.mutateAsync({ ...vals, sections: parsed.sections });
      toast({
        title: 'Exam Created',
        description: `${created.title} is ready for marks entry.`,
        variant: 'success',
      });
      form.reset({ ...vals, title: '' });
    } catch (err) {
      setFormErr(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Subject Instruction"
        title="Assigned Classes & Exams"
        subtitle="Schedule subject assessments, enter marks, and run performance grouping."
        badge={
          <Badge tone="emerald">
            <ShieldCheck className="h-3 w-3" /> Academic View
          </Badge>
        }
      />

      {classes.error ? <AlertBanner variant="error" message={getSafeErrorMessage(classes.error)} /> : null}
      {subjects.error ? <AlertBanner variant="error" message={getSafeErrorMessage(subjects.error)} /> : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Create Subject Exam" action={<FileSpreadsheet className="h-4 w-4 text-teal-700" />} />
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
              {formErr ? <AlertBanner variant="error" message={formErr} /> : null}
              <FieldWrapper
                label="Academic Year"
                required
                error={form.formState.errors.academicYearId?.message}
              >
                <SelectInput {...form.register('academicYearId')}>
                  <option value="">Select academic year</option>
                  {(years.data ?? []).map((y) => (
                    <option key={y.id} value={y.id}>
                      {y.name} {y.isCurrent ? '(Current)' : ''}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper label="Class & Section" required error={form.formState.errors.classId?.message}>
                <SelectInput {...form.register('classId')}>
                  <option value="">Select class</option>
                  {(classes.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      Grade {c.gradeName}-{c.section}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper label="Subject" required error={form.formState.errors.subjectId?.message}>
                <SelectInput {...form.register('subjectId')}>
                  <option value="">Select subject</option>
                  {(subjects.data ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper label="Exam Title" required error={form.formState.errors.title?.message}>
                <Input placeholder="Monthly Test — Algebra" {...form.register('title')} />
              </FieldWrapper>
              <div className="grid grid-cols-3 gap-2">
                <FieldWrapper label="Exam Type" required>
                  <SelectInput {...form.register('examType')}>
                    <option value="daily">Daily</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="half_yearly">Half-Yearly</option>
                    <option value="annual">Annual</option>
                  </SelectInput>
                </FieldWrapper>
                <FieldWrapper label="Max Marks" required error={form.formState.errors.maxMarks?.message}>
                  <Input
                    type="number"
                    readOnly={sections.length > 0}
                    {...form.register('maxMarks', { valueAsNumber: true })}
                  />
                </FieldWrapper>
                <FieldWrapper label="Date" required error={form.formState.errors.examDate?.message}>
                  <Input type="date" {...form.register('examDate')} />
                </FieldWrapper>
              </div>
              <ExamSectionsEditor value={sections} onChange={changeSections} />
              <Button type="submit" className="w-full" isLoading={createExam.isPending}>
                <Plus className="h-4 w-4" /> Create Exam
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Created Exams & Subject Roster"
            description="Open an exam to enter marks and publish them to students and parents."
            action={
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setExamViewMode('list')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                    examViewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <List className="h-3.5 w-3.5" /> List
                </button>
                <button
                  type="button"
                  onClick={() => setExamViewMode('calendar')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                    examViewMode === 'calendar' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" /> Calendar
                </button>
              </div>
            }
          />
          <CardContent className="space-y-4">
            {examViewMode === 'calendar' ? (
              <div className="space-y-3">
                <ScheduleCalendar
                  selectedDate={selectedExamCalDate}
                  onSelectDate={(iso) => {
                    setSelectedExamCalDate(iso);
                    form.setValue('examDate', iso);
                  }}
                  getEventsForDate={(isoDate) =>
                    (exams.data ?? [])
                      .filter((ex) => ex.examDate === isoDate)
                      .map((ex) => ({
                        id: ex.id,
                        title: ex.title,
                        subtitle: `Max ${ex.maxMarks}`,
                        tone: 'indigo' as const,
                      }))
                  }
                />
                {selectedExamCalDate ? (
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
                    <div className="flex items-center justify-between bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700">
                      <span>Exams on {formatDateShort(selectedExamCalDate)}</span>
                      <span>
                        {(exams.data ?? []).filter((e) => e.examDate === selectedExamCalDate).length} exam(s)
                      </span>
                    </div>
                    {(exams.data ?? []).filter((e) => e.examDate === selectedExamCalDate).length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-500">
                        No exams scheduled on {formatDateShort(selectedExamCalDate)}.
                      </p>
                    ) : (
                      (exams.data ?? [])
                        .filter((e) => e.examDate === selectedExamCalDate)
                        .map((e) => (
                          <div key={e.id} className="flex items-center justify-between gap-3 px-4 py-3">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">{e.title}</p>
                              <p className="text-xs text-slate-500 capitalize">
                                {e.examType.replace('_', ' ')} • Max {e.maxMarks} • {formatDateShort(e.examDate)}
                                {e.marksPublishedAt ? ' • Marks published' : ''}
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => navigate(`/subject-teacher/marks?examId=${encodeURIComponent(e.id)}`)}
                            >
                              Enter Marks
                            </Button>
                          </div>
                        ))
                    )}
                  </div>
                ) : null}
              </div>
            ) : (exams.data ?? []).length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                No exams yet. Create one with the form.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                {(exams.data ?? []).map((e) => (
                  <div key={e.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{e.title}</p>
                      <p className="text-xs text-slate-500 capitalize">
                        {e.examType.replace('_', ' ')} • Max {e.maxMarks} • {formatDateShort(e.examDate)}
                                {e.marksPublishedAt ? ' • Marks published' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate(`/subject-teacher/marks?examId=${encodeURIComponent(e.id)}`)}
                      >
                        Enter Marks
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete exam ${e.title}`}
                        onClick={async () => {
                          try {
                            await deleteExam.mutateAsync(e.id);
                            toast({ title: 'Exam Deleted', description: e.title, variant: 'success' });
                          } catch (err) {
                            toast({
                              title: 'Delete Failed',
                              description: getSafeErrorMessage(err),
                              variant: 'error',
                            });
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-semibold text-slate-700">
                Subject Roster Preview ({students.data?.length ?? 0} students)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(students.data ?? []).slice(0, 12).map((s) => (
                  <Badge key={s.id} tone="slate">
                    {s.rollNumber} • {s.fullName}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <AnnouncementsFeedCard limit={4} />
    </div>
  );
}
