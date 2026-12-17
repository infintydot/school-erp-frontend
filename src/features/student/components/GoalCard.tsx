import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Sparkles, Trash2 } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { SectionChart } from '@/shared/components/charts/ScoreCharts';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import type { GoalStatus, SubjectGoalItem } from '@/shared/types/goals';
import { useDeleteGoal, useSaveGoal } from '../hooks/useGoals';

const BLUE = '#2563eb';
const GOLD = '#ca8a04';
const AXIS_TICK = { fontSize: 12, fill: '#64748b' };

const STATUS_BADGE: Record<GoalStatus, { label: string; tone: 'slate' | 'amber' | 'emerald' }> = {
  no_target: { label: 'No target yet', tone: 'slate' },
  no_marks: { label: 'Waiting for a test', tone: 'slate' },
  in_progress: { label: 'In progress', tone: 'amber' },
  achieved: { label: 'Target reached', tone: 'emerald' },
};

/** A whole number from 0 to 100, or null while the box is empty or invalid. */
function parseTarget(value: string): number | null {
  if (value.trim() === '') return null;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 100 ? number : null;
}

const clamp = (value: number) => Math.min(100, Math.max(0, value));

/** Recent average as a blue bar, with the goal as a gold line. */
function GoalBars({ average, target }: { average: number; target: number }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <BarChart data={[{ name: 'Recent average', value: average }]} margin={{ top: 16, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="name" tick={AXIS_TICK} />
        <YAxis domain={[0, 100]} unit="%" tick={AXIS_TICK} width={48} />
        <Tooltip formatter={(value) => `${Number(value).toFixed(1)}%`} />
        <ReferenceLine
          y={target}
          stroke={GOLD}
          strokeWidth={2}
          strokeDasharray="6 4"
          label={{ value: `Goal ${target}%`, position: 'insideTopRight', fill: GOLD, fontSize: 12 }}
        />
        <Bar dataKey="value" name="Recent average" fill={BLUE} radius={[6, 6, 0, 0]} barSize={56} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** A bar from 0 to 100 with the milestone and the goal marked on it. */
function GoalMeter({ average, milestone, target }: { average: number; milestone: number | null; target: number }) {
  return (
    <div>
      <div className="relative h-3 w-full rounded-full bg-slate-100">
        <div className="absolute inset-y-0 left-0 rounded-full bg-blue-600" style={{ width: `${clamp(average)}%` }} />
        {milestone !== null ? (
          <div className="absolute -top-1 h-5 w-0.5 bg-slate-500" style={{ left: `${clamp(milestone)}%` }} />
        ) : null}
        <div className="absolute -top-1 h-5 w-1 rounded bg-yellow-500" style={{ left: `calc(${clamp(target)}% - 2px)` }} />
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <span>Now {average}%</span>
        {milestone !== null ? <span>Milestone {milestone}%</span> : null}
        <span>Goal {target}%</span>
      </div>
    </div>
  );
}

export function GoalCard({ item }: { item: SubjectGoalItem }) {
  const { analysis } = item;
  const save = useSaveGoal();
  const remove = useDeleteGoal();
  const [draft, setDraft] = useState(item.targetPercentage === null ? '' : String(item.targetPercentage));
  const [hint, setHint] = useState<string | null>(null);

  const parsed = parseTarget(draft);
  const badge = STATUS_BADGE[analysis.status];
  const average = analysis.recentAveragePercentage;

  const saveTarget = (target: number) => {
    setHint(null);
    save.mutate(
      { subjectId: item.subjectId, targetPercentage: target },
      {
        onSuccess: (result) => {
          setDraft(String(target));
          setHint(result.hint);
        },
      },
    );
  };

  return (
    <Card>
      <CardHeader title={item.subjectName} action={<Badge tone={badge.tone}>{badge.label}</Badge>} />
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
            Target (% of total marks)
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              aria-label={`Target percentage for ${item.subjectName}`}
              className="w-28 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
            />
          </label>
          <Button size="sm" onClick={() => parsed !== null && saveTarget(parsed)} disabled={parsed === null || save.isPending}>
            Save target
          </Button>
          {item.targetPercentage !== null ? (
            <Button
              size="sm"
              variant="outline"
              disabled={remove.isPending}
              onClick={() =>
                remove.mutate(item.subjectId, {
                  onSuccess: () => {
                    setDraft('');
                    setHint(null);
                  },
                })
              }
            >
              <Trash2 className="h-4 w-4" /> Remove
            </Button>
          ) : null}
        </div>

        {draft !== '' && parsed === null ? (
          <p className="text-xs text-rose-600">Enter a whole number from 0 to 100.</p>
        ) : null}
        {save.error ? <AlertBanner variant="error" message={getSafeErrorMessage(save.error)} /> : null}
        {remove.error ? <AlertBanner variant="error" message={getSafeErrorMessage(remove.error)} /> : null}
        {hint ? <p className="text-xs text-amber-700">{hint}</p> : null}

        {analysis.status === 'achieved' && analysis.suggestedNextTarget !== null ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-semibold text-emerald-800">Well done. Ready for a bigger goal?</p>
            <Button size="sm" onClick={() => saveTarget(analysis.suggestedNextTarget!)} disabled={save.isPending}>
              Set {analysis.suggestedNextTarget}% as the new target
            </Button>
          </div>
        ) : null}

        {average !== null ? (
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Recent average vs goal</p>
              {analysis.targetPercentage !== null ? (
                <GoalBars average={average} target={analysis.targetPercentage} />
              ) : (
                <p className="text-sm text-slate-500">Set a target to compare it with your average.</p>
              )}
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Progress</p>
              {analysis.targetPercentage !== null ? (
                <GoalMeter average={average} milestone={analysis.milestonePercentage} target={analysis.targetPercentage} />
              ) : null}
              {analysis.status === 'in_progress' && analysis.gapPoints !== null ? (
                <p className="mt-4 text-sm text-slate-700">
                  Gap: <span className="font-semibold">+{analysis.gapPoints} points</span> from your recent average of {average}%
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        <ul className="space-y-2">
          {analysis.guidance.map((line) => (
            <li key={line} className="flex gap-2 text-sm text-slate-700">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <span>{line}</span>
            </li>
          ))}
        </ul>

        {analysis.recoveryPlan.length > 0 ? (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Easiest marks to recover</p>
            <ul className="space-y-1.5 text-sm">
              {analysis.recoveryPlan.map((section) => (
                <li key={section.label} className="flex justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
                  <span className="text-slate-800">
                    {section.label}: {section.accuracyPercentage}% correct
                  </span>
                  <span className="font-semibold text-emerald-700">+{section.liftPoints} points at 80%</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {analysis.sections.length > 0 ? (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Accuracy by question type</p>
            <SectionChart
              sections={analysis.sections.map((section) => ({
                label: section.label,
                percentage: section.accuracyPercentage,
              }))}
            />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
