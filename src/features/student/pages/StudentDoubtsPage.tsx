import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { HelpCircle, Send } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { useSubjects } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { formatDateTime } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { usePostStudentDoubt, useStudentDoubts } from '../hooks/useStudent';
import { postDoubtSchema, type PostDoubtInput } from '../schemas/studentSchemas';

export function StudentDoubtsPage() {
  const { toast } = useToast();
  const subjects = useSubjects();
  const doubts = useStudentDoubts();
  const postDoubt = usePostStudentDoubt();
  const [formErr, setFormErr] = useState<string | null>(null);

  const form = useForm<PostDoubtInput>({
    resolver: zodResolver(postDoubtSchema),
    defaultValues: { subjectId: '', chapter: '', question: '' },
  });

  const onSubmit = async (vals: PostDoubtInput) => {
    setFormErr(null);
    try {
      await postDoubt.mutateAsync(vals);
      toast({
        title: 'Doubt Sent to Teacher',
        description: 'Auto-routed to your Subject Teacher queue.',
        variant: 'success',
      });
      form.reset({ subjectId: vals.subjectId, chapter: '', question: '' });
    } catch (err) {
      setFormErr(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ask a Subject Doubt"
        subtitle="Post your question directly to your Subject Teacher queue and revisit resolved answers during exam prep."
      />

      {doubts.error ? <AlertBanner variant="error" message={getSafeErrorMessage(doubts.error)} /> : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Post New Doubt" action={<HelpCircle className="h-4 w-4 text-teal-700" />} />
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
              {formErr ? <AlertBanner variant="error" message={formErr} /> : null}
              <FieldWrapper label="Subject" required error={form.formState.errors.subjectId?.message}>
                <SelectInput {...form.register('subjectId')}>
                  <option value="">Select subject</option>
                  {(subjects.data ?? []).map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper label="Chapter / Topic" required error={form.formState.errors.chapter?.message}>
                <Input placeholder="Quadratic Formula" {...form.register('chapter')} />
              </FieldWrapper>
              <FieldWrapper label="Your Question" required error={form.formState.errors.question?.message}>
                <Textarea placeholder="Explain why discriminant b^2 - 4ac < 0 has no real roots..." {...form.register('question')} />
              </FieldWrapper>
              <Button type="submit" className="w-full" isLoading={postDoubt.isPending}>
                <Send className="h-4 w-4" /> Submit Doubt
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader title="My Doubt History" />
          <CardContent className="divide-y divide-slate-100 p-0">
            {doubts.isLoading ? (
              <div className="p-5"><SkeletonBlock className="h-24" /></div>
            ) : (doubts.data ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No doubts posted yet.</p>
            ) : (
              (doubts.data ?? []).map((d) => (
                <div key={d.id} className="space-y-1.5 px-5 py-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="indigo">{d.subjectName}</Badge>
                    <Badge tone={d.status === 'resolved' ? 'emerald' : 'amber'}>{d.status}</Badge>
                  </div>
                  <p className="text-sm font-medium text-slate-900">{d.question}</p>
                  {d.teacherReply ? (
                    <div className="rounded-xl bg-emerald-50/70 p-3 text-xs text-emerald-950">
                      <strong>Teacher Answer:</strong> {d.teacherReply}
                    </div>
                  ) : null}
                  <p className="text-[11px] text-slate-400">{formatDateTime(d.createdAt)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
