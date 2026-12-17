import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FileSpreadsheet } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { getSafeErrorMessage } from '@/api/errors';
import { useClasses, useSubjects } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, SelectInput } from '@/shared/components/ui/FormControls';
import { ClassAnalyticsPanel } from '../components/ClassAnalyticsPanel';
import { MarksGrid } from '../components/MarksGrid';
import { useCreatedExams, useMarksSheet } from '../hooks/useSubjectTeacher';
import type { TeacherExamItem } from '../types/subjectTeacherTypes';

export function MarksBucketingPage() {
  const { activeRole } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const exams = useCreatedExams();
  const classes = useClasses();
  const subjects = useSubjects();

  const examId = searchParams.get('examId') || exams.data?.[0]?.id || '';
  const sheet = useMarksSheet(examId || null);
  const currentExam = (exams.data ?? []).find((exam) => exam.id === examId);

  // Class Teachers enter marks here but have no exam page of their own.
  const manageExamsPath =
    activeRole === 'CLASS_TEACHER'
      ? null
      : activeRole === 'SUBJECT_TEACHER'
        ? '/subject-teacher'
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
    setSearchParams({ examId: nextId }, { replace: true });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assessment Analytics"
        title="Marks Entry & Smart Grouping"
        subtitle="Type marks like a spreadsheet, or paste them from Excel. Students and parents see them only after you publish."
        actions={
          manageExamsPath ? (
            <Link to={manageExamsPath}>
              <Button size="sm" variant="outline">
                Manage Exams →
              </Button>
            </Link>
          ) : null
        }
      />

      {exams.error ? <AlertBanner variant="error" message={getSafeErrorMessage(exams.error)} /> : null}
      {sheet.error ? <AlertBanner variant="error" message={getSafeErrorMessage(sheet.error)} /> : null}

      {(exams.data ?? []).length > 0 ? (
        <div className="max-w-xl">
          <FieldWrapper label="Exam" htmlFor="marks-exam">
            <SelectInput id="marks-exam" value={examId} onChange={(e) => selectExam(e.target.value)}>
              {(exams.data ?? []).map((exam) => (
                <option key={exam.id} value={exam.id}>
                  {examLabel(exam)}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
        </div>
      ) : null}

      {sheet.data ? (
        // A new exam or a new question pattern starts with a clean grid.
        <MarksGrid
          key={[examId, ...sheet.data.sections.map((s) => s.id)].join()}
          sheet={sheet.data}
          onUnsavedChange={setHasUnsaved}
        />
      ) : exams.isLoading || sheet.isLoading ? (
        <SkeletonBlock className="h-72" />
      ) : exams.data?.length === 0 ? (
        <EmptyState
          icon={<FileSpreadsheet className="h-5 w-5" />}
          title="No exams yet"
          description="Exams for the classes you teach appear here once they are created."
        />
      ) : null}

      {currentExam && sheet.data ? (
        <ClassAnalyticsPanel
          classId={currentExam.classId}
          subjectId={currentExam.subjectId}
          examId={currentExam.id}
        />
      ) : null}
    </div>
  );
}
