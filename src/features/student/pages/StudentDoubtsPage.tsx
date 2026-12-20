import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { useSubjects } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { Chip } from '@/shared/components/ui/Kit';
import { formatDateShort } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { useStudentGoals } from '../hooks/useGoals';
import { usePostStudentDoubt, useStudentDoubts } from '../hooks/useStudent';
import { postDoubtSchema, type PostDoubtInput } from '../schemas/studentSchemas';

export function StudentDoubtsPage() {
  const { toast } = useToast();
  const goals = useStudentGoals();
  const allSubjects = useSubjects();
  const doubts = useStudentDoubts();
  const post = usePostStudentDoubt();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<PostDoubtInput>({ resolver: zodResolver(postDoubtSchema), defaultValues: { subjectId: '', chapter: '', question: '' } });
  const { errors } = form.formState;
  // The student's own subjects. The school's whole list is only for a class without teachers yet.
  const own = (goals.data?.subjects ?? []).map((s) => ({ id: s.subjectId, name: s.subjectName }));
  const subjects = own.length > 0 ? own : (allSubjects.data ?? []);

  const save = async (values: PostDoubtInput) => {
    setError(null);
    try {
      await post.mutateAsync(values);
      toast({ title: 'Your question is with your teacher', variant: 'success' });
      form.reset({ subjectId: values.subjectId, chapter: '', question: '' });
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-[15px]">
      <PageHeader title="Ask your teacher" />
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-highlight-soft px-4 py-3 text-highlight">
        <span>Want an answer now?</span>
        <Link to="/student/ai-doubts" className="inline-flex h-11 items-center rounded-[10px] bg-white px-4 font-semibold">
          Ask the AI helper
        </Link>
      </div>
      <form onSubmit={form.handleSubmit(save)} className="space-y-3.5 rounded-[18px] bg-slate-100 p-4" noValidate>
        <div className="grid grid-cols-2 gap-3">
          <FieldWrapper label="Subject" htmlFor="dq-subject" required error={errors.subjectId ? 'Choose a subject' : undefined}>
            <SelectInput id="dq-subject" className="h-12" hasError={Boolean(errors.subjectId)} {...form.register('subjectId')}>
              <option value="">Choose</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
          <FieldWrapper label="Chapter" htmlFor="dq-chapter" required error={errors.chapter ? 'Enter the chapter' : undefined}>
            <Input id="dq-chapter" className="h-12" hasError={Boolean(errors.chapter)} {...form.register('chapter')} />
          </FieldWrapper>
        </div>
        <FieldWrapper label="Your question" htmlFor="dq-question" required error={errors.question ? 'Write at least 5 letters' : undefined}>
          <Textarea id="dq-question" rows={4} className="text-base" hasError={Boolean(errors.question)} {...form.register('question')} />
        </FieldWrapper>
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <Button type="submit" size="lg" className="h-12 w-full text-base" isLoading={post.isPending}>
          <Send className="size-4" /> Send to my teacher
        </Button>
      </form>

      <section>
        <h2 className="text-lg font-semibold">Your questions</h2>
        {doubts.error ? <AlertBanner variant="error" message={getSafeErrorMessage(doubts.error)} /> : null}
        {doubts.isLoading ? <SkeletonBlock className="mt-2 h-24" /> : null}
        {doubts.data?.length === 0 ? <p className="py-3 text-slate-600">You have not asked anything yet.</p> : null}
        {(doubts.data ?? []).map((d) => (
          <article key={d.id} className="border-b border-hairline py-3.5">
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold break-words">{d.question}</p>
              <Chip tone={d.status === 'resolved' ? 'blue' : 'grey'}>{d.status === 'resolved' ? 'Answered' : 'Waiting'}</Chip>
            </div>
            <p className="text-sm text-slate-600">
              {d.subjectName}, {formatDateShort(d.createdAt)}
            </p>
            {d.teacherReply ? <p className="mt-2 rounded-xl bg-[#c8f0f7] px-4 py-3 break-words whitespace-pre-wrap text-[#0b2f3d]">{d.teacherReply}</p> : null}
          </article>
        ))}
      </section>
    </div>
  );
}
