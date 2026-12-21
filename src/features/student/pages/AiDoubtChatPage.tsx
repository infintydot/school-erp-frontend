import { useEffect, useRef, useState } from 'react';
import { ArrowUp, BookOpen } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Note } from '@/shared/components/ui/Kit';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Modal } from '@/shared/components/ui/Modal';
import { Input, SelectInput } from '@/shared/components/ui/FormControls';
import type { ChatMessageView } from '@/shared/types/aiDoubts';
import { AiHelperGate, ReportForm } from '../components/AiHelperGate';
import { useAiDoubtHistory, useAiQuestionsToday, useAskAiDoubt, useEscalateAiDoubt } from '../hooks/useAiDoubts';
import { useStudentGoals } from '../hooks/useGoals';

function Answer({
  message,
  onAskTeacher,
  onPractise,
  onReport,
  busy,
  noneLeft,
}: {
  message: ChatMessageView;
  onAskTeacher: () => void;
  onPractise: () => void;
  onReport: (() => void) | null;
  busy: boolean;
  noneLeft: boolean;
}) {
  const sources = [...new Set(message.sources.map((s) => `${s.title}, ${s.chapter}`))];
  return (
    <article className="max-w-[94%] space-y-2.5">
      <p className={`rounded-[18px] rounded-bl ${message.mode === 'support' ? 'bg-amber-100 text-amber-900' : 'bg-highlight-soft'} px-4 py-3.5 leading-relaxed break-words whitespace-pre-wrap`}>{message.content}</p>
      {sources.length > 0 ? (
        <p className="flex items-start gap-2 text-sm text-slate-600">
          <BookOpen className="mt-0.5 size-[18px] shrink-0" /> From {sources.join('; ')}
        </p>
      ) : message.mode === 'syllabus_fallback' ? (
        <p className="text-sm text-slate-600">Not from your teacher’s notes. Check it with your teacher.</p>
      ) : null}
      {message.mode !== 'blocked' && message.mode !== 'support' ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="lg" variant="outline" disabled={busy || noneLeft} onClick={onPractise}>
            Give me practice questions
          </Button>
          {message.escalatedTicketId ? (
            <span className="text-sm font-semibold text-brand-700">Sent to your teacher</span>
          ) : (
            <Button size="lg" variant="outline" disabled={busy} onClick={onAskTeacher}>
              Send to my teacher
            </Button>
          )}
          {onReport ? (
            <button type="button" onClick={onReport} className="min-h-11 cursor-pointer px-2 text-sm font-semibold text-slate-600 hover:underline">
              Report
            </button>
          ) : (
            <span className="px-2 text-sm text-slate-600">Reported</span>
          )}
        </div>
      ) : null}
    </article>
  );
}

export function AiDoubtChatPage() {
  const goals = useStudentGoals();
  const subjects = (goals.data?.subjects ?? []).map((s) => ({ id: s.subjectId, name: s.subjectName }));
  // A question from another page is ready to send, after the student checks the subject.
  const sent = useLocation().state as { question?: string; subjectId?: string } | null;
  const [picked, setPicked] = useState<string | null>(sent?.subjectId ?? null);
  const subjectId = subjects.find((s) => s.id === picked)?.id ?? subjects[0]?.id ?? null;
  const history = useAiDoubtHistory(subjectId);
  const ask = useAskAiDoubt(subjectId);
  const todayQuery = useAiQuestionsToday();
  const today = todayQuery.data;
  const noneLeft = today?.remaining === 0;
  const ready = today?.consent === 'granted' && today.noticeAccepted;
  const [reporting, setReporting] = useState<string | null>(null);
  const [reported, setReported] = useState<string[]>([]);
  const escalate = useEscalateAiDoubt(subjectId);
  const [question, setQuestion] = useState(sent?.question ?? '');
  const [chapter, setChapter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    endRef.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'end' });
  }, [history.data?.length, ask.isPending]);

  const send = (text: string, chapterName: string) => {
    const trimmed = text.trim();
    if (!subjectId || !trimmed || ask.isPending || noneLeft) return;
    setError(null);
    ask.mutate(
      { question: trimmed, chapter: chapterName.trim() || null },
      { onSuccess: () => setQuestion(''), onError: (err) => setError(getSafeErrorMessage(err)) },
    );
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4 text-[15px]">
      <PageHeader title="AI helper" subtitle="Answers come from your teacher’s notes first." />
      {goals.error ? <AlertBanner variant="error" message={getSafeErrorMessage(goals.error)} /> : null}
      {todayQuery.error ? <AlertBanner variant="error" message={getSafeErrorMessage(todayQuery.error)} /> : null}
      {goals.isLoading || todayQuery.isLoading ? <SkeletonBlock className="h-96" /> : null}
      {today ? <AiHelperGate today={today} /> : null}
      {ready && goals.data && subjects.length === 0 ? <p className="rounded-[14px] bg-slate-100 px-4 py-5 text-slate-700">Your subjects show here once your class has its teachers.</p> : null}

      {ready && subjectId ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <SelectInput aria-label="Subject" className="h-11" value={subjectId} onChange={(event) => setPicked(event.target.value)}>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </SelectInput>
            <Input aria-label="Chapter, if you know it" placeholder="Chapter, if you know it" className="h-11" value={chapter} onChange={(event) => setChapter(event.target.value)} />
          </div>

          <div className="flex min-h-48 flex-col gap-4">
            {history.error ? <AlertBanner variant="error" message={getSafeErrorMessage(history.error)} /> : null}
            {history.isLoading ? <SkeletonBlock className="h-40" /> : null}
            {history.data?.length === 0 && !ask.isPending ? <p className="text-slate-600">Ask anything about this subject.</p> : null}
            {(history.data ?? []).map((message) =>
              message.role === 'user' ? (
                <p key={message.id} className="max-w-[82%] self-end rounded-[18px] rounded-br bg-brand-700 px-4 py-3 break-words whitespace-pre-wrap text-white">
                  {message.content}
                </p>
              ) : (
                <Answer
                  key={message.id}
                  message={message}
                  busy={escalate.isPending || ask.isPending}
                  noneLeft={noneLeft}
                  onReport={reported.includes(message.id) ? null : () => setReporting(message.id)}
                  onAskTeacher={() => {
                    setError(null);
                    escalate.mutate(message.id, { onError: (err) => setError(getSafeErrorMessage(err)) });
                  }}
                  onPractise={() => send(`Give me 2 easy 2-mark practice questions from ${message.chapter ?? 'this topic'}, with short model answers.`, message.chapter ?? '')}
                />
              ),
            )}
            {ask.isPending ? (
              <>
                <p className="max-w-[82%] self-end rounded-[18px] rounded-br bg-brand-700 px-4 py-3 break-words text-white">{ask.variables.question}</p>
                <p role="status" className="text-slate-600">
                  Thinking…
                </p>
              </>
            ) : null}
          </div>
          {error ? <AlertBanner variant="error" message={error} /> : null}
          {today && noneLeft ? (
            <Note tone="amber">
              <strong className="font-semibold">You have asked all your questions for today.</strong> You can ask {today.limit} more tomorrow, or{' '}
              <Link to="/student/doubts" className="font-semibold underline">
                ask your teacher
              </Link>
              .
            </Note>
          ) : today ? (
            <p aria-live="polite" className="text-sm text-slate-600">
              {today.remaining} of {today.limit} questions left today
            </p>
          ) : null}

          <form
            className="sticky bottom-[84px] flex items-end gap-2.5 rounded-[18px] border border-hairline bg-white p-2.5 shadow-panel md:bottom-4"
            onSubmit={(event) => {
              event.preventDefault();
              send(question, chapter);
            }}
          >
            <textarea
              aria-label="Your question"
              placeholder="Type your question"
              rows={Math.min(5, Math.max(1, Math.ceil(question.length / 42)))}
              maxLength={1000}
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.shiftKey) return;
                event.preventDefault();
                send(question, chapter);
              }}
              className="min-h-12 flex-1 resize-none rounded-xl border border-slate-400 px-3.5 py-3 text-base"
            />
            <button
              type="submit"
              aria-label="Send"
              disabled={ask.isPending || noneLeft || question.trim() === ''}
              className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl bg-brand-700 text-white disabled:opacity-50"
            >
              <ArrowUp className="size-[22px]" />
            </button>
          </form>
          <p className="text-center text-sm text-slate-600">
            This is an AI, not a person. It can be wrong.{' '}
            <Link to="/ai-privacy" className="font-semibold underline">
              AI and privacy
            </Link>
          </p>
          <div ref={endRef} className="scroll-mb-40" />
          <Modal open={reporting !== null} onOpenChange={(open) => !open && setReporting(null)} title="Report this answer" description="Your school sees the question, the answer and your name.">
            {reporting ? (
              <ReportForm
                messageId={reporting}
                onDone={(sentReport) => {
                  if (sentReport) setReported((ids) => [...ids, reporting]);
                  setReporting(null);
                }}
              />
            ) : null}
          </Modal>
        </>
      ) : null}
    </div>
  );
}
