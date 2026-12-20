import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, Textarea } from '@/shared/components/ui/FormControls';
import { Panel } from '@/shared/components/ui/Kit';
import type { HomeworkRosterRow, HomeworkSubmission, HomeworkSummary } from '../homeworkTypes';
import { useReviewSubmission, useSubmission } from '../useHomework';
import { AttemptView, FeedbackNote, PreviousAttempts } from './AttemptView';

/** One student's work, with the teacher's review beside it. */
export function ReviewPanels({
  homework,
  row,
  canReview,
  hasNext,
  onDone,
}: {
  homework: HomeworkSummary;
  row: HomeworkRosterRow & { submissionId: string };
  canReview: boolean;
  hasNext: boolean;
  onDone: () => void;
}) {
  const submission = useSubmission(homework.id, row.submissionId);
  const data = submission.data;
  return (
    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1.7fr)_minmax(270px,1fr)]">
      <Panel id="work" title={row.fullName} sub={(row.attemptNumber ?? 1) > 1 ? `Try ${row.attemptNumber}` : 'First try'}>
        {submission.error ? <AlertBanner variant="error" message={getSafeErrorMessage(submission.error)} /> : null}
        {submission.isLoading ? <SkeletonBlock className="h-40" /> : null}
        {data ? (
          <>
            <AttemptView attempt={data} audience="teacher" />
            <PreviousAttempts attempts={data.previousAttempts} audience="teacher" />
          </>
        ) : null}
      </Panel>
      {data ? (
        canReview ? (
          <ReviewForm key={data.attemptNumber} homework={homework} submission={data} studentName={row.fullName} hasNext={hasNext} onDone={onDone} />
        ) : (
          <Panel title="Review">
            {data.teacherFeedback ? <FeedbackNote status={data.status} text={data.teacherFeedback} /> : null}
            <p className="text-slate-600">Only the subject’s teacher or the school admin can review this work.</p>
          </Panel>
        )
      ) : null}
    </div>
  );
}

function ReviewForm({
  homework,
  submission,
  studentName,
  hasNext,
  onDone,
}: {
  homework: HomeworkSummary;
  submission: HomeworkSubmission;
  studentName: string;
  hasNext: boolean;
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
    if (decision === 'returned' && !feedback.trim()) return setFeedbackError('Tell the student what to correct.');
    if (decision === 'reviewed' && maxMarks !== null && (marks.trim() === '' || !(value >= 0 && value <= maxMarks) || value * 4 !== Math.round(value * 4))) {
      return setMarksError(`Enter marks from 0 to ${maxMarks}. Halves and quarters are fine.`);
    }
    try {
      await review.mutateAsync({
        submissionId: submission.id,
        decision,
        attemptNumber: submission.attemptNumber,
        marksObtained: decision === 'reviewed' && maxMarks !== null ? value : null,
        feedback: feedback.trim(),
      });
      toast({ title: decision === 'reviewed' ? `Review saved for ${studentName}` : `Sent back to ${studentName}`, variant: 'success' });
      onDone();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <Panel title="Your review">
      <form
        className="space-y-3.5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save('reviewed');
        }}
      >
        {maxMarks !== null ? (
          <FieldWrapper label={`Marks out of ${maxMarks}`} htmlFor="review-marks" error={marksError}>
            <Input id="review-marks" inputMode="decimal" className="h-12 text-lg font-semibold" value={marks} hasError={Boolean(marksError)} onChange={(e) => setMarks(e.target.value)} />
          </FieldWrapper>
        ) : null}
        <FieldWrapper label="Feedback" htmlFor="review-feedback" hint="The student sees this as soon as you save." error={feedbackError}>
          <Textarea
            id="review-feedback"
            rows={6}
            value={feedback}
            maxLength={2000}
            hasError={Boolean(feedbackError)}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="What went well, and what to improve"
          />
        </FieldWrapper>
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <Button type="submit" size="lg" className="w-full" isLoading={review.isPending}>
          {hasNext ? 'Save and open next' : 'Save review'}
        </Button>
        <Button type="button" size="lg" variant="outline" className="w-full" disabled={review.isPending} onClick={() => void save('returned')}>
          Send back to correct
        </Button>
      </form>
    </Panel>
  );
}
