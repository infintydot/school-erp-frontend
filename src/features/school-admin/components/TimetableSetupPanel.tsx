import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Pencil, Plus, X } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Panel } from '@/shared/components/ui/Kit';
import { classLabel, plural } from '@/shared/lib/labels';
import { useClasses, useStaffList, useSubjects, useTeacherMappings } from '../hooks/useSchoolAdmin';
import {
  timetableError,
  useCreateRoom,
  useDeleteRoom,
  useSetClassSchedule,
  useSetWeeklyPeriods,
  useTimetableSetup,
  WEEKDAYS,
  type BellSchedule,
  type ClashSide,
  type TimetableClash,
  type TimetableSetup,
} from '../hooks/useTimetableSetup';
import { BellScheduleCard } from './BellScheduleCard';

const CLASH_TEXT = {
  class: 'has more than one lesson',
  teacher: 'teaches more than one class',
  room: 'is used by more than one class',
};

interface ClashGroup extends Pick<TimetableClash, 'kind' | 'name' | 'dayOfWeek'> {
  lessons: ClashSide[];
}

/** The server lists pairs. Three classes at once are three pairs but one mistake, so show them together. */
function groupClashes(clashes: TimetableClash[]): ClashGroup[] {
  const same = (a: ClashSide, b: ClashSide) => a.classId === b.classId && a.periodNumber === b.periodNumber;
  let groups: ClashGroup[] = [];
  for (const { kind, name, dayOfWeek, first, second } of clashes) {
    const pair = [first, second];
    const touches = (g: ClashGroup) =>
      g.kind === kind &&
      g.name === name &&
      g.dayOfWeek === dayOfWeek &&
      g.lessons.some((lesson) => pair.some((side) => same(side, lesson)));
    const lessons = [...groups.filter(touches).flatMap((g) => g.lessons), ...pair];
    groups = [
      ...groups.filter((g) => !touches(g)),
      {
        kind,
        name,
        dayOfWeek,
        lessons: lessons.filter((lesson, i) => lessons.findIndex((other) => same(other, lesson)) === i),
      },
    ];
  }
  return groups;
}

function ClashList({ clashes, hasSchedule }: { clashes: TimetableClash[]; hasSchedule: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams();
  if (clashes.length === 0) return null;
  const groups = groupClashes(clashes);
  const openClass = (classId: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', 'timetable');
    next.set('class', classId);
    setSearchParams(next);
  };
  return (
    <Panel
        title={`${plural(groups.length, 'double booking')} to fix`}
        sub={
          hasSchedule
            ? 'Keep one lesson in each row. Open the other classes and move or remove theirs.'
            : 'Keep one lesson in each row. Open the other classes and remove theirs. To move lessons instead, create a bell schedule below and choose it for each class.'
        }
      >
        <ul className="space-y-2 text-slate-700">
          {groups.map((group) => (
            <li
              key={`${group.kind}-${group.name}-${group.dayOfWeek}-${group.lessons[0]!.startTime}`}
              className="space-y-2 rounded-xl bg-amber-100 px-4 py-3 text-amber-800"
            >
              <p>
                <strong className="font-semibold">{group.name}</strong> {CLASH_TEXT[group.kind]} at the same
                time on {WEEKDAYS[group.dayOfWeek - 1]}:
              </p>
              <div className="flex flex-wrap gap-2">
                {group.lessons.map((lesson) => (
                  <Button
                    key={`${lesson.classId}-${lesson.periodNumber}`}
                    type="button"
                    variant="outline"
                    aria-label={`Open the timetable of ${lesson.className}, period ${lesson.periodNumber}`}
                    onClick={() => openClass(lesson.classId)}
                  >
                    {lesson.className}, period {lesson.periodNumber} ({lesson.startTime} to {lesson.endTime})
                  </Button>
                ))}
              </div>
            </li>
          ))}
        </ul>
    </Panel>
  );
}

function ClassSchedules({ schedules }: { schedules: BellSchedule[] }) {
  const { toast } = useToast();
  const classes = useClasses();
  const setSchedule = useSetClassSchedule();
  const [error, setError] = useState<string | null>(null);

  const change = async (classId: string, scheduleId: string) => {
    setError(null);
    try {
      await setSchedule.mutateAsync({ classId, scheduleId });
      toast({ title: 'Class schedule saved', variant: 'success' });
    } catch (err) {
      setError(timetableError(err));
    }
  };

  return (
    <Panel title="Which class follows which bells" sub="Lessons already in the timetable take the times of the schedule you choose.">
        <div className="max-h-96 space-y-2 overflow-y-auto">
        {error ? <AlertBanner variant="error" message={error} /> : null}
        {schedules.length === 0 ? (
          <p className="text-slate-600">Create a bell schedule first.</p>
        ) : (
          (classes.data ?? []).map((cls) => {
            const current = schedules.find((s) => s.classIds.includes(cls.id));
            const name = classLabel(cls);
            return (
              <div key={cls.id} className="flex items-center justify-between gap-3">
                <span className="font-semibold">{name}</span>
                <div className="w-48">
                  <SelectInput
                    aria-label={`Bell schedule for ${name}`}
                    value={current?.id ?? ''}
                    onChange={(e) => void change(cls.id, e.target.value)}
                  >
                    <option value="" disabled>
                      Not chosen
                    </option>
                    {schedules.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </SelectInput>
                </div>
              </div>
            );
          })
        )}
        </div>
    </Panel>
  );
}

function WeeklyPeriods() {
  const { toast } = useToast();
  const classes = useClasses();
  const subjects = useSubjects();
  const staff = useStaffList();
  const mappings = useTeacherMappings();
  const save = useSetWeeklyPeriods();
  const [chosenId, setChosenId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const classId = chosenId || classes.data?.[0]?.id || '';
  const rows = (mappings.data ?? []).filter((m) => m.classId === classId);

  const change = async (assignmentId: string, text: string, current: number | null) => {
    const weeklyPeriods = text === '' ? null : Number(text);
    if (weeklyPeriods === current) return;
    setError(null);
    try {
      await save.mutateAsync({ assignmentId, weeklyPeriods });
      toast({ title: 'Weekly periods saved', variant: 'success' });
    } catch (err) {
      setError(timetableError(err));
    }
  };

  return (
    <Panel title="Periods a week" sub="The timetable stops at this number for each subject. Leave empty for no limit.">
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <FieldWrapper label="Class">
          <SelectInput
            aria-label="Class for periods per week"
            value={classId}
            onChange={(e) => setChosenId(e.target.value)}
          >
            {(classes.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {classLabel(c)}
              </option>
            ))}
          </SelectInput>
        </FieldWrapper>
        {rows.length === 0 && !mappings.isLoading ? (
          <p className="text-slate-600">No subject teachers are assigned to this class yet.</p>
        ) : null}
        {rows.map((row) => {
          const subject = subjects.data?.find((s) => s.id === row.subjectId)?.name ?? 'Subject';
          return (
            <div key={row.id} className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{subject}</p>
                <p className="text-[13px] text-slate-600">{staff.data?.find((s) => s.id === row.staffId)?.fullName ?? 'Teacher'}</p>
              </div>
              <Input
                key={row.weeklyPeriods ?? 'none'}
                type="number"
                min={1}
                max={72}
                className="w-20"
                aria-label={`${subject} periods per week`}
                defaultValue={row.weeklyPeriods ?? ''}
                onBlur={(e) => void change(row.id, e.target.value, row.weeklyPeriods)}
              />
            </div>
          );
        })}
    </Panel>
  );
}

function Rooms({ rooms }: { rooms: TimetableSetup['rooms'] }) {
  const create = useCreateRoom();
  const remove = useDeleteRoom();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      return true;
    } catch (err) {
      setError(timetableError(err));
      return false;
    }
  };
  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim() && (await run(() => create.mutateAsync(name.trim())))) setName('');
  };

  return (
    <Panel title="Rooms" sub="A room can hold one class at a time. Add labs and halls that classes share.">
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <form className="flex gap-2" onSubmit={(e) => void add(e)}>
          <Input
            aria-label="Room name"
            maxLength={24}
            placeholder="Physics Lab"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button type="submit" isLoading={create.isPending}>
            Add
          </Button>
        </form>
        <div className="flex flex-wrap gap-2">
          {rooms.map((room) => (
            <span key={room.id} className="inline-flex min-h-10 items-center gap-1 rounded-[10px] bg-slate-100 pl-3 font-semibold text-slate-700">
              {room.name}
              <button
                type="button"
                aria-label={`Delete ${room.name}`}
                className="grid size-10 cursor-pointer place-items-center rounded-[10px] hover:bg-slate-200"
                disabled={remove.isPending}
                onClick={() => void run(() => remove.mutateAsync(room.id))}
              >
                <X className="size-4" />
              </button>
            </span>
          ))}
        </div>
    </Panel>
  );
}

function Schedules({ schedules }: { schedules: BellSchedule[] }) {
  const [editing, setEditing] = useState<string | null>(null); // a schedule id, or 'new'
  const close = () => setEditing(null);
  if (schedules.length === 0) return <BellScheduleCard />;
  return (
    <div className="space-y-4">
      {schedules.map((schedule) =>
        editing === schedule.id ? (
          <BellScheduleCard key={schedule.id} schedule={schedule} onDone={close} />
        ) : (
          <Panel
              key={schedule.id}
              title={schedule.name}
              sub={`${schedule.workingDays.map((d) => WEEKDAYS[d - 1]!.slice(0, 3)).join(', ')}. Used by ${plural(schedule.classIds.length, 'class', 'classes')}`}
              action={
                <Button type="button" variant="outline" onClick={() => setEditing(schedule.id)}>
                  <Pencil className="size-4" /> Edit
                </Button>
              }
            >
              <ol>
                {schedule.periods.map((p) => (
                  <li key={p.startTime} className={`flex justify-between rounded-[10px] px-3 py-2 ${p.periodNumber === null ? 'bg-slate-100 text-slate-600' : ''}`}>
                    <span className="font-semibold">
                      {p.label}
                    </span>
                    <span className="tabular-nums">
                      {p.startTime}–{p.endTime}
                    </span>
                  </li>
                ))}
              </ol>
          </Panel>
        ),
      )}
      {editing === 'new' ? (
        <BellScheduleCard onDone={close} />
      ) : (
        <Button type="button" variant="outline" onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Add a bell schedule
        </Button>
      )}
    </div>
  );
}

export function TimetableSetupPanel() {
  const setup = useTimetableSetup();
  if (setup.isLoading) return <SkeletonBlock className="h-64" />;
  if (!setup.data) return <AlertBanner variant="error" message={timetableError(setup.error)} />;
  const { schedules, rooms, clashes } = setup.data;
  return (
    <div className="space-y-6 text-sm">
      <ClashList clashes={clashes} hasSchedule={schedules.length > 0} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Schedules schedules={schedules} />
        <div className="space-y-6">
          <ClassSchedules schedules={schedules} />
          <WeeklyPeriods />
          <Rooms rooms={rooms} />
        </div>
      </div>
    </div>
  );
}
