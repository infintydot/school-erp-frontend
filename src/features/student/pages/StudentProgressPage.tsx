import { getSafeErrorMessage } from '@/api/errors';
import { SubjectPerformancePanel } from '@/shared/components/charts/SubjectPerformancePanel';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import type { ProgressExam } from '@/shared/types/progress';
import { useStudentGoals } from '../hooks/useGoals';
import { useStudentProgress } from '../hooks/useStudent';

export function StudentProgressPage() {
  const progress = useStudentProgress();
  const goals = useStudentGoals();
  const exams: ProgressExam[] = (progress.data ?? []).map((item) => ({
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
    <div className="mx-auto max-w-2xl space-y-5 text-[15px]">
      <PageHeader title="Marks" />
      {progress.error ? <AlertBanner variant="error" message={getSafeErrorMessage(progress.error)} /> : null}
      {progress.isLoading ? <SkeletonBlock className="h-96" /> : null}
      {progress.data ? (
        <SubjectPerformancePanel exams={exams} goalOf={(subjectId) => goals.data?.subjects.find((s) => s.subjectId === subjectId)?.targetPercentage ?? null} />
      ) : null}
    </div>
  );
}
