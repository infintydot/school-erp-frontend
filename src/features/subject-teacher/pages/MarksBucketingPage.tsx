import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileSpreadsheet } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { getSafeErrorMessage } from '@/api/errors';
import { useClasses, useSubjects } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { todayIso } from '@/shared/lib/labels';
import { MarksGrid } from '../components/MarksGrid';
import { useClassAnalytics, useCreatedExams, useMarksSheet } from '../hooks/useSubjectTeacher';
import type { TeacherExamItem } from '../types/subjectTeacherTypes';

export function MarksBucketingPage() {
  const { activeRole } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const exams = useCreatedExams();
  const classes = useClasses();
  const subjects = useSubjects();

  // Opened from a class, only that class and subject's exams are listed.
  const classId = searchParams.get('classId');
  const subjectId = searchParams.get('subjectId');
  const visibleExams = (exams.data ?? [])
    .filter((exam) => (!classId || exam.classId === classId) && (!subjectId || exam.subjectId === subjectId))
    .sort((a, b) => b.examDate.localeCompare(a.examDate));
  // Start with the latest exam that still needs its marks published, then the latest one held.
  const held = visibleExams.filter((exam) => exam.examDate.slice(0, 10) <= todayIso());
  const firstExam = held.find((exam) => !exam.marksPublishedAt) ?? held[0] ?? visibleExams[0];

  const examId = searchParams.get('examId') || firstExam?.id || '';
  const sheet = useMarksSheet(examId || null);
  const currentExam = (exams.data ?? []).find((exam) => exam.id === examId);

  const analytics = useClassAnalytics(currentExam?.classId ?? null, currentExam?.subjectId ?? null);
  const history = analytics.data?.exams ?? [];
  const position = history.findIndex((exam) => exam.examId === examId);
  const previousExams = history
    .slice(0, Math.max(0, position))
    .flatMap((exam) => (exam.averagePercentage === null ? [] : [{ title: exam.title, averagePercentage: exam.averagePercentage }]));

  // Class Teachers enter marks here but have no exam page of their own.
  const manageExamsPath =
    activeRole === 'CLASS_TEACHER'
      ? null
      : activeRole === 'SUBJECT_TEACHER'
        ? '/subject-teacher/exams'
        : '/school-admin/exams';

  const examLabel = (exam: TeacherExamItem) => {
    const cls = classes.data?.find((c) => c.id === exam.classId);
    const subject = subjects.data?.find((s) => s.id === exam.subjectId);
    return [
      cls ? `${cls.gradeName}-${cls.section}` : null,
      subject?.name,
      exam.title,
      exam.marksPublishedAt ? null : 'Draft',
    ]
      .filter(Boolean)
      .join(' · ');
  };

  const selectExam = (nextId: string) => {
    if (hasUnsaved && !window.confirm('You have unsaved marks. Leave them and open another exam?')) return;
    setHasUnsaved(false);
    const next = new URLSearchParams(searchParams);
    next.set('examId', nextId);
    setSearchParams(next, { replace: true });
  };

  const examPicker =
    visibleExams.length > 0 ? (
      <>
        <label htmlFor="marks-exam" className="text-sm font-semibold">
          Exam
        </label>
        <div className="max-w-full sm:max-w-72">
          <SelectInput id="marks-exam" className="h-11" value={examId} onChange={(e) => selectExam(e.target.value)}>
            {visibleExams.map((exam) => (
              <option key={exam.id} value={exam.id}>
                {examLabel(exam)}
              </option>
            ))}
          </SelectInput>
        </div>
      </>
    ) : null;

  if (sheet.data) {
    return (
      // A new exam or a new question pattern starts with a clean grid.
      <MarksGrid
        key={[examId, ...sheet.data.sections.map((s) => s.id)].join()}
        sheet={sheet.data}
        onUnsavedChange={setHasUnsaved}
        examPicker={examPicker}
        previousExams={previousExams}
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Marks" actions={examPicker} />
      {exams.error ? <AlertBanner variant="error" message={getSafeErrorMessage(exams.error)} /> : null}
      {sheet.error ? <AlertBanner variant="error" message={getSafeErrorMessage(sheet.error)} /> : null}
      {exams.isLoading || sheet.isLoading ? (
        <SkeletonBlock className="h-72" />
      ) : exams.data && visibleExams.length === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet className="h-5 w-5" />}
          title="No exams yet"
          description="Exams for the classes you teach appear here once they are created."
          action={
            manageExamsPath ? (
              <Link to={manageExamsPath}>
                <Button>Create an exam</Button>
              </Link>
            ) : undefined
          }
        />
      ) : null}
    </div>
  );
}
