import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { AnnouncementsFeedCard } from '@/shared/components/AnnouncementsFeedCard';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, Textarea } from '@/shared/components/ui/FormControls';
import { EmptyLine, Note, Panel, Split } from '@/shared/components/ui/Kit';
import { formatDateTime } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { ChildSwitcher } from '../components/ChildSwitcher';
import { useBookPta, useChildOverview, useChildTeacherNotes } from '../hooks/useParent';
import { useSelectedChild } from '../hooks/useSelectedChild';
import { bookPtaSchema, type BookPtaInput } from '../schemas/parentSchemas';

export function ParentPtaPage() {
  const { childrenList, selectedChildId, setSelectedChildId } = useSelectedChild();
  const overview = useChildOverview(selectedChildId);
  const notes = useChildTeacherNotes(selectedChildId);
  const name = overview.data?.classTeacherName;
  const teacher = name && name !== '—' ? name : 'the class teacher';

  return (
    <div className="mx-auto max-w-5xl space-y-4 text-[15px]">
      <PageHeader title="Notes & meetings" />
      <ChildSwitcher childrenList={childrenList} selectedId={selectedChildId} onSelect={setSelectedChildId} />
      <Split even>
        <div className="min-w-0 space-y-5">
          <Panel flush title={`Notes from ${teacher}`}>
            {notes.error ? (
              <div className="p-5">
                <AlertBanner variant="error" message={getSafeErrorMessage(notes.error)} />
              </div>
            ) : null}
            {notes.isLoading ? <SkeletonBlock className="m-5 h-24" /> : null}
            {notes.data?.length === 0 ? <EmptyLine>No notes yet.</EmptyLine> : null}
            {(notes.data ?? []).map((n) => (
              <article key={n.id} className="border-t border-hairline px-5 py-3.5 sm:px-6">
                <h3 className="font-sans text-[15px] font-semibold">{n.title}</h3>
                <p className="break-words whitespace-pre-wrap text-slate-700">{n.message}</p>
                <p className="text-[13px] text-slate-600">{formatDateTime(n.sentAt)}</p>
              </article>
            ))}
          </Panel>
          <AnnouncementsFeedCard limit={5} />
        </div>
        <AskMeeting key={selectedChildId} childId={selectedChildId} teacher={teacher} />
      </Split>
    </div>
  );
}

function AskMeeting({ childId, teacher }: { childId: string | null; teacher: string }) {
  const book = useBookPta(childId);
  const [error, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const form = useForm<BookPtaInput>({ resolver: zodResolver(bookPtaSchema), defaultValues: { requestedSlot: '', agenda: '' } });
  const { errors } = form.formState;
  const save = async (values: BookPtaInput) => {
    setError(null);
    if (!childId) return setError('No child is linked to you yet.');
    try {
      await book.mutateAsync(values);
      setAsked(values.requestedSlot);
      form.reset();
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError));
    }
  };
  return (
    <Panel title={`Meet ${teacher}`}>
      {asked ? (
        <Note tone="amber">
          <strong className="block font-semibold">You asked for {formatDateTime(asked)}.</strong> {teacher.charAt(0).toUpperCase() + teacher.slice(1)} has not confirmed it yet.
        </Note>
      ) : null}
      <form onSubmit={form.handleSubmit(save)} className="space-y-3.5" noValidate>
        <FieldWrapper label="Day and time" htmlFor="pm-slot" required error={errors.requestedSlot ? 'Choose a day and time' : undefined}>
          <Input id="pm-slot" type="datetime-local" className="h-12" hasError={Boolean(errors.requestedSlot)} {...form.register('requestedSlot')} />
        </FieldWrapper>
        <FieldWrapper label="What would you like to talk about?" htmlFor="pm-agenda" required error={errors.agenda ? 'Write at least 5 letters' : undefined}>
          <Textarea id="pm-agenda" rows={4} hasError={Boolean(errors.agenda)} {...form.register('agenda')} />
        </FieldWrapper>
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <Button type="submit" size="lg" className="h-12 w-full text-base" isLoading={book.isPending}>
          Ask for this meeting
        </Button>
      </form>
    </Panel>
  );
}
