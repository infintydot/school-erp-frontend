import { useState } from 'react';
import { ExternalLink, FileText, Image } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Chip } from '@/shared/components/ui/Kit';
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
            className="flex w-full cursor-pointer items-center gap-2 min-h-11 rounded-[10px] border border-slate-300 bg-white px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
          >
            <Icon className="h-4 w-4 shrink-0 text-brand-700" />
            <span className="min-w-0 flex-1 truncate font-semibold">{file.fileName}</span>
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
      className={`rounded-xl px-4 py-3 text-sm ${
        status === 'returned' ? 'bg-amber-100 text-amber-800' : 'bg-brand-50 text-brand-900'
      }`}
    >
      <p className="font-semibold">
        {status === 'returned' ? 'What to correct' : 'From your teacher'}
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
      <p className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        Handed in {formatDateTime(attempt.submittedAt)}
        {attempt.isLate ? <Chip tone="amber">Late</Chip> : null}
      </p>
      {attempt.submissionText ? (
        <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm break-words whitespace-pre-wrap text-slate-800">
          {attempt.submissionText}
        </p>
      ) : null}
      {attempt.files.length > 0 ? <FileLinks files={attempt.files} audience={audience} /> : null}
      {attempt.attachmentUrl && /^https?:\/\//i.test(attempt.attachmentUrl) ? (
        <a
          href={attempt.attachmentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-sm font-semibold break-all text-brand-700 underline"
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
    <details className="rounded-xl border border-hairline px-4 py-2.5">
      <summary className="cursor-pointer text-sm font-semibold">
        Earlier tries ({attempts.length})
      </summary>
      <div className="mt-2 divide-y divide-slate-100">
        {attempts.map((attempt) => (
          <div key={attempt.attemptNumber} className="space-y-2 py-3">
            <p className="text-sm font-semibold">Try {attempt.attemptNumber}</p>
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
