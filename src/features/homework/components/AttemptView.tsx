import { useState } from 'react';
import { ExternalLink, FileText, Image } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { formatDateTime } from '@/shared/lib/formatters';
import { homeworkService } from '../homeworkService';
import type { HomeworkAttempt, HomeworkAudience, HomeworkFile } from '../homeworkTypes';
import { formatFileSize } from '../homeworkFormat';

function FileLinks({ files, audience }: { files: HomeworkFile[]; audience: HomeworkAudience }) {
  const [error, setError] = useState<string | null>(null);

  const open = async (file: HomeworkFile) => {
    setError(null);
    // Opened before the request: browsers block new tabs that appear after a wait.
    const tab = window.open('', '_blank');
    if (tab) tab.opener = null;
    try {
      const { url } = await homeworkService.getFileUrl(audience, file.id);
      if (tab) tab.location.replace(url);
      else window.location.assign(url);
    } catch (err) {
      tab?.close();
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-1.5">
      {error ? <AlertBanner variant="error" message={error} /> : null}
      {files.map((file) => {
        const Icon = file.contentType === 'application/pdf' ? FileText : Image;
        return (
          <button
            key={file.id}
            type="button"
            onClick={() => void open(file)}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"
          >
            <Icon className="h-4 w-4 shrink-0 text-brand-700" />
            <span className="min-w-0 flex-1 truncate font-medium">{file.fileName}</span>
            <span className="shrink-0 text-slate-500">{formatFileSize(file.sizeBytes)}</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </button>
        );
      })}
    </div>
  );
}

export function FeedbackNote({ status, text }: { status: string; text: string }) {
  return (
    <div
      className={`rounded-lg p-3 text-xs ${
        status === 'returned' ? 'bg-amber-50 text-amber-950' : 'bg-emerald-50/70 text-emerald-950'
      }`}
    >
      <p className="font-semibold">
        {status === 'returned' ? 'What to correct' : 'Teacher feedback'}
      </p>
      <p className="mt-0.5 break-words whitespace-pre-wrap">{text}</p>
    </div>
  );
}

export function AttemptView({
  attempt,
  audience,
}: {
  attempt: HomeworkAttempt;
  audience: HomeworkAudience;
}) {
  return (
    <div className="space-y-2.5">
      <p className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        Submitted {formatDateTime(attempt.submittedAt)}
        {attempt.isLate ? <Badge tone="amber">Late</Badge> : null}
      </p>
      {attempt.submissionText ? (
        <p className="rounded-lg bg-slate-50 p-3 text-sm break-words whitespace-pre-wrap text-slate-800">
          {attempt.submissionText}
        </p>
      ) : null}
      {attempt.files.length > 0 ? <FileLinks files={attempt.files} audience={audience} /> : null}
      {attempt.attachmentUrl && /^https?:\/\//i.test(attempt.attachmentUrl) ? (
        <a
          href={attempt.attachmentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-xs font-medium break-all text-brand-700 underline"
        >
          {attempt.attachmentUrl}
        </a>
      ) : null}
    </div>
  );
}

export function PreviousAttempts({
  attempts,
  audience,
}: {
  attempts: HomeworkAttempt[];
  audience: HomeworkAudience;
}) {
  if (attempts.length === 0) return null;
  return (
    <details className="rounded-lg border border-slate-200 px-3 py-2">
      <summary className="cursor-pointer text-xs font-semibold text-slate-700">
        Earlier versions ({attempts.length})
      </summary>
      <div className="mt-2 divide-y divide-slate-100">
        {attempts.map((attempt) => (
          <div key={attempt.attemptNumber} className="space-y-2 py-3">
            <p className="text-xs font-semibold text-slate-900">Version {attempt.attemptNumber}</p>
            <AttemptView attempt={attempt} audience={audience} />
            {attempt.teacherFeedback ? (
              <FeedbackNote status={attempt.status} text={attempt.teacherFeedback} />
            ) : null}
          </div>
        ))}
      </div>
    </details>
  );
}
