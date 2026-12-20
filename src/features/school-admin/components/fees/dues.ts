export type ReminderChannel = 'whatsapp' | 'sms' | 'ivr_call' | 'call';

export const CHANNEL_LABELS: Record<ReminderChannel, string> = {
  whatsapp: 'WhatsApp',
  sms: 'SMS',
  ivr_call: 'Auto call',
  call: 'Phone call',
};

const DAY_MS = 86_400_000;
export const plainClass = (name: string | undefined) => (name ?? '').replace(/^Grade\s+/i, '');

/** Whole days since the due date, by calendar day. */
export function daysOverdue(dueDate: string, now = new Date()): number {
  const [year = 0, month = 1, day = 1] = dueDate.slice(0, 10).split('-').map(Number);
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(year, month - 1, day)) / DAY_MS);
}
