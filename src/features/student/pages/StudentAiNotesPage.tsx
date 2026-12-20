import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Choice } from '@/shared/components/ui/Kit';
import { useStudentAiNotes } from '../hooks/useStudent';

export function StudentAiNotesPage() {
  const aiNotes = useStudentAiNotes();
  const [picked, setPicked] = useState<string | null>(null);
  const notes = aiNotes.data ?? [];
  const subjects = [...new Set(notes.map((n) => n.subjectName))].sort();
  const subject = picked && subjects.includes(picked) ? picked : subjects[0];

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-[15px]">
      <PageHeader title="AI notes" />
      {aiNotes.error ? <AlertBanner variant="error" message={getSafeErrorMessage(aiNotes.error)} /> : null}
      {aiNotes.isLoading ? <SkeletonBlock className="h-72" /> : null}
      {aiNotes.data && notes.length === 0 ? (
        <div className="rounded-[18px] bg-slate-100 px-5 py-6 text-slate-700">
          <p>You have no notes yet.</p>
          <p className="mt-1">
            Until then, the{' '}
            <Link to="/student/ai-doubts" className="font-semibold text-brand-700 underline">
              AI helper
            </Link>{' '}
            can explain any lesson.
          </p>
        </div>
      ) : null}
      {subjects.length > 1 ? <Choice label="Subject" options={subjects.map((s) => ({ value: s, label: s }))} value={subject} onChange={setPicked} /> : null}
      {notes
        .filter((n) => n.subjectName === subject)
        .map((note) => (
          <article key={note.id} className="space-y-4">
            <header className="rounded-[18px] bg-highlight p-[18px] text-white">
              <h2 className="text-[22px] leading-tight font-bold">{note.chapterTitle}</h2>
              {note.recentScore !== null ? <p className="mt-1 text-highlight-soft">Made after you scored {note.recentScore}%</p> : null}
            </header>
            {note.shortSummary ? <p className="leading-relaxed">{note.shortSummary}</p> : null}
            {note.keywords.length > 0 ? (
              <section>
                <h3 className="mb-2 text-lg font-semibold">Words to remember</h3>
                <ul className="flex flex-wrap gap-2">
                  {note.keywords.map((word) => (
                    <li key={word} className="rounded-[10px] bg-highlight-soft px-3.5 py-2 font-semibold text-highlight">
                      {word}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            {note.flowchartSteps.length > 0 ? (
              <section>
                <h3 className="mb-2 text-lg font-semibold">Step by step</h3>
                <ol className="space-y-2.5">
                  {note.flowchartSteps.map((step, i) => (
                    <li key={step} className="flex items-center gap-3">
                      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#c8f0f7] font-semibold text-[#0b2f3d]">
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}
            {note.hotsQuestions && note.hotsQuestions.length > 0 ? (
              <section>
                <h3 className="mb-2 text-lg font-semibold">Challenge</h3>
                <div className="space-y-2">
                  {note.hotsQuestions.map((question) => (
                    <div key={question} className="rounded-[14px] bg-slate-100 px-4 py-3">
                      <p>{question}</p>
                      <Link to="/student/ai-doubts" state={{ question }} className="inline-flex min-h-11 items-center font-semibold text-brand-700 hover:underline">
                        Ask about this
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </article>
        ))}
    </div>
  );
}
