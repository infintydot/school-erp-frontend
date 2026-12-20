import { useState } from 'react';
import { Send } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { Avatar, Choice, EmptyLine, Note, Panel, Split } from '@/shared/components/ui/Kit';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/formatters';
import { useResolveDoubt, useTeacherDoubts } from '../hooks/useSubjectTeacher';
import type { DoubtTicketItem } from '../types/subjectTeacherTypes';

export function DoubtQueuePage() {
  const doubts = useTeacherDoubts();
  const [show, setShow] = useState<'pending' | 'resolved'>('pending');
  const [subject, setSubject] = useState('');
  const [pickedId, setPickedId] = useState<string | null>(null);

  const all = doubts.data ?? [];
  const subjects = [...new Set(all.map((d) => d.subjectName))].sort();
  const mine = all.filter((d) => !subject || d.subjectName === subject);
  const waiting = mine.filter((d) => d.status === 'pending').length;
  const items = mine
    .filter((d) => d.status === show)
    // The student who has waited longest comes first. Answers show the newest first.
    .sort((a, b) => (show === 'pending' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)));
  const picked = items.find((d) => d.id === pickedId) ?? items[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Student doubts"
        actions={
          subjects.length > 1 ? (
            <div className="w-44">
              <SelectInput aria-label="Subject" className="h-11" value={subject} onChange={(e) => setSubject(e.target.value)}>
                <option value="">All subjects</option>
                {subjects.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </SelectInput>
            </div>
          ) : undefined
        }
      />
      {doubts.error ? <AlertBanner variant="error" message={getSafeErrorMessage(doubts.error)} /> : null}
      <Split className="lg:grid-cols-[minmax(320px,1fr)_minmax(0,1.7fr)]">
        <Panel flush title={show === 'pending' ? 'Oldest first' : 'Answered'}>
          <div className="px-5 pb-3.5 sm:px-6">
            <Choice
              label="Show"
              grow
              value={show}
              onChange={(value) => {
                setShow(value);
                setPickedId(null);
              }}
              options={[
                { value: 'pending', label: `Waiting ${doubts.data ? waiting : ''}` },
                { value: 'resolved', label: 'Answered' },
              ]}
            />
          </div>
          {doubts.isLoading ? <SkeletonBlock className="m-5 h-32" /> : null}
          {doubts.data && items.length === 0 ? <EmptyLine>{show === 'pending' ? 'No one is waiting for an answer.' : 'No answers yet.'}</EmptyLine> : null}
          {items.map((d) => {
            const on = d.id === picked?.id;
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setPickedId(d.id);
                  document.getElementById('doubt')?.scrollIntoView({ block: 'nearest' });
                }}
                className={cn('block w-full cursor-pointer border-t border-hairline px-5 py-3.5 text-left sm:px-6', on ? 'bg-brand-50/60' : 'hover:bg-slate-50')}
              >
                <span className={cn('block font-semibold', on && 'text-brand-700')}>
                  {d.studentName}, {d.subjectName}
                </span>
                <span className="mt-0.5 line-clamp-2 text-slate-700">{d.question}</span>
                <span className="mt-0.5 block text-[13px] text-slate-600">{formatDateTime(d.createdAt)}</span>
              </button>
            );
          })}
        </Panel>
        {picked ? <Doubt key={picked.id} doubt={picked} onAnswered={() => setPickedId(null)} /> : null}
      </Split>
    </div>
  );
}

function Doubt({ doubt, onAnswered }: { doubt: DoubtTicketItem; onAnswered: () => void }) {
  const { toast } = useToast();
  const resolve = useResolveDoubt();
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState<string | null>(null);
  const send = async () => {
    if (answer.trim().length < 5) return setError('Write an answer of at least 5 letters.');
    setError(null);
    try {
      await resolve.mutateAsync({ id: doubt.id, reply: answer.trim() });
      toast({ title: `Answer sent to ${doubt.studentName}`, variant: 'success' });
      onAnswered();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };
  return (
    <Panel id="doubt">
      <div className="flex items-center gap-3">
        <Avatar name={doubt.studentName} className="size-12" />
        <div>
          <h2 className="text-lg font-semibold">{doubt.studentName}</h2>
          <p className="text-slate-600">
            {doubt.subjectName}
            {doubt.chapter ? `, ${doubt.chapter}` : ''}
          </p>
        </div>
      </div>
      <Note className="text-base break-words whitespace-pre-wrap text-slate-900">{doubt.question}</Note>
      {doubt.status === 'resolved' ? (
        <div>
          <p className="mb-1.5 font-semibold">Your answer</p>
          <Note tone="blue" className="break-words whitespace-pre-wrap">
            {doubt.teacherReply}
          </Note>
        </div>
      ) : (
        <>
          <FieldWrapper label="Your answer" htmlFor="doubt-answer">
            <Textarea id="doubt-answer" rows={7} value={answer} placeholder="Explain it step by step" onChange={(e) => setAnswer(e.target.value)} />
          </FieldWrapper>
          {error ? <AlertBanner variant="error" message={error} /> : null}
          <Button size="lg" isLoading={resolve.isPending} onClick={() => void send()}>
            <Send className="size-4" /> Send answer
          </Button>
        </>
      )}
    </Panel>
  );
}
