import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { GoalCard } from '../components/GoalCard';
import { useStudentGoals } from '../hooks/useGoals';

export function StudentGoalsPage() {
  const goals = useStudentGoals();
  const subjects = goals.data?.subjects ?? [];
  return (
    <div className="mx-auto max-w-4xl space-y-5 text-[15px]">
      <PageHeader title="My goals" subtitle={subjects.length > 0 ? 'The gold line is your goal.' : undefined} />
      {goals.error ? <AlertBanner variant="error" message={getSafeErrorMessage(goals.error)} /> : null}
      {goals.isLoading ? <SkeletonBlock className="h-72" /> : null}
      {goals.data && subjects.length === 0 ? <p className="rounded-[14px] bg-slate-100 px-4 py-5 text-slate-700">Your subjects show here once your class has its teachers.</p> : null}
      <div className="grid items-start gap-3.5 lg:grid-cols-2 lg:gap-5">
        {subjects.map((item) => (
          <GoalCard key={item.subjectId} item={item} />
        ))}
      </div>
    </div>
  );
}
