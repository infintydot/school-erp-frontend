import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BookOpen, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { useAcademicYears, useClasses, useSubjects } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { formatDateShort } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import {
  useAddSyllabusChapter,
  useDeleteSyllabusChapter,
  useSyllabusList,
  useToggleSyllabusStatus,
} from '../hooks/useSubjectTeacher';
import { syllabusChapterSchema, type SyllabusChapterInput } from '../schemas/subjectTeacherSchemas';

export function SyllabusTrackerPage() {
  const { toast } = useToast();
  const years = useAcademicYears();
  const classes = useClasses();
  const subjects = useSubjects();
  const addChapter = useAddSyllabusChapter();
  const toggleStatus = useToggleSyllabusStatus();
  const deleteChapter = useDeleteSyllabusChapter();
  const [formErr, setFormErr] = useState<string | null>(null);

  const form = useForm<SyllabusChapterInput>({
    resolver: zodResolver(syllabusChapterSchema),
    defaultValues: {
      academicYearId: '',
      classId: '',
      subjectId: '',
      chapterNumber: 1,
      title: '',
      targetDate: new Date().toISOString().slice(0, 10),
    },
  });

  useEffect(() => {
    const current = years.data?.find((y) => y.isCurrent) ?? years.data?.[0];
    if (current && !form.getValues('academicYearId')) {
      form.setValue('academicYearId', current.id);
    }
    if (classes.data?.[0]?.id && !form.getValues('classId')) {
      form.setValue('classId', classes.data[0].id);
    }
    if (subjects.data?.[0]?.id && !form.getValues('subjectId')) {
      form.setValue('subjectId', subjects.data[0].id);
    }
  }, [years.data, classes.data, subjects.data, form]);

  const activeClassId = form.watch('classId') || classes.data?.[0]?.id || null;
  const activeSubjectId = form.watch('subjectId') || subjects.data?.[0]?.id || null;
  const syllabus = useSyllabusList(activeClassId, activeSubjectId);

  const chapters = syllabus.data ?? [];
  const completedCount = chapters.filter((c) => c.status === 'completed').length;
  const pacePct = chapters.length > 0 ? Math.round((completedCount / chapters.length) * 100) : 0;

  const onSubmit = async (vals: SyllabusChapterInput) => {
    setFormErr(null);
    try {
      await addChapter.mutateAsync(vals);
      toast({ title: 'Chapter Added', description: vals.title, variant: 'success' });
      form.reset({
        ...vals,
        chapterNumber: vals.chapterNumber + 1,
        title: '',
      });
    } catch (err) {
      setFormErr(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Portion & Syllabus Pace Tracker"
        subtitle="Track completed vs pending lessons and share live teaching pace with Management."
        badge={<Badge tone="teal">{pacePct}% Completed</Badge>}
      />

      {syllabus.error ? <AlertBanner variant="error" message={getSafeErrorMessage(syllabus.error)} /> : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Add Syllabus Chapter" action={<BookOpen className="h-4 w-4 text-teal-700" />} />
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
              <FieldWrapper label="Class" required error={form.formState.errors.classId?.message}>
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
                      {s.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
              <div className="grid grid-cols-3 gap-2">
                <FieldWrapper label="Ch #" required error={form.formState.errors.chapterNumber?.message}>
                  <Input type="number" {...form.register('chapterNumber', { valueAsNumber: true })} />
                </FieldWrapper>
                <div className="col-span-2">
                  <FieldWrapper label="Target Date" required error={form.formState.errors.targetDate?.message}>
                    <Input type="date" {...form.register('targetDate')} />
                  </FieldWrapper>
                </div>
              </div>
              <FieldWrapper label="Chapter Title" required error={form.formState.errors.title?.message}>
                <Input placeholder="Trigonometry Applications" {...form.register('title')} />
              </FieldWrapper>
              <Button type="submit" className="w-full" isLoading={addChapter.isPending}>
                <Plus className="h-4 w-4" /> Add Portion Unit
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title={`Teaching Pace (${completedCount}/${chapters.length})`}
            description="Click status to update topic completion directly in the school database."
          />
          <CardContent className="space-y-4">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-600 transition-all"
                style={{ width: `${pacePct}%` }}
              />
            </div>

            <div className="divide-y divide-slate-100">
              {chapters.map((ch) => (
                <div key={ch.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Ch {ch.chapterNumber}: {ch.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {ch.subjectName ?? 'Subject'} • Target: {formatDateShort(ch.targetDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant={ch.status === 'completed' ? 'secondary' : 'outline'}
                      onClick={() =>
                        void toggleStatus.mutateAsync({
                          id: ch.id,
                          status: ch.status === 'completed' ? 'pending' : 'completed',
                        })
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {ch.status === 'completed' ? 'Completed' : 'Mark Done'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Delete chapter ${ch.title}`}
                      onClick={async () => {
                        try {
                          await deleteChapter.mutateAsync(ch.id);
                          toast({ title: 'Chapter Deleted', description: ch.title, variant: 'success' });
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
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
