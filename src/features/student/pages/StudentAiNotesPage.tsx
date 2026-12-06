import { ArrowDown, Sparkles, Zap } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { useStudentAiNotes } from '../hooks/useStudent';

export function StudentAiNotesPage() {
  const aiNotes = useStudentAiNotes();
  const notes = aiNotes.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="★ AI Smart Notes"
        subtitle="Automatically adapts to your recent exam scores: crisp keyword flowcharts for <40 scores, tough HOTS challenges for 90+ achievers."
        badge={<Badge tone="indigo">Adaptive AI Edge</Badge>}
      />

      {aiNotes.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(aiNotes.error)} />
      ) : null}

      {aiNotes.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonBlock className="h-52" />
          <SkeletonBlock className="h-52" />
        </div>
      ) : notes.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title="No AI Smart Notes generated yet"
          description="As soon as your Subject Teacher enters test marks, personalized revision notes and flowcharts will appear here."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {notes.map((note) => {
            const isWeak = note.tier === 'weak_recovery' || note.recentScore < 40;
            const isHigh = note.tier === 'hots_advanced' || note.recentScore >= 90;
            return (
              <Card
                key={note.id}
                className={
                  isWeak
                    ? 'border-amber-200 bg-[#fdfcf9]'
                    : isHigh
                      ? 'border-indigo-200 bg-white'
                      : ''
                }
              >
                <CardHeader
                  title={`${note.subjectName}: ${note.chapterTitle}`}
                  description={`Recent Score: ${note.recentScore}%`}
                  action={
                    <Badge tone={isWeak ? 'amber' : isHigh ? 'indigo' : 'teal'}>
                      {isWeak
                        ? 'Easy Keyword Recovery (<40)'
                        : isHigh
                          ? 'HOTS & Advanced (90+)'
                          : 'Standard Revision'}
                    </Badge>
                  }
                />
                <CardContent className="space-y-4">
                  <p className="text-sm leading-relaxed text-slate-700">{note.shortSummary}</p>

                  {note.keywords.length > 0 ? (
                    <div>
                      <p className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                        Must-Remember Keywords
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {note.keywords.map((kw, i) => (
                          <span
                            key={i}
                            className="rounded-lg bg-amber-100/80 px-2.5 py-1 text-xs font-semibold text-amber-950"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {note.flowchartSteps.length > 0 ? (
                    <div>
                      <p className="mb-2 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                        Quick Memory Flowchart
                      </p>
                      <div className="space-y-1.5">
                        {note.flowchartSteps.map((step, i) => (
                          <div key={i} className="flex flex-col items-start">
                            <div className="w-full rounded-xl border border-teal-200/80 bg-teal-50/70 px-3 py-2 text-xs font-medium text-teal-950">
                              {i + 1}. {step}
                            </div>
                            {i < note.flowchartSteps.length - 1 ? (
                              <ArrowDown className="my-0.5 ml-4 h-3.5 w-3.5 text-teal-600" />
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {isHigh && note.hotsQuestions && note.hotsQuestions.length > 0 ? (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5">
                      <p className="mb-1.5 flex items-center gap-1 text-xs font-bold text-indigo-900">
                        <Zap className="h-3.5 w-3.5" /> HOTS Challenge Questions
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-xs text-indigo-950">
                        {note.hotsQuestions.map((q, i) => (
                          <li key={i}>{q}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
