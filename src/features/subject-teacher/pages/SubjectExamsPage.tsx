import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { FileSpreadsheet, Plus, Send, ShieldCheck } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import {
  useAcademicYears,
  useClasses,
  useStudentsList,
  useSubjects,
} from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { formatDateShort } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { useAssignHomework, useCreateExam, useCreatedExams } from '../hooks/useSubjectTeacher';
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
  const assignHomework = useAssignHomework();
  const [formErr, setFormErr] = useState<string | null>(null);
  const [hwClassId, setHwClassId] = useState('');
  const [hwSubjectId, setHwSubjectId] = useState('');
  const [hwTitle, setHwTitle] = useState('');
  const [hwDueDate, setHwDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [hwDesc, setHwDesc] = useState('');
  const [hwErr, setHwErr] = useState<string | null>(null);
  const [hwPostedList, setHwPostedList] = useState<
    { id: string; title: string; dueDate: string; desc: string }[]
  >([]);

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

  const onSubmit = async (vals: CreateExamInput) => {
    setFormErr(null);
    try {
      const created = await createExam.mutateAsync(vals);
      toast({
        title: 'Exam Created',
        description: `${created.title} is ready for bulk marks entry.`,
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
        title="Assigned Classes & Exams"
        subtitle="Create Daily, Monthly, Quarterly, or Half-Yearly exams and open Excel-style bulk marks entry."
        badge={
          <Badge tone="emerald">
            <ShieldCheck className="h-3 w-3" /> Fees Strictly Hidden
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
                  <Input type="number" {...form.register('maxMarks', { valueAsNumber: true })} />
                </FieldWrapper>
                <FieldWrapper label="Date" required error={form.formState.errors.examDate?.message}>
                  <Input type="date" {...form.register('examDate')} />
                </FieldWrapper>
              </div>
              <Button type="submit" className="w-full" isLoading={createExam.isPending}>
                <Plus className="h-4 w-4" /> Create Exam
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Created Exams & Subject Roster"
            description="Select an exam to enter marks and run Smart Bucketing (<40 / 40–89 / 90+)."
          />
          <CardContent className="space-y-4">
            {(exams.data ?? []).length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                Create an exam on the left, or open Marks &amp; Buckets directly with an exam UUID.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                {(exams.data ?? []).map((e) => (
                  <div key={e.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{e.title}</p>
                      <p className="text-xs text-slate-500 capitalize">
                        {e.examType.replace('_', ' ')} • Max {e.maxMarks} • {formatDateShort(e.examDate)}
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

      {/* Assign Homework */}
      <Card>
        <CardHeader
          title="Assign Subject Homework"
          description="Publish daily homework directly to the Student Portal feed."
        />
        <CardContent className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            {hwErr ? <AlertBanner variant="error" message={hwErr} /> : null}
            <div className="grid grid-cols-2 gap-3">
              <FieldWrapper label="Class" required>
                <SelectInput value={hwClassId} onChange={(e) => setHwClassId(e.target.value)}>
                  <option value="">Select class</option>
                  {(classes.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      Grade {c.gradeName}-{c.section}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper label="Subject" required>
                <SelectInput value={hwSubjectId} onChange={(e) => setHwSubjectId(e.target.value)}>
                  <option value="">Select subject</option>
                  {(subjects.data ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FieldWrapper label="Homework Title" required>
                <Input
                  value={hwTitle}
                  onChange={(e) => setHwTitle(e.target.value)}
                  placeholder="Exercise 4.2 Q1–Q10"
                />
              </FieldWrapper>
              <FieldWrapper label="Due Date" required>
                <Input
                  type="date"
                  value={hwDueDate}
                  onChange={(e) => setHwDueDate(e.target.value)}
                />
              </FieldWrapper>
            </div>
            <FieldWrapper label="Instructions" required>
              <Textarea
                value={hwDesc}
                onChange={(e) => setHwDesc(e.target.value)}
                placeholder="Solve all quadratic equation word problems in homework notebook..."
              />
            </FieldWrapper>
            <Button
              type="button"
              isLoading={assignHomework.isPending}
              onClick={async () => {
                setHwErr(null);
                const effectiveClass = hwClassId || classes.data?.[0]?.id || '';
                const effectiveSubject = hwSubjectId || subjects.data?.[0]?.id || '';
                if (!effectiveClass || !effectiveSubject) {
                  setHwErr('Select both class and subject.');
                  return;
                }
                if (hwTitle.trim().length < 3 || hwDesc.trim().length < 5) {
                  setHwErr('Enter a title (min 3 chars) and instructions (min 5 chars).');
                  return;
                }
                try {
                  const created = await assignHomework.mutateAsync({
                    classId: effectiveClass,
                    subjectId: effectiveSubject,
                    title: hwTitle.trim(),
                    description: hwDesc.trim(),
                    dueDate: hwDueDate,
                  });
                  setHwPostedList((prev) => [
                    {
                      id: created.id,
                      title: created.title,
                      dueDate: created.dueDate,
                      desc: created.description,
                    },
                    ...prev,
                  ]);
                  toast({
                    title: 'Homework Assigned',
                    description: `${hwTitle.trim()} published to Student Portal.`,
                    variant: 'success',
                  });
                  setHwTitle('');
                  setHwDesc('');
                } catch (err) {
                  setHwErr(getSafeErrorMessage(err));
                }
              }}
            >
              <Send className="h-3.5 w-3.5" /> Assign Homework
            </Button>
          </div>
          <div className="space-y-2 lg:col-span-7">
            <p className="text-xs font-semibold text-slate-600">Published Homework (Session)</p>
            {hwPostedList.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                No homework assigned in this session yet.
              </p>
            ) : (
              hwPostedList.map((hw) => (
                <div key={hw.id} className="rounded-xl border border-slate-200/80 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-slate-900">{hw.title}</strong>
                    <Badge tone="teal">Due {formatDateShort(hw.dueDate)}</Badge>
                  </div>
                  {hw.desc ? <p className="mt-1 text-slate-600">{hw.desc}</p> : null}
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
