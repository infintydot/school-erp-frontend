import { getSafeErrorMessage } from '@/api/errors';
import { BucketChart, ScoreTrendChart, SectionChart } from '@/shared/components/charts/ScoreCharts';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { useClassAnalytics } from '../hooks/useSubjectTeacher';

interface ClassAnalyticsPanelProps {
  classId: string;
  subjectId: string;
  /** The exam open in the marks grid above; its bands and sections are shown below the trend. */
  examId: string;
}

export function ClassAnalyticsPanel({ classId, subjectId, examId }: ClassAnalyticsPanelProps) {
  const analytics = useClassAnalytics(classId, subjectId);

  if (analytics.error) {
    return <AlertBanner variant="error" message={getSafeErrorMessage(analytics.error)} />;
  }
  if (analytics.isLoading) {
    return <SkeletonBlock className="h-72" />;
  }

  const exams = analytics.data?.exams ?? [];
  const trend = exams.flatMap((exam) =>
    exam.averagePercentage === null ? [] : [{ label: exam.title, percentage: exam.averagePercentage }],
  );
  const selected = exams.find((exam) => exam.examId === examId);
  const sectionPoints = (selected?.sections ?? []).flatMap((section) =>
    section.averagePercentage === null
      ? []
      : [{ label: section.label, percentage: section.averagePercentage }],
  );

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-12">
        <CardHeader
          title="Class Results Over Time"
          description="Average score of the students who appeared in each exam. Draft exams are included."
        />
        <CardContent>
          {trend.length === 0 ? (
            <p className="text-sm text-slate-500">No marks entered yet for this subject.</p>
          ) : (
            <ScoreTrendChart points={trend} />
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-6">
        <CardHeader
          title="Performance Bands"
          description={
            selected
              ? `${selected.title} · ${selected.enteredCount} entered, ${selected.absentCount} absent`
              : 'Open an exam in the grid above to see its bands.'
          }
          action={selected?.isDraft ? <Badge tone="amber">Draft</Badge> : undefined}
        />
        <CardContent>
          {selected ? (
            <BucketChart buckets={selected.buckets} absentCount={selected.absentCount} />
          ) : (
            <p className="text-sm text-slate-500">No analytics for this exam yet.</p>
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-6">
        <CardHeader
          title="Section Strengths"
          description="Class average in each section of the selected exam."
        />
        <CardContent>
          {sectionPoints.length === 0 ? (
            <p className="text-sm text-slate-500">
              This exam has no sections yet, or no section marks entered.
            </p>
          ) : (
            <SectionChart sections={sectionPoints} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
