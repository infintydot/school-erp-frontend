import { useState } from 'react';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Card } from '@/shared/components/ui/Card';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { cn } from '@/shared/lib/cn';
import {
  timetableError,
  useMoveLesson,
  usePlaceLesson,
  useRemoveLesson,
  WEEKDAYS,
  type BoardLesson,
  type BoardSubject,
  type TimetableBoard,
} from '../hooks/useTimetableSetup';

/** What the next click on the grid puts down: a subject from the list, or a lesson being moved. */
type Picked = { subject: BoardSubject } | { lesson: BoardLesson };
interface Row {
  periodNumber: number | null;
  label: string;
  startTime?: string;
  endTime?: string;
}
type Times = { startTime: string; endTime: string };

/** Why a teacher or room is not free at this time, or null when both are free. */
function busyReason(board: TimetableBoard, staffId: string, room: string | null, day: number, times: Times) {
  const clash = board.busy.find(
    (b) =>
      b.dayOfWeek === day &&
      b.startTime < times.endTime &&
      b.endTime > times.startTime &&
      (b.staffId === staffId || (room !== null && b.roomNumber === room)),
  );
  if (!clash) return null;
  return clash.staffId === staffId ? `Teaching ${clash.className}` : `${room} has ${clash.className}`;
}

const at = (board: TimetableBoard, day: number, period: number) =>
  board.lessons.find((l) => l.dayOfWeek === day && l.periodNumber === period);

export function TimetableGrid({ board }: { board: TimetableBoard }) {
  const place = usePlaceLesson();
  const move = useMoveLesson();
  const remove = useRemoveLesson();
  const [picked, setPicked] = useState<Picked | null>(null);
  const [room, setRoom] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { classId, schedule, subjects, lessons } = board;

  const days = schedule?.workingDays ?? [1, 2, 3, 4, 5, 6];
  const rows: Row[] =
    schedule?.periods ??
    [...new Set(lessons.map((l) => l.periodNumber))]
      .sort((x, y) => x - y)
      .map((periodNumber) => ({ periodNumber, label: `Period ${periodNumber}` }));
  const placed = (subjectId: string) => lessons.filter((l) => l.subjectId === subjectId).length;

  /** What a click on this cell would do with the picked item, or why it cannot. */
  const target = (item: Picked, day: number, period: number, times: Times): { label: string; blocked: boolean } => {
    const there = at(board, day, period);
    if ('subject' in item) {
      const { subject } = item;
      const full = subject.weeklyPeriods !== null && placed(subject.subjectId) >= subject.weeklyPeriods;
      if (full && there?.subjectId !== subject.subjectId) return { label: 'Week is full', blocked: true };
      const reason = busyReason(board, subject.staffId, room || null, day, times);
      return reason ? { label: reason, blocked: true } : { label: there ? 'Replace' : 'Place here', blocked: false };
    }
    const { lesson } = item;
    const reason =
      busyReason(board, lesson.staffId, lesson.roomNumber, day, times) ??
      (there ? busyReason(board, there.staffId, there.roomNumber, lesson.dayOfWeek, lesson) : null);
    return reason ? { label: reason, blocked: true } : { label: there ? 'Swap' : 'Move here', blocked: false };
  };

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(timetableError(err));
    }
  };
  const drop = async (day: number, period: number) => {
    if (!picked) return;
    if ('subject' in picked) {
      // The subject stays picked, so several periods can be filled in a row.
      const { subjectId } = picked.subject;
      await run(() => place.mutateAsync({ classId, day, period, subjectId, roomNumber: room || null }));
      return;
    }
    const { dayOfWeek, periodNumber } = picked.lesson;
    const to = { day, period };
    setPicked(null);
    await run(() => move.mutateAsync({ classId, from: { day: dayOfWeek, period: periodNumber }, to }));
  };
  const pickedSubjectId = picked && 'subject' in picked ? picked.subject.subjectId : null;
  const leftToPlace = (subject: BoardSubject) =>
    subject.weeklyPeriods === null ? null : Math.max(0, subject.weeklyPeriods - placed(subject.subjectId));
  const groups = [
    { title: 'Still to place', items: subjects.filter((s) => leftToPlace(s) !== 0) },
    { title: 'All placed', items: subjects.filter((s) => leftToPlace(s) === 0) },
  ].filter((group) => group.items.length > 0);

  let status = 'Choose a subject to place it, or a lesson to move it.';
  if (!schedule) status = 'Lessons can be changed after this class has a bell schedule.';
  else if (picked && 'subject' in picked) {
    const left = leftToPlace(picked.subject);
    status =
      left === 0
        ? `All ${picked.subject.subjectName} lessons are placed`
        : `Placing ${picked.subject.subjectName} with ${picked.subject.teacherName}${left === null ? '' : `, ${left} left`}`;
  } else if (picked) {
    status = `Moving ${picked.lesson.subjectName} from ${WEEKDAYS[picked.lesson.dayOfWeek - 1]}, period ${picked.lesson.periodNumber}`;
  }

  const columns = { gridTemplateColumns: `92px repeat(${days.length}, minmax(0, 1fr))` };
  const barButton = 'h-10 cursor-pointer rounded-[9px] bg-white px-3.5 text-sm font-semibold';

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 text-sm tabular-nums lg:grid-cols-[minmax(220px,280px)_minmax(0,1fr)]">
      <section aria-label="Subjects" className="flex min-w-0 flex-col gap-4">
        {subjects.length === 0 ? (
          <p className="text-slate-600">No subject teachers are assigned to this class yet. Add them in Students & staff, under Teaching.</p>
        ) : null}
        {groups.map((group) => (
          <div key={group.title} className="flex flex-col gap-1.5">
            <h2 className="mb-0.5 text-base font-semibold">{group.title}</h2>
            {group.items.map((subject) => {
              const active = pickedSubjectId === subject.subjectId;
              return (
                <button
                  key={subject.subjectId}
                  type="button"
                  aria-pressed={active}
                  disabled={!schedule}
                  onClick={() => setPicked(active ? null : { subject })}
                  className={cn(
                    'flex min-h-[54px] w-full cursor-pointer items-center gap-2.5 rounded-[10px] border px-3.5 py-1.5 text-left disabled:cursor-not-allowed',
                    active ? 'border-brand-700 bg-brand-700 text-white' : 'border-hairline bg-white hover:border-slate-400',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <strong className="block font-semibold">{subject.subjectName}</strong>
                    <span className={cn('block truncate text-[13px]', !active && 'text-slate-600')}>{subject.teacherName}</span>
                  </span>
                  <span className="font-semibold whitespace-nowrap">
                    {subject.weeklyPeriods === null
                      ? `${placed(subject.subjectId)} placed`
                      : `${placed(subject.subjectId)} of ${subject.weeklyPeriods}`}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </section>

      <Card className="min-w-0 overflow-hidden">
        <div
          aria-live="polite"
          className={cn(
            'flex min-h-[60px] flex-wrap items-center gap-2.5 px-4 py-2.5',
            picked ? 'bg-highlight text-white' : 'bg-slate-100 text-slate-700',
          )}
        >
          <span className="flex-[1_1_240px] font-semibold">{status}</span>
          {pickedSubjectId && board.rooms.length > 0 ? (
            <SelectInput aria-label="Room for new lessons" value={room} onChange={(e) => setRoom(e.target.value)} className="w-44">
              <option value="">Own classroom</option>
              {board.rooms.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </SelectInput>
          ) : null}
          {picked && 'lesson' in picked ? (
            <button
              type="button"
              className={cn(barButton, 'text-rose-600')}
              onClick={() => {
                const { dayOfWeek, periodNumber } = picked.lesson;
                setPicked(null);
                void run(() => remove.mutateAsync({ classId, day: dayOfWeek, period: periodNumber }));
              }}
            >
              Remove lesson
            </button>
          ) : null}
          {picked ? (
            <button type="button" className={cn(barButton, 'text-highlight')} onClick={() => setPicked(null)}>
              Cancel
            </button>
          ) : null}
        </div>
        {error ? <AlertBanner variant="error" message={error} className="m-4 mb-0" /> : null}
        {rows.length === 0 ? (
          <p className="p-6 text-slate-600">No lessons yet.</p>
        ) : (
          <div className="overflow-x-auto px-4 pt-3.5 pb-4">
            <div className="flex min-w-[680px] flex-col gap-1.5">
              <div className="grid gap-1.5 font-semibold text-slate-600" style={columns}>
                <span />
                {days.map((day) => (
                  <span key={day}>{WEEKDAYS[day - 1]}</span>
                ))}
              </div>
              {rows.map((row) =>
                row.periodNumber === null ? (
                  <div key={`break-${row.startTime}`} className="flex h-6 items-center gap-3 text-[13px] text-slate-600">
                    <span className="w-[86px]">
                      {row.startTime}–{row.endTime}
                    </span>
                    <span>{row.label || 'Break'}</span>
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>
                ) : (
                  <div key={row.periodNumber} className="grid items-center gap-1.5" style={columns}>
                    <div>
                      <strong className="font-semibold">{row.label || `Period ${row.periodNumber}`}</strong>
                      {row.startTime ? (
                        <p className="text-[13px] text-slate-600">
                          {row.startTime}–{row.endTime}
                        </p>
                      ) : null}
                    </div>
                    {days.map((day) => (
                      <GridCell
                        key={day}
                        board={board}
                        day={day}
                        period={row.periodNumber!}
                        picked={picked}
                        target={
                          picked && row.startTime && row.endTime
                            ? target(picked, day, row.periodNumber!, { startTime: row.startTime, endTime: row.endTime })
                            : null
                        }
                        onDrop={() => void drop(day, row.periodNumber!)}
                        onPick={(lesson) => setPicked(lesson ? { lesson } : null)}
                      />
                    ))}
                  </div>
                ),
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

const LOOKS = {
  plain: 'cursor-pointer border-slate-300 bg-white text-slate-900 hover:border-slate-400',
  own: 'cursor-pointer border-brand-700 bg-brand-700 text-white',
  open: 'cursor-pointer border-2 border-dashed border-brand-700 bg-brand-50 text-brand-700 hover:bg-brand-100',
  off: 'cursor-not-allowed border-slate-100 bg-slate-100 text-slate-600',
  empty: 'border-slate-100 bg-slate-100 text-slate-600',
  clash: 'cursor-pointer border-amber-500 bg-amber-100 text-amber-800',
};

function GridCell({
  board,
  day,
  period,
  picked,
  target,
  onDrop,
  onPick,
}: {
  board: TimetableBoard;
  day: number;
  period: number;
  picked: Picked | null;
  target: { label: string; blocked: boolean } | null;
  onDrop: () => void;
  onPick: (lesson: BoardLesson | null) => void;
}) {
  const lesson = at(board, day, period);
  const placing = picked !== null && 'subject' in picked;
  const moving = picked !== null && 'lesson' in picked && lesson === picked.lesson;
  const clash = lesson ? busyReason(board, lesson.staffId, lesson.roomNumber, day, lesson) : null;

  let look: keyof typeof LOOKS = 'empty';
  let title = 'Empty';
  let detail = '';
  let onClick: (() => void) | undefined;

  if (lesson) {
    title = lesson.subjectName;
    detail = clash ? clash.replace(/^Teaching/, 'Also teaching') : [lesson.teacherName, lesson.roomNumber].filter(Boolean).join(', ');
    look = moving || (placing && lesson.subjectId === picked.subject.subjectId) ? 'own' : clash ? 'clash' : 'plain';
    if (board.schedule) onClick = () => onPick(moving ? null : lesson);
  }
  // A filled period is never replaced by accident: remove its lesson first.
  if (target && !moving && !(placing && lesson)) {
    if (target.blocked) {
      look = target.label === 'Week is full' ? look : 'off';
      onClick = undefined;
      if (target.label !== 'Week is full') {
        detail = target.label;
        if (!lesson) title = 'Not free';
      }
    } else {
      onClick = onDrop;
      if (lesson) {
        detail = 'Swap';
      } else {
        look = 'open';
        title = target.label;
        detail = placing ? picked.subject.subjectName : '';
      }
    }
  }

  return (
    <button
      type="button"
      disabled={!onClick}
      onClick={onClick}
      aria-label={`${WEEKDAYS[day - 1]} period ${period}, ${title}${detail ? `, ${detail}` : ''}`}
      title={detail || undefined}
      className={cn('h-[54px] w-full min-w-0 rounded-[9px] border px-2.5 text-left text-sm leading-snug', LOOKS[look])}
    >
      <strong className="block truncate font-semibold">{title}</strong>
      <span className="block truncate text-[13px]">{detail}</span>
    </button>
  );
}
