import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { cn } from '@/shared/lib/cn';
import {
  useDeleteStaffAttendance,
  useHrLeaveBalances,
  useHrLeaves,
  useRecordStaffAttendance,
  useStaffAttendance,
  useStaffList,
  useUpdateLeaveStatus,
} from '../../hooks/useSchoolAdmin';
import type { HrLeaveItem, StaffAttendanceItem, StaffLeaveBalanceItem, StaffMemberItem } from '../../types/schoolAdminTypes';

type Status = StaffAttendanceItem['status'] | 'unmarked';

const STATUS: Record<Status, { label: string; look: string; order: number }> = {
  unmarked: { label: 'Not marked', look: 'bg-slate-100 text-slate-600', order: 0 },
  late: { label: 'Late', look: 'bg-amber-300 text-amber-900', order: 1 },
  half_day: { label: 'Half day', look: 'bg-amber-100 text-amber-800', order: 2 },
  present: { label: 'Present', look: 'bg-brand-50 text-brand-700', order: 3 },
  absent: { label: 'Absent', look: 'bg-rose-600 text-white', order: 4 },
  on_leave: { label: 'On leave', look: 'bg-slate-600 text-white', order: 5 },
};
const LEAVE_NAMES: Record<string, string> = { casual: 'Casual leave', sick: 'Sick leave', earned: 'Earned leave', lop: 'Unpaid leave' };
const SHORT_LIST = 10;

const clock = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};
const covers = (leave: HrLeaveItem, day: string) =>
  leave.startDate.slice(0, 10) <= day && day <= leave.endDate.slice(0, 10);

export function StaffTodayTab({ date, isToday, onAddLeave, onEditTime }: {
  date: string;
  isToday: boolean;
  /** Not set for people who may not add leave for others. */
  onAddLeave?: () => void;
  onEditTime: (staffId: string) => void;
}) {
  const { toast } = useToast();
  const staff = useStaffList();
  const attendance = useStaffAttendance({ date });
  const leaves = useHrLeaves();
  const record = useRecordStaffAttendance();
  const remove = useDeleteStaffAttendance();
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  /** What each person's record was before the last change made here. */
  const [undo, setUndo] = useState<Record<string, StaffAttendanceItem | null>>({});

  const records = new Map((attendance.data ?? []).map((a) => [a.staffId, a]));
  const onLeave = new Set(
    (leaves.data ?? []).filter((l) => l.status === 'approved' && covers(l, date)).map((l) => l.staffId),
  );
  const people = (staff.data ?? [])
    .filter((s) => s.isActive !== false)
    .map((member) => {
      const saved = records.get(member.id) ?? null;
      const status: Status = saved?.status ?? (onLeave.has(member.id) ? 'on_leave' : 'unmarked');
      // A row changed here keeps its place, so Undo stays where the click was.
      const placed: Status = member.id in undo ? (undo[member.id]?.status ?? 'unmarked') : status;
      return { member, saved, status, placed };
    })
    .sort((a, b) => STATUS[a.placed].order - STATUS[b.placed].order || a.member.fullName.localeCompare(b.member.fullName));
  const count = (...statuses: Status[]) => people.filter((p) => statuses.includes(p.status)).length;
  const unmarked = count('unmarked');
  const away = count('absent', 'on_leave');

  const search = query.trim().toLowerCase();
  const found = people.filter(({ member }) => `${member.fullName} ${member.designation}`.toLowerCase().includes(search));
  const rows = showAll || search ? found : found.slice(0, SHORT_LIST);

  const change = async (member: StaffMemberItem, saved: StaffAttendanceItem | null, action: () => Promise<unknown>) => {
    setBusyId(member.id);
    try {
      await action();
      setUndo((prev) => ({ ...prev, [member.id]: saved }));
    } catch (err) {
      toast({ title: `Could not save ${member.fullName}`, description: getSafeErrorMessage(err), variant: 'error' });
    } finally {
      setBusyId(null);
    }
  };
  const mark = (member: StaffMemberItem, saved: StaffAttendanceItem | null, type: 'in' | 'out' | 'absent') =>
    change(member, saved, () =>
      record.mutateAsync({
        staffId: member.id,
        attendanceDate: date,
        checkInTime: type === 'in' ? clock() : type === 'out' ? (saved?.checkInTime ?? null) : null,
        checkOutTime: type === 'out' ? clock() : null,
        status: type === 'absent' ? 'absent' : (saved?.status ?? 'present'),
        remarks: saved?.remarks ?? null,
      }),
    );
  const takeBack = async (member: StaffMemberItem, saved: StaffAttendanceItem | null) => {
    const before = undo[member.id];
    setBusyId(member.id);
    try {
      if (before) {
        await record.mutateAsync({
          staffId: member.id,
          attendanceDate: date,
          checkInTime: before.checkInTime,
          checkOutTime: before.checkOutTime,
          status: before.status,
          remarks: before.remarks,
        });
      } else if (saved) {
        await remove.mutateAsync(saved.id);
      }
      setUndo(({ [member.id]: _done, ...rest }) => rest);
    } catch (err) {
      toast({ title: 'Could not undo this', description: getSafeErrorMessage(err), variant: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const error = staff.error ?? attendance.error;
  if (error) return <AlertBanner variant="error" message={getSafeErrorMessage(error)} />;

  return (
    <div className="grid items-start gap-6 text-sm tabular-nums lg:grid-cols-[minmax(0,2fr)_minmax(310px,1fr)]">
      {staff.isLoading || attendance.isLoading ? (
        <SkeletonBlock className="h-[600px]" />
      ) : (
        <Card className="min-w-0 overflow-hidden">
          <div className="flex flex-wrap items-end gap-x-5 gap-y-3 px-6 pt-5 pb-4">
            <div className="flex-[1_1_260px]">
              <h2 className="text-base font-semibold">Staff at school</h2>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
                <span className="font-display text-[40px] leading-tight font-bold tracking-[-0.03em]">
                  {count('present', 'late', 'half_day')} of {people.length}
                </span>
                <span className="text-slate-600">
                  {unmarked > 0 ? `${unmarked} not marked yet, ` : ''}
                  {away} away
                </span>
              </div>
            </div>
            <label className="flex h-11 flex-[0_1_220px] items-center gap-2 rounded-[10px] border border-slate-300 px-3 text-slate-500 focus-within:border-brand-700 focus-within:ring-2 focus-within:ring-brand-700/20">
              <Search className="size-[18px] shrink-0" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Find staff"
                placeholder="Find staff"
                className="min-w-0 flex-1 bg-transparent text-slate-900 outline-none placeholder:text-slate-500"
              />
            </label>
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[660px] text-left">
              <thead className="bg-white text-[13px] text-slate-600 [&_th]:border-b [&_th]:border-slate-300 [&_th]:px-2 [&_th]:py-2.5 [&_th]:font-semibold">
                <tr>
                  <th scope="col" className="w-[33%] pl-6!">Name</th>
                  <th scope="col" className="w-[12%]">In</th>
                  <th scope="col" className="w-[12%]">Out</th>
                  <th scope="col" className="w-[16%]">Status</th>
                  <th scope="col" className="w-[27%] pr-6! text-right">Mark</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ member, saved, status }) => {
                  const busy = busyId === member.id;
                  const here = Boolean(saved?.checkInTime) && !saved?.checkOutTime;
                  return (
                    <tr key={member.id} className="h-[60px] [&>*]:border-b [&>*]:border-hairline [&>*]:px-2">
                      <th scope="row" className="pl-6! font-normal">
                        <strong className="font-semibold">{member.fullName}</strong>
                        <p className="text-[13px] text-slate-600">{member.designation}</p>
                      </th>
                      <td>{saved?.checkInTime ?? '–'}</td>
                      <td>{saved?.checkOutTime ?? '–'}</td>
                      <td>
                        <span className={cn('inline-block rounded-[7px] px-2.5 py-1 text-[13px] font-semibold whitespace-nowrap', STATUS[status].look)}>
                          {STATUS[status].label}
                        </span>
                      </td>
                      <td className="pr-6!">
                        <div className="flex justify-end gap-2">
                          {member.id in undo ? (
                            <Button variant="ghost" className="px-3 text-brand-700" isLoading={busy} aria-label={`Undo for ${member.fullName}`} onClick={() => void takeBack(member, saved)}>
                              Undo
                            </Button>
                          ) : !isToday ? (
                            <Button variant="outline" className="px-3" aria-label={`Enter time for ${member.fullName}`} onClick={() => onEditTime(member.id)}>
                              Enter time
                            </Button>
                          ) : status === 'unmarked' ? (
                            <>
                              <Button variant="outline" className="px-3 text-slate-700" disabled={busy} aria-label={`Mark ${member.fullName} absent`} onClick={() => void mark(member, saved, 'absent')}>
                                Absent
                              </Button>
                              <Button className="px-3.5" disabled={busy} aria-label={`Mark ${member.fullName} in`} onClick={() => void mark(member, saved, 'in')}>
                                Mark in
                              </Button>
                            </>
                          ) : here ? (
                            <Button variant="outline" className="px-3" disabled={busy} aria-label={`Mark ${member.fullName} out`} onClick={() => void mark(member, saved, 'out')}>
                              Mark out
                            </Button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex min-h-[60px] items-center justify-between gap-3 px-6 py-2.5 text-slate-600">
            <span>{found.length === 0 ? 'No one matches that name' : `Showing ${rows.length} of ${people.length}`}</span>
            {!search && people.length > SHORT_LIST ? (
              <Button variant="outline" onClick={() => setShowAll((v) => !v)}>
                {showAll ? 'Show fewer' : 'Show everyone'}
              </Button>
            ) : null}
          </div>
        </Card>
      )}
      <LeaveRequests leaves={leaves.data ?? []} loading={leaves.isLoading} staff={staff.data ?? []} onAddLeave={onAddLeave} />
    </div>
  );
}

function describeDates(leave: HrLeaveItem): string {
  const start = leave.startDate.slice(0, 10);
  const end = leave.endDate.slice(0, 10);
  const part = (value: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-IN', { ...options, timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
  const day = (value: string) => `${part(value, { weekday: 'short' })} ${part(value, { day: 'numeric' })}`;
  const month = (value: string) => part(value, { month: 'long' });
  if (start === end) return `${day(start)} ${month(start)}`;
  // "Tue 22 to Wed 23 December"
  return start.slice(0, 7) === end.slice(0, 7)
    ? `${day(start)} to ${day(end)} ${month(end)}`
    : `${day(start)} ${month(start)} to ${day(end)} ${month(end)}`;
}

function describeBalance(leave: HrLeaveItem, balance: StaffLeaveBalanceItem | undefined): string | null {
  if (!balance) return null;
  if (leave.leaveType === 'casual') return `Has used ${balance.casualUsed} of ${balance.casualQuota} casual days.`;
  if (leave.leaveType === 'sick') return `Has used ${balance.sickUsed} of ${balance.sickQuota} sick days.`;
  if (leave.leaveType === 'earned') return `Has used ${balance.earnedUsed} of ${balance.earnedQuota} earned days.`;
  return `Has taken ${balance.lopDays} unpaid days this year.`;
}

function LeaveRequests({ leaves, loading, staff, onAddLeave }: {
  leaves: HrLeaveItem[];
  loading: boolean;
  staff: StaffMemberItem[];
  onAddLeave?: () => void;
}) {
  const { toast } = useToast();
  const balances = useHrLeaveBalances();
  const update = useUpdateLeaveStatus();
  // Decided here just now: they stay on screen, so the next step is at hand.
  const [decided, setDecided] = useState<ReadonlySet<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const shown = leaves.filter((l) => l.status === 'pending' || decided.has(l.id));

  const decide = async (leave: HrLeaveItem, status: 'approved' | 'rejected') => {
    setBusyId(leave.id);
    try {
      await update.mutateAsync({ leaveId: leave.id, status });
      setDecided((prev) => new Set(prev).add(leave.id));
    } catch (err) {
      toast({ title: 'Could not update the leave', description: getSafeErrorMessage(err), variant: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card className="min-w-0 px-6 pt-5 pb-6">
      <div className="flex items-center justify-between gap-2.5">
        <h2 className="text-base font-semibold">Leave requests</h2>
        {onAddLeave ? (
          <button type="button" onClick={onAddLeave} className="h-10 cursor-pointer font-semibold text-brand-700 hover:underline">
            Add leave
          </button>
        ) : null}
      </div>
      {loading ? <SkeletonBlock className="mt-3 h-40" /> : null}
      {!loading && shown.length === 0 ? <p className="mt-2 text-slate-600">No requests are waiting.</p> : null}
      {shown.map((leave) => {
        const person = staff.find((s) => s.id === leave.staffId);
        const name = leave.staffName ?? person?.fullName ?? 'Staff member';
        const balance = describeBalance(leave, balances.data?.find((b) => b.staffId === leave.staffId));
        return (
          <article key={leave.id} className="mt-3 flex flex-col gap-2.5 border-t border-hairline pt-4">
            <div>
              <strong className="font-semibold">{name}</strong>
              {person ? <p className="text-slate-600">{person.designation}</p> : null}
            </div>
            <div>
              <p className="font-display text-lg leading-snug font-bold">{describeDates(leave)}</p>
              <p className="text-slate-600">
                {LEAVE_NAMES[leave.leaveType] ?? leave.leaveType}, {leave.reason}
              </p>
            </div>
            {balance ? <p className="rounded-[10px] bg-slate-100 px-3 py-2.5 text-slate-700">{balance}</p> : null}
            {leave.status === 'pending' ? (
              <div className="flex gap-2">
                <Button size="lg" className="flex-1" disabled={busyId === leave.id} aria-label={`Approve leave for ${name}`} onClick={() => void decide(leave, 'approved')}>
                  Approve
                </Button>
                <Button size="lg" variant="outline" className="flex-1 text-slate-700" disabled={busyId === leave.id} aria-label={`Reject leave for ${name}`} onClick={() => void decide(leave, 'rejected')}>
                  Reject
                </Button>
              </div>
            ) : (
              <div role="status" className="flex min-h-11 flex-wrap items-center gap-3">
                <span className={cn('rounded-[7px] px-2.5 py-1 text-[13px] font-semibold', leave.status === 'approved' ? 'bg-brand-50 text-brand-700' : 'bg-slate-600 text-white')}>
                  {leave.status === 'approved' ? 'Approved' : 'Rejected'}
                </span>
                {leave.status === 'approved' ? (
                  <Link to="/school-admin/covers" className="font-semibold text-brand-700 underline">
                    Arrange cover
                  </Link>
                ) : null}
              </div>
            )}
          </article>
        );
      })}
    </Card>
  );
}
