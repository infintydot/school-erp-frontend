import type { SubjectGoalItem } from '@/shared/types/goals';

const clamp = (value: number) => Math.min(100, Math.max(0, value));

/** Each subject's recent average against the child's goal, with the goal marked in gold. */
export function SubjectGoalMarkers({ subjects }: { subjects: SubjectGoalItem[] }) {
  const rows = subjects.filter(
    (subject) => subject.targetPercentage !== null && subject.analysis.recentAveragePercentage !== null,
  );

  if (rows.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No goals set yet. Your child can set a target for each subject in the student portal.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {rows.map((subject) => {
        const target = subject.targetPercentage ?? 0;
        const average = subject.analysis.recentAveragePercentage ?? 0;
        const reached = subject.analysis.status === 'achieved';
        return (
          <div key={subject.subjectId}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-slate-900">{subject.subjectName}</span>
              <span className="text-slate-600">
                {average}% now · goal {target}%
              </span>
            </div>
            <div className="relative mt-2.5 h-2.5 rounded-full bg-slate-100">
              <div className="absolute inset-y-0 left-0 rounded-full bg-teal-600" style={{ width: `${clamp(average)}%` }} />
              <div className="absolute -top-1 h-4 w-1 rounded bg-yellow-500" style={{ left: `calc(${clamp(target)}% - 2px)` }} />
            </div>
            <p className={`mt-1.5 text-xs ${reached ? 'text-emerald-700' : 'text-slate-500'}`}>
              {reached ? 'Goal reached' : `${Math.round((target - average) * 10) / 10} points to go`}
            </p>
          </div>
        );
      })}
    </div>
  );
}
