import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { cn } from '@/shared/lib/cn';
import { useAttendanceSheet, useMarkAttendance } from '@/shared/lib/teaching';
import type { AttendanceSheet, AttendanceStatus } from '@/shared/types/teaching';

const OPTIONS: Array<{ value: AttendanceStatus; label: string; chip: string; active: string }> = [
  { value: 'present', label: 'Present', chip: 'bg-brand-50 text-brand-700', active: 'border-brand-700 bg-brand-50 text-brand-700' },
  { value: 'absent', label: 'Absent', chip: 'bg-rose-600 text-white', active: 'border-rose-600 bg-rose-600 text-white' },
  { value: 'late', label: 'Late', chip: 'bg-amber-300 text-amber-900', active: 'border-amber-300 bg-amber-300 text-amber-900' },
  { value: 'excused', label: 'Excused', chip: 'bg-slate-600 text-white', active: 'border-slate-600 bg-slate-600 text-white' },
];
const DAY_FORMAT = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

/** One class, one day. The server decides who may mark it. */
export function AttendanceSheetCard({ classId }: { classId: string }) {
  const [date, setDate] = useState<string>();
  const sheet = useAttendanceSheet(classId, date);

  if (sheet.error) {
    return (
      <div className="space-y-3">
        <AlertBanner variant="error" message={getSafeErrorMessage(sheet.error)} />
        {date ? (
          <Button variant="outline" onClick={() => setDate(undefined)}>
            Back to today
          </Button>
        ) : null}
      </div>
    );
  }
  if (!sheet.data) return <SkeletonBlock className="h-96" />;
  return <Sheet key={`${sheet.data.classId}-${sheet.data.date}`} sheet={sheet.data} onDateChange={setDate} />;
}

function ownerMessage({ taker, canMark, isBackup, className }: AttendanceSheet): string {
  if (!taker) {
    return canMark
      ? 'There is no timetable for this day, so the class teacher takes attendance.'
      : `There is no timetable for this day. Only the class teacher of ${className} can take attendance.`;
  }
  const first = `${taker.name} (${taker.subjectName}, ${taker.startTime})`;
  if (taker.coverFor) {
    if (isBackup) return `${first} covers the first period for ${taker.coverFor} and takes attendance. You can mark it if needed.`;
    return canMark
      ? `You cover the first period for ${taker.coverFor}, so you take attendance for this class.`
      : `${first} covers the first period for ${taker.coverFor} and takes attendance. You can view it here.`;
  }
  if (isBackup) return `${first} has the first period and normally takes attendance. You can mark it if they are away.`;
  return canMark
    ? 'You have the first period, so you take attendance for this class.'
    : `${first} has the first period and takes attendance. You can view it here.`;
}

function Sheet({
  sheet,
  onDateChange,
}: {
  sheet: AttendanceSheet;
  onDateChange: (date: string | undefined) => void;
}) {
  const { toast } = useToast();
  const mark = useMarkAttendance();
  const [edits, setEdits] = useState<Record<string, AttendanceStatus>>({});
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  // Nobody is shown as present on a read-only sheet before attendance is taken.
  const statusOf = (student: AttendanceSheet['students'][number]): AttendanceStatus | null =>
    edits[student.studentId] ?? student.status ?? (sheet.canMark ? 'present' : null);
  const count = (status: AttendanceStatus) => sheet.students.filter((s) => statusOf(s) === status).length;

  const changeDate = (next: string) => {
    const unsaved = Object.keys(edits).length > 0;
    if (unsaved && !window.confirm('You have unsaved attendance. Leave it and open another day?')) return;
    onDateChange(next || undefined);
  };

  const submit = async () => {
    setError(null);
    try {
      await mark.mutateAsync({
        classId: sheet.classId,
        attendanceDate: sheet.date,
        entries: sheet.students.map((s) => ({ studentId: s.studentId, status: statusOf(s) ?? 'present' })),
      });
      setEdits({});
      setOpenId(null);
      toast({
        title: `Attendance saved for ${sheet.className}`,
        description: `${count('present')} present, ${count('absent')} absent, ${count('late')} late.`,
        variant: 'success',
      });
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  const set = (studentId: string, status: AttendanceStatus) => {
    setEdits((prev) => ({ ...prev, [studentId]: status }));
    setOpenId(status === 'present' ? null : studentId);
  };
  // The first-period teacher on an ordinary day needs no explanation.
  const explain = !sheet.canMark || sheet.isBackup || !sheet.taker || sheet.taker.coverFor !== null;
  const saved = sheet.marked && Object.keys(edits).length === 0;

  return (
    <section
      aria-label={`Attendance for ${sheet.className}`}
      className="-mx-4 -mt-4 bg-white sm:mx-auto sm:mt-0 sm:max-w-2xl sm:rounded-2xl sm:border sm:border-hairline"
    >
      <header className="bg-highlight px-5 pt-5 pb-4 text-white sm:rounded-t-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[22px] leading-tight font-bold">Class {sheet.className}</h1>
            <p className="text-sm text-highlight-soft">
              {DAY_FORMAT.format(new Date(`${sheet.date}T00:00:00Z`))}
              {sheet.taker ? ', first period' : ''}
            </p>
          </div>
          <input
            type="date"
            aria-label="Attendance date"
            value={sheet.date}
            onChange={(event) => changeDate(event.target.value)}
            className="h-11 rounded-[10px] border border-white/50 bg-transparent px-3 text-sm [color-scheme:dark]"
          />
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2" aria-live="polite">
          {OPTIONS.map((option) => (
            <div key={option.value}>
              <p className="font-display text-[28px] leading-tight font-bold tabular-nums">{count(option.value)}</p>
              <p className="text-[13px] text-highlight-soft">{option.label}</p>
            </div>
          ))}
        </div>
      </header>
      <p className="bg-slate-100 px-5 py-3 text-sm text-slate-700">
        {explain ? `${ownerMessage(sheet)} ` : ''}
        {sheet.canMark ? (sheet.marked ? 'Already taken. Tap anyone to change it.' : 'Everyone starts as present. Tap anyone who isn’t.') : ''}
      </p>
      {sheet.students.length === 0 ? (
        <p className="p-6 text-sm text-slate-600">No active students in this class.</p>
      ) : (
        <ul>
          {sheet.students.map((student, index) => {
            const status = statusOf(student);
            const look = OPTIONS.find((o) => o.value === status);
            const open = openId === student.studentId;
            const row = (
              <>
                <span className="min-w-7 shrink-0 text-sm whitespace-nowrap text-slate-500 tabular-nums">{student.rollNumber ?? index + 1}</span>
                <span className="min-w-0 flex-1 font-medium">{student.fullName}</span>
                <span className={cn('min-w-[68px] rounded-lg px-2.5 py-1 text-center text-[13px] font-semibold', look?.chip ?? 'bg-slate-100 text-slate-600')}>
                  {look?.label ?? 'Not taken'}
                </span>
              </>
            );
            return (
              <li key={student.studentId} className="border-b border-hairline text-base">
                {sheet.canMark ? (
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() =>
                      status === 'present' ? set(student.studentId, 'absent') : setOpenId(open ? null : student.studentId)
                    }
                    className="flex min-h-14 w-full cursor-pointer items-center gap-3 px-5 text-left"
                  >
                    {row}
                  </button>
                ) : (
                  <div className="flex min-h-14 items-center gap-3 px-5">{row}</div>
                )}
                {open && sheet.canMark ? (
                  <div role="group" aria-label={`Attendance for ${student.fullName}`} className="grid grid-cols-4 gap-1.5 px-5 pb-3.5">
                    {OPTIONS.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={status === option.value}
                        onClick={() => set(student.studentId, option.value)}
                        className={cn(
                          'h-11 cursor-pointer rounded-[9px] border text-sm font-semibold',
                          status === option.value ? option.active : 'border-slate-300 bg-white text-slate-700',
                        )}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {sheet.canMark && sheet.students.length > 0 ? (
        <footer className="sticky bottom-[calc(3.5rem+max(0.75rem,env(safe-area-inset-bottom)))] space-y-3 border-t border-hairline bg-white px-5 py-3 sm:rounded-b-2xl md:bottom-0">
          {error ? <AlertBanner variant="error" message={error} /> : null}
          <Button className="h-[52px] w-full rounded-xl text-base" disabled={saved} onClick={() => void submit()} isLoading={mark.isPending}>
            {saved ? 'Register saved' : sheet.marked ? 'Save changes' : 'Save register'}
          </Button>
        </footer>
      ) : null}
    </section>
  );
}
