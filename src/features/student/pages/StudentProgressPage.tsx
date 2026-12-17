import { TrendingUp } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { formatDateShort, formatPercentage } from '@/shared/lib/formatters';
import { scoreBandOf } from '@/shared/lib/scoreBands';
import { SubjectPerformancePanel } from '@/shared/components/charts/SubjectPerformancePanel';
import type { ProgressExam } from '@/shared/types/progress';
import { useStudentProgress } from '../hooks/useStudent';

const BAR_COLORS = {
  rose: 'bg-rose-500',
  amber: 'bg-amber-500',
  teal: 'bg-brand-600',
  emerald: 'bg-emerald-600',
} as const;

export function StudentProgressPage() {
  const progress = useStudentProgress();
  const rows = progress.data ?? [];
  const chartExams: ProgressExam[] = rows.map((item) => ({
    examId: item.id,
    title: item.examTitle,
    examType: item.examType,
    examDate: item.examDate,
    subjectId: item.subjectId,
    subjectName: item.subjectName,
    marksObtained: item.marksObtained,
    maxMarks: item.maxMarks,
    percentage: item.percentage,
    bucket: item.bucket,
    isAbsent: item.isAbsent,
    isDraft: false,
    sections: item.sections,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Test Marks & Progress Trends"
        subtitle="Track your scores from Daily Class Tests to Half-Yearly exams."
      />

      {progress.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(progress.error)} />
      ) : null}

      <Card>
        <CardHeader
          title="Performance Charts"
          description="Score trend and section strengths, by subject."
        />
        <CardContent>
          {progress.isLoading ? (
            <SkeletonBlock className="h-56" />
          ) : (
            <SubjectPerformancePanel exams={chartExams} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="Subject-Wise Exam Performance" />
        <CardContent>
          {progress.isLoading ? (
            <SkeletonBlock className="h-28" />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<TrendingUp className="h-5 w-5" />}
              title="No exam scores published yet"
              description="Once your Subject Teachers publish test scores, your performance insights will appear here."
            />
          ) : (
            <div className="space-y-3">
              {rows.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-200/80 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {item.subjectName} — {item.examTitle}
                      </p>
                      <p className="text-xs text-slate-500 capitalize">
                        {item.examType.replace('_', ' ')} • {formatDateShort(item.examDate)}
                      </p>
                    </div>
                    {item.isAbsent ? (
                      <Badge tone="slate">Absent</Badge>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {item.marksObtained} / {item.maxMarks}
                        </span>
                        <Badge tone={scoreBandOf(item.percentage).tone}>
                          {formatPercentage(item.percentage)}
                        </Badge>
                      </div>
                    )}
                  </div>
                  {item.isAbsent ? null : (
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${BAR_COLORS[scoreBandOf(item.percentage).tone]}`}
                        style={{ width: `${Math.min(100, Math.max(0, item.percentage))}%` }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
