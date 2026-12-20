import { useState } from 'react';
import { MessageSquare, PhoneCall, Send } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { cn } from '@/shared/lib/cn';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import type { FeeDefaulterItem } from '../../types/schoolAdminTypes';
import { CHANNEL_LABELS, daysOverdue, plainClass, type ReminderChannel } from './dues';

const PAGE_SIZE = 8;
const CHANNEL_BUTTONS = [
  { channel: 'whatsapp', icon: MessageSquare },
  { channel: 'sms', icon: Send },
  { channel: 'ivr_call', icon: PhoneCall },
] as const;

function lastReminder(item: FeeDefaulterItem): string {
  if (!item.lastReminderChannel) return 'None sent';
  const channel = CHANNEL_LABELS[item.lastReminderChannel as ReminderChannel] ?? item.lastReminderChannel;
  if (!item.lastReminderAt) return channel;
  return `${channel}, ${new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(item.lastReminderAt))}`;
}

/** One row per unpaid fee, with one action. Reminders go to everyone who is ticked. */
export function DuesTable({
  items,
  mode,
  selected,
  onSelect,
  activeId,
  onCollect,
  onRemind,
}: {
  items: FeeDefaulterItem[];
  mode: 'overdue' | 'soon';
  selected: ReadonlySet<string>;
  onSelect: (ledgerIds: string[], on: boolean) => void;
  activeId: string | null;
  onCollect: (item: FeeDefaulterItem) => void;
  onRemind: (channel: ReminderChannel) => void;
}) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const start = current * PAGE_SIZE;
  const rows = items.slice(start, start + PAGE_SIZE);

  const picked = items.filter((i) => selected.has(i.ledgerId));
  const students = new Set(picked.map((i) => i.studentId)).size;
  const total = picked.reduce((sum, i) => sum + i.dueAmountMinorUnits, 0);
  const allPicked = items.length > 0 && picked.length === items.length;

  return (
    <Card className="min-w-0 overflow-hidden text-sm tabular-nums">
      <div
        className={cn(
          'flex min-h-16 flex-wrap items-center gap-x-3.5 gap-y-2.5 px-4 py-3',
          picked.length > 0 ? 'bg-highlight text-white' : 'bg-slate-100 text-slate-700',
        )}
        aria-live="polite"
      >
        {picked.length > 0 ? (
          <>
            <strong className="flex-[1_1_200px] font-semibold">
              {students} {students === 1 ? 'family' : 'families'} selected, {formatCurrencyMinor(total)} due
            </strong>
            <span className="text-highlight-soft">Remind by</span>
            {CHANNEL_BUTTONS.map(({ channel, icon: Icon }) => (
              <button
                key={channel}
                type="button"
                onClick={() => onRemind(channel)}
                className="flex h-10 cursor-pointer items-center gap-2 rounded-[9px] bg-white px-3 font-semibold text-highlight hover:bg-highlight-soft"
              >
                <Icon className="size-4" /> {CHANNEL_LABELS[channel]}
              </button>
            ))}
          </>
        ) : (
          <span>Tick families to send them a reminder.</span>
        )}
      </div>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[660px] text-left">
          <thead className="bg-white text-[13px] text-slate-600 [&_th]:border-b [&_th]:border-slate-300 [&_th]:px-3 [&_th]:py-2.5 [&_th]:font-semibold">
            <tr>
              <th scope="col" className="w-[6%]">
                <input
                  type="checkbox"
                  aria-label={`Select all ${items.length}`}
                  checked={allPicked}
                  onChange={(event) => onSelect(items.map((i) => i.ledgerId), event.target.checked)}
                  className="block size-[18px] accent-brand-700"
                />
              </th>
              <th scope="col" className="w-[32%]">Student and parent</th>
              <th scope="col" className="w-[15%] text-right">Due</th>
              <th scope="col" className="w-[14%] text-right">{mode === 'overdue' ? 'Overdue by' : 'Due on'}</th>
              <th scope="col" className="w-[20%]">Last reminder</th>
              <th scope="col" className="w-[13%] text-right">Payment</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => {
              const on = selected.has(item.ledgerId);
              const days = daysOverdue(item.dueDate);
              return (
                <tr key={item.ledgerId} className={cn('[&>*]:border-b [&>*]:border-hairline [&>*]:px-3 [&>*]:py-3', on && 'bg-brand-50/60')}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Select ${item.studentName}, ${item.title ?? 'fee'}`}
                      checked={on}
                      onChange={(event) => onSelect([item.ledgerId], event.target.checked)}
                      className="block size-[18px] accent-brand-700"
                    />
                  </td>
                  <th scope="row" className="font-normal">
                    <strong className="font-semibold">{item.studentName}</strong>{' '}
                    <span className="text-slate-600">{plainClass(item.className)}</span>
                    <p className="text-[13px] text-slate-600">{item.parentName ?? 'No parent name'}</p>
                  </th>
                  <td className="text-right font-semibold">{formatCurrencyMinor(item.dueAmountMinorUnits)}</td>
                  <td className="text-right">
                    {mode === 'overdue' ? `${days} ${days === 1 ? 'day' : 'days'}` : formatDateShort(item.dueDate)}
                  </td>
                  <td className="text-slate-600">{lastReminder(item)}</td>
                  <td className="text-right">
                    <Button
                      variant={item.ledgerId === activeId ? 'primary' : 'outline'}
                      className="px-3"
                      aria-label={`Collect from ${item.studentName}, ${item.title ?? 'fee'}`}
                      onClick={() => onCollect(item)}
                    >
                      Collect
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-slate-600">
        <span>
          {start + 1} to {start + rows.length} of {items.length}
        </span>
        <div className="flex gap-2">
          {current > 0 ? (
            <Button variant="outline" onClick={() => setPage(current - 1)}>
              Back
            </Button>
          ) : null}
          {current < pages - 1 ? (
            <Button variant="outline" onClick={() => setPage(current + 1)}>
              Next {Math.min(PAGE_SIZE, items.length - start - PAGE_SIZE)}
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
