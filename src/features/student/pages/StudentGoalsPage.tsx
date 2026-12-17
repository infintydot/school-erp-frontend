import { Target } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { GoalCard } from '../components/GoalCard';
import { useStudentGoals } from '../hooks/useGoals';

export function StudentGoalsPage() {
  const goals = useStudentGoals();
  const subjects = goals.data?.subjects ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Goals & Guidance"
        subtitle="Set a target for each subject. Your plan updates when your teachers publish new marks."
      />

      {goals.error ? <AlertBanner variant="error" message={getSafeErrorMessage(goals.error)} /> : null}

      {goals.isLoading ? (
        <SkeletonBlock className="h-72" />
      ) : goals.data && subjects.length === 0 ? (
        <EmptyState
          icon={<Target className="h-5 w-5" />}
          title="No subjects yet"
          description="Subjects appear here once your class has subject teachers assigned for this year."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {subjects.map((item) => (
            <GoalCard key={item.subjectId} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
