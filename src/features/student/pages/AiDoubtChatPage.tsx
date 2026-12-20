import { useEffect, useRef, useState } from 'react';
import { ArrowUp, BookOpen } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Input, SelectInput } from '@/shared/components/ui/FormControls';
import type { ChatMessageView } from '@/shared/types/aiDoubts';
import { useAiDoubtHistory, useAskAiDoubt, useEscalateAiDoubt } from '../hooks/useAiDoubts';
import { useStudentGoals } from '../hooks/useGoals';

function Answer({
  message,
  onAskTeacher,
  onPractise,
  busy,
}: {
  message: ChatMessageView;
  onAskTeacher: () => void;
  onPractise: () => void;
  busy: boolean;
}) {
  const sources = [...new Set(message.sources.map((s) => `${s.title}, ${s.chapter}`))];
  return (
    <article className="max-w-[94%] space-y-2.5">
      <p className="rounded-[18px] rounded-bl bg-highlight-soft px-4 py-3.5 leading-relaxed break-words whitespace-pre-wrap">{message.content}</p>
      {sources.length > 0 ? (
        <p className="flex items-start gap-2 text-sm text-slate-600">
          <BookOpen className="mt-0.5 size-[18px] shrink-0" /> From {sources.join('; ')}
        </p>
      ) : message.mode === 'syllabus_fallback' ? (
        <p className="text-sm text-slate-600">Not from your teacher’s notes. Check it with your teacher.</p>
      ) : null}
      {message.mode !== 'blocked' ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="lg" variant="outline" disabled={busy} onClick={onPractise}>
            Give me practice questions
          </Button>
          {message.escalatedTicketId ? (
            <span className="text-sm font-semibold text-brand-700">Sent to your teacher</span>
          ) : (
            <Button size="lg" variant="outline" disabled={busy} onClick={onAskTeacher}>
              Send to my teacher
            </Button>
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
    if (!subjectId || !trimmed || ask.isPending) return;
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
      {goals.isLoading ? <SkeletonBlock className="h-96" /> : null}
      {goals.data && subjects.length === 0 ? <p className="rounded-[14px] bg-slate-100 px-4 py-5 text-slate-700">Your subjects show here once your class has its teachers.</p> : null}

      {subjectId ? (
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
              disabled={ask.isPending || question.trim() === ''}
              className="grid size-12 shrink-0 cursor-pointer place-items-center rounded-xl bg-brand-700 text-white disabled:opacity-50"
            >
              <ArrowUp className="size-[22px]" />
            </button>
          </form>
          <div ref={endRef} className="scroll-mb-40" />
        </>
      ) : null}
    </div>
  );
}
