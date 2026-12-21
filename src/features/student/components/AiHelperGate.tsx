import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Textarea } from '@/shared/components/ui/FormControls';
import { Choice, Note, Panel } from '@/shared/components/ui/Kit';
import { REPORT_REASONS, useAcceptAiNotice, useReportAnswer, type ReportReason } from '@/shared/lib/aiSafety';
import type { StudentAiToday } from '@/shared/types/aiDoubts';

/** What has to happen before this student can chat. Null when they can. */
export function AiHelperGate({ today }: { today: StudentAiToday }) {
  if (today.consent === 'missing') {
    return (
      <Note tone="amber">
        <strong className="block font-semibold">A parent must agree first.</strong>
        Ask your parent to sign in and open AI helper, or to sign the form at the school office. Until then you can{' '}
        <AskTeacher />.
      </Note>
    );
  }
  if (today.consent === 'declined') {
    return (
      <Note>
        <strong className="block font-semibold">The AI helper is not turned on for you.</strong>
        Your parent or school decided this. You can still <AskTeacher />.
      </Note>
    );
  }
  return today.noticeAccepted ? null : <AiNotice />;
}

function AskTeacher() {
  return (
    <Link to="/student/doubts" className="font-semibold underline">
      ask your teacher
    </Link>
  );
}

function AiNotice() {
  const accept = useAcceptAiNotice();
  return (
    <Panel title="Before you start">
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <strong className="font-semibold">You are talking to an AI, not a person.</strong> It does not know you.
        </li>
        <li>It can be wrong. Check important answers with your book or your teacher.</li>
        <li>Do not write your phone number, address, passwords or photos, or anything private about other people.</li>
        <li>Use it to understand your lessons, not to copy your homework.</li>
        <li>If an answer is wrong or makes you uncomfortable, select Report. Your school will look at it.</li>
        <li>If you write that you or someone else may be in danger, your school is told so that a person can help.</li>
      </ul>
      <p>
        <Link to="/ai-privacy" className="font-semibold text-brand-700 underline">
          Read more about AI and privacy
        </Link>
      </p>
      {accept.error ? <AlertBanner variant="error" message={getSafeErrorMessage(accept.error)} /> : null}
      <Button size="lg" isLoading={accept.isPending} onClick={() => accept.mutate()}>
        I understand
      </Button>
    </Panel>
  );
}

export function ReportForm({ messageId, onDone }: { messageId: string; onDone: (sent: boolean) => void }) {
  const { toast } = useToast();
  const report = useReportAnswer();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!reason) return setError('Choose what is wrong.');
    setError(null);
    try {
      await report.mutateAsync({ messageId, reason, note: note.trim() || null });
      toast({ title: 'Thank you. Your school will look at it', variant: 'success' });
      onDone(true);
    } catch (cause) {
      setError(getSafeErrorMessage(cause));
    }
  };
  return (
    <form noValidate className="space-y-4" onSubmit={(event) => void submit(event)}>
      <Choice
        label="What is wrong"
        options={REPORT_REASONS}
        value={reason}
        onChange={(next) => {
          setReason(next);
          setError(null);
        }}
      />
      <FieldWrapper label="Tell us more, if you want" htmlFor="report-note">
        <Textarea id="report-note" rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
      </FieldWrapper>
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => onDone(false)}>
          Cancel
        </Button>
        <Button type="submit" isLoading={report.isPending}>
          Send report
        </Button>
      </div>
    </form>
  );
}
