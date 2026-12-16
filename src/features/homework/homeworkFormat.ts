import type { SubmissionStatus } from './homeworkTypes';

export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

type Tone = 'slate' | 'emerald' | 'rose' | 'amber' | 'teal';

export const STATUS_LABELS: Record<'pending' | 'missing' | SubmissionStatus, [string, Tone]> = {
  pending: ['To do', 'slate'],
  missing: ['Not submitted', 'slate'],
  submitted: ['Submitted', 'teal'],
  late: ['Submitted late', 'amber'],
  returned: ['Returned', 'amber'],
  reviewed: ['Reviewed', 'emerald'],
};

export function formatFileSize(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** YYYY-MM-DD in the device's own timezone (toISOString would give the UTC day). */
export function localIsoDate(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Explains why a chosen file cannot be attached, or returns null if it is fine. */
export function getFileProblem(file: File): string | null {
  if (!ACCEPTED_FILE_TYPES.includes(file.type)) {
    return `"${file.name}" is not a PDF, JPG, PNG or WEBP file.`;
  }
  if (file.size === 0) return `"${file.name}" is empty.`;
  if (file.size > MAX_FILE_BYTES) return `"${file.name}" is larger than 10 MB.`;
  return null;
}
