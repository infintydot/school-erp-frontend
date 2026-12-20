import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { EmptyLine, Note, Panel, RemoveButton, RemoveDialog, Split } from '@/shared/components/ui/Kit';
import { formatDateTime } from '@/shared/lib/formatters';
import { classLabel } from '@/shared/lib/labels';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { useOwnClasses } from '../hooks/useOwnClasses';
import { useBroadcastHistory, useDeleteBroadcast, useSendBroadcast } from '../hooks/useClassTeacher';
import { parentBroadcastSchema, type ParentBroadcastInput } from '../schemas/classTeacherSchemas';
import type { ClassTeacherBroadcastLog } from '../types/classTeacherTypes';

export function BroadcastsPage() {
  const { own, isSuccess } = useOwnClasses();
  const remove = useDeleteBroadcast();
  const [chosen, setChosen] = useState('');
  const [deleting, setDeleting] = useState<ClassTeacherBroadcastLog | null>(null);
  const current = own.find((c) => c.id === chosen) ?? own[0];
  const classId = current?.id ?? '';
  const history = useBroadcastHistory(classId || null);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Messages to parents"
        actions={
          own.length > 1 ? (
            <div className="w-32">
              <SelectInput aria-label="Class" className="h-11" value={classId} onChange={(e) => setChosen(e.target.value)}>
                {own.map((c) => (
                  <option key={c.id} value={c.id}>
                    {classLabel(c)}
                  </option>
                ))}
              </SelectInput>
            </div>
          ) : undefined
        }
      />
      {isSuccess && !current ? <Note tone="amber">Only a class teacher can write to parents, and you have no class of your own yet. The school office can set this.</Note> : null}
      {current ? (
      <Split even>
        <MessageForm key={classId} classId={classId} className={classLabel(current)} />
        <Panel flush title="Sent">
          {history.error ? (
            <div className="p-5">
              <AlertBanner variant="error" message={getSafeErrorMessage(history.error)} />
            </div>
          ) : null}
          {history.isLoading ? <SkeletonBlock className="m-5 h-32" /> : null}
          {history.data?.length === 0 ? <EmptyLine>No messages sent yet.</EmptyLine> : null}
          {(history.data ?? []).map((m) => (
            <article key={m.id} className="border-t border-hairline px-5 py-3 sm:px-6">
              <h3 className="font-sans text-sm font-semibold">{m.title}</h3>
              <p className="break-words whitespace-pre-wrap text-slate-700">{m.message}</p>
              <div className="flex items-center justify-between gap-3 text-[13px] text-slate-600">
                {formatDateTime(m.sentAt)}
                <RemoveButton label={`Delete ${m.title}`} onClick={() => setDeleting(m)} />
              </div>
            </article>
          ))}
        </Panel>
      </Split>
      ) : null}
      {deleting ? (
        <RemoveDialog title="Delete message" name={deleting.title} onClose={() => setDeleting(null)} onRemove={() => remove.mutateAsync({ id: deleting.id, classId })} />
      ) : null}
    </div>
  );
}

function MessageForm({ classId, className }: { classId: string; className: string }) {
  const { toast } = useToast();
  const send = useSendBroadcast();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<ParentBroadcastInput>({
    resolver: zodResolver(parentBroadcastSchema),
    defaultValues: { classId, category: 'general', title: '', message: '' },
  });
  const { errors } = form.formState;
  const save = async (values: ParentBroadcastInput) => {
    setError(null);
    try {
      await send.mutateAsync(values);
      toast({ title: `Sent to the parents of ${className}`, variant: 'success' });
      form.reset({ ...values, title: '', message: '' });
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError));
    }
  };
  return (
    <Panel title="New message">
      <form onSubmit={form.handleSubmit(save)} className="space-y-3.5" noValidate>
        <FieldWrapper label="Title" htmlFor="ms-title" required error={errors.title ? 'Enter a title of at least 3 letters' : undefined}>
          <Input id="ms-title" className="h-11" placeholder="Bring chart paper on Tuesday" hasError={Boolean(errors.title)} {...form.register('title')} />
        </FieldWrapper>
        <FieldWrapper label="Message" htmlFor="ms-body" required error={errors.message ? 'Write a message of at least 5 letters' : undefined}>
          <Textarea id="ms-body" rows={4} hasError={Boolean(errors.message)} {...form.register('message')} />
        </FieldWrapper>
        {errors.classId ? <AlertBanner variant="error" message="You have no class yet. Ask the school office." /> : null}
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <Button type="submit" size="lg" className="h-12 w-full text-base" isLoading={send.isPending}>
          <Send className="size-4" /> Send to {className}
        </Button>
      </form>
    </Panel>
  );
}
