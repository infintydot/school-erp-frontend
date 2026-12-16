import { useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, Textarea } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import type { HomeworkRosterRow, HomeworkSubmission, HomeworkSummary } from '../homeworkTypes';
import { useReviewSubmission, useSubmission } from '../useHomework';
import { AttemptView, FeedbackNote, PreviousAttempts } from './AttemptView';

export function ReviewModal({
  homework,
  row,
  canReview,
  onClose,
}: {
  homework: HomeworkSummary;
  row: HomeworkRosterRow & { submissionId: string };
  canReview: boolean;
  onClose: () => void;
}) {
  const submission = useSubmission(homework.id, row.submissionId);
  const [isSaving, setIsSaving] = useState(false);

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !isSaving && onClose()}
      title={row.fullName}
      description={homework.title}
      maxWidth="max-w-xl"
    >
      {submission.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(submission.error)} />
      ) : !submission.data ? (
        <SkeletonBlock className="h-40" />
      ) : (
        <div className="space-y-4">
          <AttemptView attempt={submission.data} audience="teacher" />
          <PreviousAttempts attempts={submission.data.previousAttempts} audience="teacher" />
          {canReview ? (
            <ReviewForm
              homework={homework}
              submission={submission.data}
              studentName={row.fullName}
              onSavingChange={setIsSaving}
              onDone={onClose}
            />
          ) : (
            <>
              {submission.data.teacherFeedback ? (
                <FeedbackNote
                  status={submission.data.status}
                  text={submission.data.teacherFeedback}
                />
              ) : null}
              <p className="text-xs text-slate-500">
                Only the assigned subject teacher or the School Admin can review this work.
              </p>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

function ReviewForm({
  homework,
  submission,
  studentName,
  onSavingChange,
  onDone,
}: {
  homework: HomeworkSummary;
  submission: HomeworkSubmission;
  studentName: string;
  onSavingChange: (saving: boolean) => void;
  onDone: () => void;
}) {
  const { toast } = useToast();
  const review = useReviewSubmission(homework.id);
  const [marks, setMarks] = useState(submission.marksObtained?.toString() ?? '');
  const [feedback, setFeedback] = useState(submission.teacherFeedback ?? '');
  const [marksError, setMarksError] = useState<string>();
  const [feedbackError, setFeedbackError] = useState<string>();
  const [error, setError] = useState<string | null>(null);
  const { maxMarks } = homework;

  const save = async (decision: 'reviewed' | 'returned') => {
    setMarksError(undefined);
    setFeedbackError(undefined);
    setError(null);

    const value = Number(marks);
    if (decision === 'returned' && !feedback.trim()) {
      setFeedbackError('Tell the student what to correct.');
      return;
    }
    if (
      decision === 'reviewed' &&
      maxMarks !== null &&
      (marks.trim() === '' || !(value >= 0 && value <= maxMarks) || value * 4 !== Math.round(value * 4))
    ) {
      setMarksError(`Enter marks from 0 to ${maxMarks}. Halves and quarters are allowed.`);
      return;
    }

    onSavingChange(true);
    try {
      await review.mutateAsync({
        submissionId: submission.id,
        decision,
        attemptNumber: submission.attemptNumber,
        marksObtained: decision === 'reviewed' && maxMarks !== null ? value : null,
        feedback: feedback.trim(),
      });
      toast({
        title: decision === 'reviewed' ? 'Review saved' : 'Returned for correction',
        description: studentName,
        variant: 'success',
      });
      onDone();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    } finally {
      onSavingChange(false);
    }
  };

  return (
    <form
      className="space-y-4 border-t border-slate-100 pt-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save('reviewed');
      }}
    >
      {maxMarks !== null ? (
        <FieldWrapper label={`Marks out of ${maxMarks}`} htmlFor="review-marks" error={marksError}>
          <Input
            id="review-marks"
            inputMode="decimal"
            className="max-w-32"
            value={marks}
            hasError={Boolean(marksError)}
            onChange={(e) => setMarks(e.target.value)}
          />
        </FieldWrapper>
      ) : null}
      <FieldWrapper
        label="Feedback"
        htmlFor="review-feedback"
        hint="The student will see this."
        error={feedbackError}
      >
        <Textarea
          id="review-feedback"
          value={feedback}
          maxLength={2000}
          hasError={Boolean(feedbackError)}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="What went well, and what to improve"
        />
      </FieldWrapper>
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={review.isPending}
          onClick={() => void save('returned')}
        >
          <RotateCcw className="h-4 w-4" /> Return for correction
        </Button>
        <Button type="submit" isLoading={review.isPending}>
          <CheckCircle2 className="h-4 w-4" /> Save review
        </Button>
      </div>
    </form>
  );
}
