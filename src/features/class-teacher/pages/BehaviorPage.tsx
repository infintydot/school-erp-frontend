import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Star, Trash2 } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { useClasses, useStudentsList } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, StarRating } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { formatDateTime } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import {
  useBehaviorHistory,
  useDeleteBehavior,
  useSubmitBehavior,
} from '../hooks/useClassTeacher';
import { behaviorRatingSchema, type BehaviorRatingInput } from '../schemas/classTeacherSchemas';

export function BehaviorPage() {
  const { toast } = useToast();
  const classes = useClasses();
  const students = useStudentsList();
  const submitBehavior = useSubmitBehavior();
  const deleteBehavior = useDeleteBehavior();
  const [formErr, setFormErr] = useState<string | null>(null);

  const form = useForm<BehaviorRatingInput>({
    resolver: zodResolver(behaviorRatingSchema),
    defaultValues: { studentId: '', category: 'discipline', rating: 5, remarks: '' },
  });

  const rating = form.watch('rating');
  const watchedStudentId = form.watch('studentId');
  const selectedStudent = (students.data ?? []).find((s) => s.id === watchedStudentId);
  const history = useBehaviorHistory(
    watchedStudentId || students.data?.[0]?.id || null,
    selectedStudent?.fullName ?? students.data?.[0]?.fullName,
  );

  const onSubmit = async (vals: BehaviorRatingInput) => {
    setFormErr(null);
    const student = students.data?.find((s) => s.id === vals.studentId);
    const studentName = student?.fullName ?? 'Student';
    const classId = student?.classId || classes.data?.[0]?.id || '';
    if (!classId) {
      setFormErr('Selected student is not assigned to a class yet.');
      return;
    }
    try {
      await submitBehavior.mutateAsync({ payload: vals, classId });
      toast({
        title: '5-Star Rating Saved',
        description: `${studentName} updated — visible immediately in Parent Portal.`,
        variant: 'success',
      });
      form.reset({ ...vals, remarks: '' });
    } catch (err) {
      setFormErr(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="5-Star Behavior & Activity Rating"
        subtitle="Publish discipline, sports, and extracurricular star ratings straight to Parent Portal."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Rate Student Conduct / Activity" action={<Star className="h-4 w-4 text-amber-500" />} />
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {formErr ? <AlertBanner variant="error" message={formErr} /> : null}
              <FieldWrapper label="Student" required error={form.formState.errors.studentId?.message}>
                <SelectInput {...form.register('studentId')}>
                  <option value="">Select student</option>
                  {(students.data ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} (Roll {s.rollNumber})
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper label="Category" required>
                <SelectInput {...form.register('category')}>
                  <option value="discipline">Discipline</option>
                  <option value="conduct">Conduct</option>
                  <option value="sports">Sports &amp; Athletics</option>
                  <option value="extracurricular">Extracurricular / Arts</option>
                  <option value="participation">Class Participation</option>
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper label="Star Rating" required error={form.formState.errors.rating?.message}>
                <div className="flex items-center gap-3 pt-1">
                  <StarRating
                    value={Number(rating)}
                    onChange={(v) => form.setValue('rating', v, { shouldValidate: true })}
                  />
                  <span className="text-xs font-semibold text-slate-700">{rating} / 5</span>
                </div>
              </FieldWrapper>
              <FieldWrapper label="Teacher Observation" required error={form.formState.errors.remarks?.message}>
                <Textarea placeholder="Led morning assembly and helped peers..." {...form.register('remarks')} />
              </FieldWrapper>
              <Button type="submit" className="w-full" isLoading={submitBehavior.isPending}>
                Save Rating
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader title="Recent Behavior Updates" description="Persisted rating history for the selected student." />
          <CardContent className="divide-y divide-slate-100 p-0">
            {(history.data ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No ratings submitted in this session.</p>
            ) : (
              (history.data ?? []).map((b) => (
                <div key={b.id} className="flex items-start justify-between gap-3 px-5 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{b.studentName}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{b.remarks}</p>
                    <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(b.createdAt)}</p>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="text-right">
                      <StarRating value={b.rating} readOnly />
                      <Badge tone="teal" className="mt-1 capitalize">{b.category}</Badge>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label="Delete rating"
                      onClick={async () => {
                        try {
                          await deleteBehavior.mutateAsync({
                            id: b.id,
                            studentId: b.studentId,
                          });
                          toast({ title: 'Rating Deleted', variant: 'success' });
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
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
