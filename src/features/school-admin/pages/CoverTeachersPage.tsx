import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Input } from '@/shared/components/ui/FormControls';
import { Chip, Panel, RemoveButton, Split } from '@/shared/components/ui/Kit';
import { cn } from '@/shared/lib/cn';
import { formatDay } from '@/shared/lib/formatters';
import { addDays, plural } from '@/shared/lib/labels';
import {
  useAssignCover,
  useCoverBoard,
  useRemoveCover,
  type CoverBoard,
  type CoverCandidate,
  type CoverLesson,
} from '../hooks/useCovers';
import { timetableError } from '../hooks/useTimetableSetup';

const REASONS: Record<CoverBoard['teachers'][number]['reason'], string> = {
  leave: 'On leave',
  absent: 'Absent',
  half_day: 'Away for half the day. Cover only the periods they miss.',
};

const keyOf = (lesson: CoverLesson) => `${lesson.classId}-${lesson.periodNumber}`;
const needsTeacher = (lesson: CoverLesson) => !lesson.cover || lesson.cover.problem !== null;

function whyThem(candidate: CoverCandidate, lesson: CoverLesson): string {
  const facts = [
    candidate.teachesSubject ? `Teaches ${lesson.subjectName}` : null,
    candidate.teachesClass ? `knows ${lesson.className}` : null,
    candidate.coversThisMonth > 0 ? `${plural(candidate.coversThisMonth, 'cover')} this month` : null,
  ].filter((fact): fact is string => fact !== null);
  const text = facts.join(', ') || 'Free in this period';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function CoverTeachersPage() {
  const [date, setDate] = useState<string>();
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const board = useCoverBoard(date);
  const data = board.data;
  const others = data?.needsCover.filter((d) => d.date !== data.date) ?? [];
  const lessons = data?.teachers.flatMap((teacher) => teacher.lessons) ?? [];
  const open = lessons.filter(needsTeacher);
  const picked = lessons.find((lesson) => keyOf(lesson) === pickedKey) ?? open[0];
  const readOnly = data ? data.date < data.today : true;

  const go = (next: string | undefined) => {
    setDate(next);
    setPickedKey(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cover teachers"
        actions={
          data ? (
            <>
              <Button size="lg" variant="outline" className="px-3" aria-label="Day before" onClick={() => go(addDays(data.date, -1))}>
                <ChevronLeft className="size-5" />
              </Button>
              <Input
                type="date"
                aria-label="Day"
                className="h-11 w-44"
                value={data.date}
                onChange={(event) => go(event.target.value || undefined)}
              />
              <Button size="lg" variant="outline" className="px-3" aria-label="Next day" onClick={() => go(addDays(data.date, 1))}>
                <ChevronRight className="size-5" />
              </Button>
            </>
          ) : undefined
        }
      />
      {board.error ? <AlertBanner variant="error" message={timetableError(board.error)} /> : null}
      {board.isLoading ? <SkeletonBlock className="h-96" /> : null}
      {others.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span>Other days that need cover:</span>
          {others.map((d) => (
            <Button key={d.date} variant="outline" onClick={() => go(d.date)}>
              {formatDay(d.date)} ({d.count})
            </Button>
          ))}
        </div>
      ) : null}

      {data && data.teachers.length === 0 ? (
        <Panel title={`No lessons need cover on ${formatDay(data.date)}`}>
          <p className="text-slate-600">Teachers show here when their leave is approved, or HR marks them absent on a day they teach.</p>
        </Panel>
      ) : data ? (
        <div className={board.isPlaceholderData ? 'pointer-events-none opacity-60' : undefined}>
          <Split>
            <Panel flush>
              <p className={cn('px-5 py-4 font-semibold sm:px-6', open.length > 0 ? 'bg-amber-100 text-amber-800' : 'bg-brand-50 text-brand-900')}>
                {open.length > 0
                  ? `${plural(open.length, 'lesson')} still ${open.length === 1 ? 'needs' : 'need'} a teacher, ${lessons.length - open.length} covered`
                  : 'Every lesson has a teacher'}
              </p>
              {data.teachers.map((teacher) => (
                <section key={teacher.staffId}>
                  <div className="flex flex-wrap items-baseline gap-x-2.5 px-5 pt-4 pb-2.5 sm:px-6">
                    <h2 className="text-base font-semibold">{teacher.name}</h2>
                    <span className="text-slate-600">{REASONS[teacher.reason]}</span>
                  </div>
                  <ul>
                    {teacher.lessons.map((lesson) => {
                      const on = picked !== undefined && keyOf(lesson) === keyOf(picked);
                      const label = `${lesson.className}, period ${lesson.periodNumber}`;
                      return (
                        <li
                          key={keyOf(lesson)}
                          className={cn('flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hairline px-5 py-2.5 sm:px-6', on && !readOnly && 'bg-brand-50/60')}
                        >
                          <div className="w-24">
                            <p className="font-semibold">Period {lesson.periodNumber}</p>
                            <p className="text-[13px] text-slate-600">
                              {lesson.startTime}–{lesson.endTime}
                            </p>
                          </div>
                          <div className="min-w-36 flex-1">
                            <p className="font-semibold">
                              {lesson.className}, {lesson.subjectName}
                            </p>
                            <p className="text-[13px] text-slate-600">
                              {[lesson.roomNumber ? `Room ${lesson.roomNumber}` : null, lesson.takesAttendance ? 'takes attendance' : null]
                                .filter(Boolean)
                                .join(', ')}
                            </p>
                          </div>
                          <Chip tone={!lesson.cover ? 'amber' : lesson.cover.problem ? 'red' : 'grey'}>{lesson.cover?.name ?? 'Not covered'}</Chip>
                          {readOnly ? null : (
                            <Button
                              className="w-24"
                              variant={lesson.cover ? 'outline' : 'primary'}
                              aria-pressed={on}
                              aria-label={`${lesson.cover ? 'Change' : 'Choose'} cover for ${label}`}
                              onClick={() => {
                                setPickedKey(keyOf(lesson));
                                document.getElementById('cover-choice')?.scrollIntoView({ block: 'nearest' });
                              }}
                            >
                              {lesson.cover ? 'Change' : 'Choose'}
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </Panel>
            {readOnly ? (
              <p className="rounded-xl bg-slate-100 px-4 py-3 text-slate-700">This day is over, so its cover cannot be changed.</p>
            ) : picked ? (
              <CoverChoice key={`${data.date}-${keyOf(picked)}`} date={data.date} lesson={picked} onDone={() => setPickedKey(null)} />
            ) : (
              <p className="rounded-xl bg-slate-100 px-4 py-3 text-slate-700">Select Change beside a lesson to give it to someone else.</p>
            )}
          </Split>
        </div>
      ) : null}
    </div>
  );
}

function CoverChoice({ date, lesson, onDone }: { date: string; lesson: CoverLesson; onDone: () => void }) {
  const { toast } = useToast();
  const assign = useAssignCover();
  const remove = useRemoveCover();
  const [pickedId, setPickedId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const target = { date, classId: lesson.classId, periodNumber: lesson.periodNumber };
  // The list changes as other lessons get covered, so a picked teacher may no longer be free.
  const choice = lesson.candidates.find((c) => c.staffId === pickedId) ?? lesson.candidates[0];
  const run = async (action: () => Promise<unknown>, message: string) => {
    setError(null);
    try {
      await action();
      toast({ title: message, variant: 'success' });
      onDone();
    } catch (err) {
      setError(timetableError(err));
    }
  };

  return (
    <section id="cover-choice" aria-labelledby="cover-title" className="overflow-hidden rounded-2xl border border-hairline bg-white shadow-panel">
      <div className="bg-highlight px-5 py-4 text-white sm:px-6">
        <h2 id="cover-title" className="text-lg font-semibold">
          Who can take {lesson.className}?
        </h2>
        <p className="text-highlight-soft">
          {lesson.subjectName}, period {lesson.periodNumber}, {lesson.startTime}
        </p>
      </div>
      <div className="space-y-2.5 px-5 py-4 pb-6 sm:px-6">
        {lesson.cover?.problem ? <AlertBanner variant="error" message={`${lesson.cover.problem}. Choose someone else.`} /> : null}
        {error ? <AlertBanner variant="error" message={error} /> : null}
        {choice ? (
          <>
            <p className="text-slate-600">These teachers are free then. The best match is first.</p>
            <div className="max-h-96 space-y-2.5 overflow-y-auto p-0.5">
              {lesson.candidates.map((candidate) => {
                const on = candidate.staffId === choice.staffId;
                return (
                  <button
                    key={candidate.staffId}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPickedId(candidate.staffId)}
                    className={cn(
                      'flex min-h-[60px] w-full cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2 text-left',
                      on ? 'border-brand-700 bg-brand-50 ring-1 ring-brand-700' : 'border-slate-300 bg-white hover:bg-slate-50',
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{candidate.name}</span>
                      <span className="block text-[13px] text-slate-600">{whyThem(candidate, lesson)}</span>
                    </span>
                    <span className="text-[13px] text-slate-600">
                      {candidate.lessonsThatDay === 0 ? 'No lessons' : plural(candidate.lessonsThatDay, 'lesson')}
                    </span>
                  </button>
                );
              })}
            </div>
            <Button
              size="lg"
              className="w-full"
              isLoading={assign.isPending}
              onClick={() => void run(() => assign.mutateAsync({ ...target, staffId: choice.staffId }), `${choice.name} covers ${lesson.className}`)}
            >
              Assign {choice.name}
            </Button>
          </>
        ) : (
          <p className="rounded-xl bg-amber-100 px-4 py-3 text-amber-800">No teacher is free in this period.</p>
        )}
        {lesson.cover ? (
          <div className="text-center">
            <RemoveButton disabled={remove.isPending} onClick={() => void run(() => remove.mutateAsync(target), 'Cover removed')}>
              Remove {lesson.cover.name}
            </RemoveButton>
          </div>
        ) : null}
      </div>
    </section>
  );
}
