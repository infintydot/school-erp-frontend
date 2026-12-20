import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { Button } from '@/shared/components/ui/Button';
import { Meter, RemoveButton } from '@/shared/components/ui/Kit';
import type { SubjectGoalItem } from '@/shared/types/goals';
import { useDeleteGoal, useSaveGoal } from '../hooks/useGoals';

/** A whole number from 0 to 100, or null while the box is empty or invalid. */
function parseTarget(value: string): number | null {
  if (value.trim() === '') return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 100 ? number : null;
}

/** One subject: where the student is, the goal, and the easiest way to get there. */
export function GoalCard({ item }: { item: SubjectGoalItem }) {
  const { analysis } = item;
  const save = useSaveGoal();
  const remove = useDeleteGoal();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [hint, setHint] = useState<string | null>(null);

  const goal = item.targetPercentage;
  const now = analysis.recentAveragePercentage;
  const target = parseTarget(draft);
  const reached = analysis.status === 'achieved';
  const error = save.error ?? remove.error;

  const saveGoal = (targetPercentage: number) => {
    setHint(null);
    save.mutate(
      { subjectId: item.subjectId, targetPercentage },
      {
        onSuccess: (result) => {
          setHint(result.hint);
          setEditing(false);
        },
      },
    );
  };

  return (
    <section className="space-y-3 rounded-[18px] border border-hairline bg-white p-[18px]">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{item.subjectName}</h2>
        {editing ? null : (
          <Button
            size="lg"
            variant="outline"
            aria-label={goal === null ? `Set a goal for ${item.subjectName}` : `Change your ${item.subjectName} goal, now ${goal} percent`}
            onClick={() => {
              setDraft(goal === null ? '' : String(goal));
              setEditing(true);
            }}
          >
            {goal === null ? 'Set a goal' : `Goal ${goal}%`}
          </Button>
        )}
      </div>

      {editing ? (
        <form
          className="space-y-2 rounded-xl bg-slate-100 p-3.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (target !== null) saveGoal(target);
          }}
        >
          <label htmlFor={`goal-${item.subjectId}`} className="block text-sm font-semibold">
            Your goal, in %
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id={`goal-${item.subjectId}`}
              type="number"
              min={0}
              max={100}
              autoFocus
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              className="h-11 w-24 rounded-[10px] border border-slate-400 bg-white px-3 text-base"
            />
            <Button type="submit" size="lg" disabled={target === null} isLoading={save.isPending}>
              Save
            </Button>
            <Button size="lg" variant="outline" onClick={() => setEditing(false)}>
              Cancel
            </Button>
            {goal !== null ? (
              <RemoveButton disabled={remove.isPending} onClick={() => remove.mutate(item.subjectId, { onSuccess: () => setEditing(false) })}>
                Remove goal
              </RemoveButton>
            ) : null}
          </div>
          {draft !== '' && target === null ? <p className="text-sm text-rose-600">Enter a whole number from 0 to 100.</p> : null}
        </form>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-rose-600">
          {getSafeErrorMessage(error)}
        </p>
      ) : null}
      {hint ? <p className="text-sm text-amber-800">{hint}</p> : null}

      {now === null ? (
        <p className="text-slate-600">No marks yet. Your progress shows after the first test.</p>
      ) : (
        <>
          <div className="relative">
            <Meter className="h-3.5" percent={now} label={goal === null ? `You are at ${now} percent` : `You are at ${now} percent, your goal is ${goal}`} />
            {goal !== null ? <span aria-hidden="true" className="absolute -top-1 h-[22px] w-1 -translate-x-1/2 rounded bg-amber-600" style={{ left: `${goal}%` }} /> : null}
          </div>
          <p>
            <strong className="font-semibold">You are at {now}%.</strong>{' '}
            {reached ? 'You did it!' : analysis.gapPoints !== null ? `${analysis.gapPoints} more to go.` : 'Set a goal to see how far it is.'}
          </p>
        </>
      )}
      {reached && analysis.suggestedNextTarget !== null ? (
        <Button size="lg" variant="outline" className="w-full" isLoading={save.isPending} onClick={() => saveGoal(analysis.suggestedNextTarget!)}>
          Try {analysis.suggestedNextTarget}% next
        </Button>
      ) : null}

      {analysis.recoveryPlan.length > 0 ? (
        <div className="rounded-xl bg-highlight p-4 text-white">
          <h3 className="mb-1 text-base font-semibold">Easiest marks to win back</h3>
          {analysis.recoveryPlan.map((s) => (
            <div key={s.label} className="flex items-center justify-between gap-3 border-t border-white/25 py-2.5">
              <div>
                <p className="font-semibold">{s.label}</p>
                <p className="text-sm text-highlight-soft">You get {s.accuracyPercentage}% of these</p>
              </div>
              <p className="text-right">
                <strong className="font-display text-xl font-bold">+{s.liftPoints}</strong>
                <span className="block text-[13px] text-highlight-soft">if you get 80%</span>
              </p>
            </div>
          ))}
          <Link
            to="/student/ai-doubts"
            state={{ subjectId: item.subjectId, question: `Give me 2 practice questions like the ${analysis.recoveryPlan[0]!.label} part of my last exam.` }}
            className="mt-1 flex h-12 items-center justify-center rounded-xl bg-white font-semibold text-highlight"
          >
            Practise with the AI helper
          </Link>
        </div>
      ) : null}
      {analysis.guidance.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5 text-slate-700">
          {analysis.guidance.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
