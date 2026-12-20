import type { ChipTone } from '@/shared/components/ui/Kit';
import type { PtaAppointmentItem } from './types/classTeacherTypes';

export const MEETING_STATUS: Record<PtaAppointmentItem['status'], { label: string; tone: ChipTone }> = {
  pending: { label: 'Waiting', tone: 'amber' },
  approved: { label: 'Confirmed', tone: 'blue' },
  rescheduled: { label: 'New time', tone: 'violet' },
  completed: { label: 'Done', tone: 'grey' },
};

const SLOT = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** "Tue, 22 Dec, 3:20 pm" */
export function slotLabel(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : SLOT.format(date);
}

/** A saved time in the form a date-and-time field needs, on this device's clock. */
export function slotInput(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`;
}
