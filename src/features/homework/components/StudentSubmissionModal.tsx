import { useState } from 'react';
import { Paperclip, Send, X } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Textarea } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { formatDateShort } from '@/shared/lib/formatters';
import {
  ACCEPTED_FILE_TYPES,
  formatFileSize,
  getFileProblem,
  localIsoDate,
  MAX_FILES,
} from '../homeworkFormat';
import type { HomeworkSubmission, StudentHomeworkItem } from '../homeworkTypes';
import { useMySubmission, useSubmitHomework } from '../useHomework';
import { AttemptView, FeedbackNote, PreviousAttempts } from './AttemptView';

export function StudentSubmissionModal({
  homework,
  onClose,
}: {
  homework: StudentHomeworkItem;
  onClose: () => void;
}) {
  const submission = useMySubmission(homework.id);
  const [isSending, setIsSending] = useState(false);

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !isSending && onClose()}
      title={homework.title}
      description={`${homework.subjectName}, due ${formatDateShort(homework.dueDate)}`}
      maxWidth="max-w-xl"
    >
      {submission.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(submission.error)} />
      ) : submission.isLoading ? (
        <SkeletonBlock className="h-40" />
      ) : submission.data?.status === 'reviewed' ? (
        <ReviewedWork homework={homework} submission={submission.data} />
      ) : (
        <SubmissionForm
          homework={homework}
          current={submission.data ?? null}
          onSendingChange={setIsSending}
          onDone={onClose}
        />
      )}
    </Modal>
  );
}

function ReviewedWork({
  homework,
  submission,
}: {
  homework: StudentHomeworkItem;
  submission: HomeworkSubmission;
}) {
  return (
    <div className="space-y-4">
      {submission.marksObtained !== null ? (
        <p className="text-slate-600">
          Marks:{' '}
          <strong className="text-lg text-slate-900">
            {submission.marksObtained} of {homework.maxMarks}
          </strong>
        </p>
      ) : null}
      {submission.teacherFeedback ? (
        <FeedbackNote status="reviewed" text={submission.teacherFeedback} />
      ) : null}
      <AttemptView attempt={submission} audience="student" />
      <PreviousAttempts attempts={submission.previousAttempts} audience="student" />
    </div>
  );
}

function SubmissionForm({
  homework,
  current,
  onSendingChange,
  onDone,
}: {
  homework: StudentHomeworkItem;
  current: HomeworkSubmission | null;
  onSendingChange: (sending: boolean) => void;
  onDone: () => void;
}) {
  const { toast } = useToast();
  const submit = useSubmitHomework();
  const [text, setText] = useState(current?.submissionText ?? '');
  const [keptFiles, setKeptFiles] = useState(current?.files ?? []);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);

  const isReturned = current?.status === 'returned';
  const willBeLate = !isReturned && localIsoDate() > homework.dueDate;
  const fileCount = keptFiles.length + newFiles.length;

  const addFiles = (chosen: File[]) => {
    const problem = chosen.map(getFileProblem).find(Boolean);
    if (problem) {
      setError(problem);
    } else if (fileCount + chosen.length > MAX_FILES) {
      setError(`You can attach up to ${MAX_FILES} files.`);
    } else {
      setError(null);
      setNewFiles((files) => [...files, ...chosen]);
    }
  };

  const send = async () => {
    if (!text.trim() && fileCount === 0) {
      setError('Write your answer or attach at least one file.');
      return;
    }
    setError(null);
    onSendingChange(true);
    try {
      await submit.mutateAsync({
        homeworkId: homework.id,
        submissionText: text.trim(),
        files: newFiles,
        keepFileIds: keptFiles.map((file) => file.id),
        baseAttemptNumber: current?.attemptNumber ?? 0,
      });
      toast({ title: 'Homework handed in', description: homework.title, variant: 'success' });
      onDone();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    } finally {
      onSendingChange(false);
    }
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      {isReturned && current.teacherFeedback ? (
        <FeedbackNote status="returned" text={current.teacherFeedback} />
      ) : null}
      <p className="rounded-xl bg-slate-100 px-4 py-3 break-words whitespace-pre-wrap text-slate-900">
        {homework.description}
      </p>
      {willBeLate ? (
        <AlertBanner
          variant="warning"
          message={
            current
              ? 'The due date has passed. If you change your work now, your teacher sees it as late.'
              : 'The due date has passed. Your teacher sees this work as late.'
          }
        />
      ) : null}

      <FieldWrapper label="Your answer" htmlFor="homework-answer">
        <Textarea
          id="homework-answer"
          value={text}
          maxLength={4000}
          className="min-h-32"
          disabled={submit.isPending}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type your answer, or attach photos of your notebook below"
        />
      </FieldWrapper>

      <div className="space-y-2">
        <p className="text-[13px] font-semibold">
          Your pages ({fileCount} of {MAX_FILES})
        </p>
        {keptFiles.map((file) => (
          <FileRow
            key={file.id}
            name={file.fileName}
            size={file.sizeBytes}
            disabled={submit.isPending}
            onRemove={() => setKeptFiles((files) => files.filter((f) => f.id !== file.id))}
          />
        ))}
        {newFiles.map((file, index) => (
          <FileRow
            key={`${file.name}-${file.lastModified}-${index}`}
            name={file.name}
            size={file.size}
            disabled={submit.isPending}
            onRemove={() => setNewFiles((files) => files.filter((_, i) => i !== index))}
          />
        ))}
        {fileCount < MAX_FILES ? (
          <label className="flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-400 bg-slate-50 px-3 text-sm font-semibold text-brand-700 focus-within:ring-2 focus-within:ring-brand-700/30 hover:bg-brand-50">
            <Paperclip className="h-4 w-4" /> Add photos or PDF
            <input
              type="file"
              multiple
              accept={ACCEPTED_FILE_TYPES.join(',')}
              disabled={submit.isPending}
              className="sr-only"
              onChange={(e) => {
                addFiles(Array.from(e.target.files ?? []));
                e.target.value = '';
              }}
            />
          </label>
        ) : null}
        <p className="text-[13px] text-slate-600">PDF, JPG, PNG or WEBP, up to 10 MB each.</p>
      </div>

      {error ? <AlertBanner variant="error" message={error} /> : null}
      <Button type="submit" size="lg" className="w-full" isLoading={submit.isPending}>
        <Send className="h-4 w-4" />
        {submit.isPending ? 'Sending...' : current ? 'Send again' : fileCount > 0 ? `Hand in ${fileCount} ${fileCount === 1 ? 'page' : 'pages'}` : 'Hand in'}
      </Button>
      {current ? (
        <PreviousAttempts
          attempts={[current, ...current.previousAttempts]}
          audience="student"
        />
      ) : null}
    </form>
  );
}

function FileRow({
  name,
  size,
  disabled,
  onRemove,
}: {
  name: string;
  size: number;
  disabled: boolean;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-[10px] border border-slate-300 py-1 pr-1 pl-3 text-sm">
      <span className="min-w-0 flex-1 truncate font-medium text-slate-700">{name}</span>
      <span className="shrink-0 text-slate-500">{formatFileSize(size)}</span>
      <Button
        type="button"
        variant="ghost"
        disabled={disabled}
        aria-label={`Remove ${name}`}
        onClick={onRemove}
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
