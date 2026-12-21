import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { useReviewFlag, useSafetyFlags, type SafetyFlag } from '@/shared/lib/aiSafety';
import { formatDateTime } from '@/shared/lib/formatters';
import { plural } from '@/shared/lib/labels';
import { AlertBanner } from './ui/AlertBanner';
import { Button } from './ui/Button';
import { SkeletonBlock } from './ui/DataDisplay';
import { FieldWrapper, Textarea } from './ui/FormControls';
import { Chip, Choice, EmptyLine, Note, Panel } from './ui/Kit';
import { Modal } from './ui/Modal';

const CATEGORY: Record<string, string> = {
  self_harm: 'May hurt themselves',
  abuse: 'May not be safe',
  bullying: 'Bullying',
  violence: 'Someone may get hurt',
  wrong: 'Wrong answer',
  unsuitable: 'Not right for students',
  upsetting: 'Upset the student',
  other: 'Other',
};

/** On the first page after signing in, so an alert does not wait until someone opens the AI page. */
export function AiAlertNotice({ to }: { to: string }) {
  const alerts = (useSafetyFlags('open').data ?? []).filter((flag) => flag.kind === 'alert');
  if (alerts.length === 0) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-700 px-5 py-4 text-white">
      <span>
        <strong className="font-semibold">{alerts.length === 1 ? 'A student may need help.' : `${alerts.length} students’ messages may need help.`}</strong> The AI helper was sent a worrying
        message.
      </span>
      <Link to={to} className="inline-flex h-11 items-center rounded-[10px] bg-white px-4 font-semibold text-rose-700">
        See it now
      </Link>
    </div>
  );
}

/** Worrying messages and reported answers. The server decides which ones this person may see. */
export function AiFlags() {
  const [show, setShow] = useState<'open' | 'all'>('open');
  const flags = useSafetyFlags(show);
  const [closing, setClosing] = useState<SafetyFlag | null>(null);
  const list = flags.data ?? [];
  return (
    <Panel
      flush
      title="Alerts and reports"
      sub="Worrying messages first, then answers that students reported."
      action={
        <Choice
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            { value: 'open', label: 'To check' },
            { value: 'all', label: 'All' },
          ]}
        />
      }
    >
      {flags.error ? <AlertBanner variant="error" message={getSafeErrorMessage(flags.error)} /> : null}
      {flags.isLoading ? <SkeletonBlock className="m-5 h-24" /> : null}
      {flags.isSuccess && list.length === 0 ? <EmptyLine>{show === 'open' ? 'Nothing to check.' : 'No alerts or reports yet.'}</EmptyLine> : null}
      {list.map((flag) => (
        <article key={flag.id} className="space-y-3 border-t border-hairline px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <Chip tone={flag.kind === 'alert' && !flag.reviewedAt ? 'alert' : 'grey'}>{CATEGORY[flag.category] ?? flag.category}</Chip>
            <strong className="font-semibold">
              {flag.studentName}
              {flag.className ? `, ${flag.className}` : ''}
            </strong>
            <span className="text-sm text-slate-600">
              {flag.subjectName ? `${flag.subjectName}, ` : ''}
              {formatDateTime(flag.createdAt)}
            </span>
          </div>
          <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm break-words whitespace-pre-wrap">{flag.question}</p>
          {flag.answer ? (
            <details className="text-sm">
              <summary className="min-h-8 cursor-pointer font-semibold text-brand-700">The AI’s answer</summary>
              <p className="mt-1 break-words whitespace-pre-wrap text-slate-700">{flag.answer}</p>
            </details>
          ) : null}
          {flag.studentNote ? <p className="text-sm break-words">The student wrote: {flag.studentNote}</p> : null}
          {flag.reviewedAt ? (
            <p className="text-sm break-words text-slate-600">
              Checked {formatDateTime(flag.reviewedAt)}. {flag.reviewNote}
            </p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">
                Parent: {flag.parentName},{' '}
                <a href={`tel:${flag.parentPhone}`} className="font-semibold text-brand-700">
                  {flag.parentPhone}
                </a>
              </p>
              <Button variant="outline" aria-label={`Mark the message from ${flag.studentName} as checked`} onClick={() => setClosing(flag)}>
                Mark as checked
              </Button>
            </div>
          )}
        </article>
      ))}
      {list.length > 0 ? <p className="border-t border-hairline px-5 py-4 text-sm text-slate-600 sm:px-6">{plural(list.length, 'message')}</p> : null}
      <Modal open={closing !== null} onOpenChange={(open) => !open && setClosing(null)} title="Mark as checked" description="Write what was done. It is kept with the message.">
        {closing ? <ReviewForm flag={closing} onDone={() => setClosing(null)} /> : null}
      </Modal>
    </Panel>
  );
}

function ReviewForm({ flag, onDone }: { flag: SafetyFlag; onDone: () => void }) {
  const { toast } = useToast();
  const review = useReviewFlag();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | undefined>();
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (note.trim().length < 3) return setError('Write what was done.');
    try {
      await review.mutateAsync({ id: flag.id, note: note.trim() });
      toast({ title: 'Marked as checked', variant: 'success' });
      onDone();
    } catch (cause) {
      setError(getSafeErrorMessage(cause));
    }
  };
  return (
    <form noValidate className="space-y-4" onSubmit={(event) => void submit(event)}>
      {flag.kind === 'alert' ? <Note tone="amber">Speak to the student before you close this. If they may be in danger, call 1098 or 112.</Note> : null}
      <FieldWrapper label="What was done" htmlFor="flag-note" required error={error}>
        <Textarea
          id="flag-note"
          rows={3}
          maxLength={1000}
          hasError={Boolean(error)}
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            setError(undefined);
          }}
        />
      </FieldWrapper>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" isLoading={review.isPending}>
          Save
        </Button>
      </div>
    </form>
  );
}
