import { useEffect, useMemo, useRef, useState } from 'react';
import { ListChecks, Send, UserRoundCheck } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { KNOWLEDGE_DOC_TYPE_LABELS, type ChatMessageView, type DoubtBand } from '@/shared/types/aiDoubts';
import { useStudentGoals } from '../hooks/useGoals';
import { useAiDoubtHistory, useAskAiDoubt, useEscalateAiDoubt } from '../hooks/useAiDoubts';
import { MessageSquare } from 'lucide-react';

const BAND_LABEL: Record<DoubtBand, string> = {
  weak: 'Practice focus',
  average: 'Exam-writing focus',
  high: 'Stretch focus',
};

const MODE_TONE = {
  teacher_notes: 'emerald',
  syllabus_reference: 'indigo',
  syllabus_fallback: 'amber',
  blocked: 'slate',
} as const;

function AnswerCard({
  message,
  onAskTeacher,
  onPractise,
  escalating,
}: {
  message: ChatMessageView;
  onAskTeacher: (id: string) => void;
  onPractise: (chapter: string | null) => void;
  escalating: boolean;
}) {
  const isBlocked = message.mode === 'blocked';
  return (
    <div className="max-w-[92%] space-y-3 rounded-2xl rounded-tl-sm border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap gap-2">
        {message.mode ? <Badge tone={MODE_TONE[message.mode]}>{message.modeLabel}</Badge> : null}
        {message.band ? <Badge tone="slate">{BAND_LABEL[message.band]}</Badge> : null}
      </div>
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{message.content}</p>

      {message.sources.length > 0 ? (
        <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <p className="font-semibold text-slate-700">Sources</p>
          <ul className="mt-1 list-disc pl-4">
            {message.sources.map((source) => (
              <li key={`${source.documentId}-${source.title}`}>
                {source.title} · {source.chapter} ({KNOWLEDGE_DOC_TYPE_LABELS[source.docType]})
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {!isBlocked ? (
        <div className="flex flex-wrap gap-2">
          {message.band === 'weak' ? (
            <Button size="sm" variant="outline" onClick={() => onPractise(message.chapter)}>
              <ListChecks className="h-4 w-4" /> Practise 2-mark questions
            </Button>
          ) : null}
          {message.escalatedTicketId ? (
            <Badge tone="emerald">Sent to your subject teacher</Badge>
          ) : (
            <Button size="sm" variant="outline" onClick={() => onAskTeacher(message.id)} disabled={escalating}>
              <UserRoundCheck className="h-4 w-4" /> Ask my subject teacher
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function AiDoubtChatPage() {
  const goals = useStudentGoals();
  const subjects = useMemo(
    () => (goals.data?.subjects ?? []).map((s) => ({ id: s.subjectId, name: s.subjectName })),
    [goals.data],
  );
  const [selected, setSelected] = useState<string | null>(null);
  const subjectId = selected ?? subjects[0]?.id ?? null;

  const history = useAiDoubtHistory(subjectId);
  const ask = useAskAiDoubt(subjectId);
  const escalate = useEscalateAiDoubt(subjectId);

  const [question, setQuestion] = useState('');
  const [chapter, setChapter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [history.data?.length, ask.isPending]);

  const send = (text: string, chapterName: string | null) => {
    const trimmed = text.trim();
    if (!subjectId || !trimmed) return;
    setError(null);
    ask.mutate(
      { question: trimmed, chapter: chapterName || null },
      {
        onSuccess: () => setQuestion(''),
        onError: (err) => setError(getSafeErrorMessage(err)),
      },
    );
  };

  const askTeacher = (messageId: string) => {
    setError(null);
    escalate.mutate(messageId, {
      onError: (err) => setError(getSafeErrorMessage(err)),
    });
  };

  const practise = (chapterName: string | null) => {
    const topic = chapterName ? `from ${chapterName}` : 'from this topic';
    send(`Give me 2 easy 2-mark practice questions ${topic}, with short model answers.`, chapterName);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ask Doubts (AI helper)"
        subtitle="Answers use your teacher's notes first. Your answers match your recent marks."
        actions={
          subjects.length > 0 ? (
            <select
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              value={subjectId ?? ''}
              onChange={(e) => setSelected(e.target.value)}
              aria-label="Subject"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          ) : null
        }
      />

      {error ? <AlertBanner variant="error" message={error} /> : null}

      {goals.isLoading ? (
        <SkeletonBlock className="h-96" />
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-5 w-5" />}
          title="No subjects yet"
          description="Subjects appear here once your class has subject teachers assigned."
        />
      ) : (
        <Card>
          <CardHeader title="Chat" description="Type your doubt. Ask about the subject you picked." />
          <CardContent className="space-y-4">
            <div className="max-h-[60vh] space-y-4 overflow-y-auto rounded-xl bg-slate-50 p-4">
              {history.isLoading ? (
                <SkeletonBlock className="h-40" />
              ) : history.data && history.data.length > 0 ? (
                history.data.map((message) =>
                  message.role === 'user' ? (
                    <div key={message.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-teal-700 px-4 py-2.5 text-sm text-white">
                        {message.content}
                      </div>
                    </div>
                  ) : (
                    <AnswerCard
                      key={message.id}
                      message={message}
                      onAskTeacher={askTeacher}
                      onPractise={practise}
                      escalating={escalate.isPending}
                    />
                  ),
                )
              ) : (
                <p className="text-sm text-slate-500">Ask your first doubt below.</p>
              )}
              {ask.isPending ? <SkeletonBlock className="h-16" /> : null}
              <div ref={endRef} />
            </div>

            <form
              className="space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                send(question, chapter);
              }}
            >
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value)}
                  placeholder="Chapter (optional)"
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm sm:w-56"
                  aria-label="Chapter"
                />
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Type your doubt, for example: Explain Newton's third law"
                  className="min-h-16 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  aria-label="Your doubt"
                  maxLength={1000}
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={ask.isPending || question.trim().length === 0}>
                  <Send className="h-4 w-4" /> {ask.isPending ? 'Thinking…' : 'Send'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
