import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Input } from '@/shared/components/ui/FormControls';
import { Panel } from '@/shared/components/ui/Kit';
import { plural } from '@/shared/lib/labels';
import {
  timetableError,
  useDeleteSchedule,
  useSaveSchedule,
  WEEKDAYS,
  type BellSchedule,
  type BellScheduleInput,
} from '../hooks/useTimetableSetup';

const NEW_SCHEDULE: BellScheduleInput = {
  name: '',
  workingDays: [1, 2, 3, 4, 5, 6],
  periods: [{ label: '', startTime: '09:00', endTime: '09:45', isBreak: false }],
};

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** The next row starts when the last one ends and is as long as the last period. */
function nextPeriod(periods: BellScheduleInput['periods'], isBreak: boolean): BellScheduleInput['periods'][number] {
  const last = periods.at(-1);
  const lesson = periods.filter((p) => !p.isBreak && p.startTime && p.endTime).at(-1);
  const start = last?.endTime ? toMinutes(last.endTime) : 9 * 60;
  const length = isBreak ? 15 : lesson ? Math.max(5, toMinutes(lesson.endTime) - toMinutes(lesson.startTime)) : 45;
  return { label: '', startTime: toTime(start), endTime: toTime(Math.min(start + length, 23 * 60 + 59)), isBreak };
}

/** Edits one bell schedule, or creates one when none is given. */
export function BellScheduleCard({ schedule, onDone }: { schedule?: BellSchedule; onDone?: () => void }) {
  const { toast } = useToast();
  const save = useSaveSchedule();
  const remove = useDeleteSchedule();
  const [draft, setDraft] = useState<BellScheduleInput>(() =>
    schedule
      ? {
          name: schedule.name,
          workingDays: schedule.workingDays,
          periods: schedule.periods.map(({ periodNumber, label, startTime, endTime }) => ({
            // An automatic name stays automatic, so it follows the period when the order changes.
            label: label === `Period ${periodNumber}` ? '' : label,
            startTime,
            endTime,
            isBreak: periodNumber === null,
          })),
        }
      : NEW_SCHEDULE,
  );
  const [error, setError] = useState<string | null>(null);

  const setPeriod = (index: number, change: Partial<BellScheduleInput['periods'][number]>) =>
    setDraft((d) => ({ ...d, periods: d.periods.map((p, i) => (i === index ? { ...p, ...change } : p)) }));
  const toggleDay = (day: number) =>
    setDraft((d) => ({
      ...d,
      workingDays: d.workingDays.includes(day) ? d.workingDays.filter((x) => x !== day) : [...d.workingDays, day],
    }));
  const run = async (action: () => Promise<unknown>, done: string) => {
    setError(null);
    try {
      await action();
      toast({ title: done, variant: 'success' });
      onDone?.();
    } catch (err) {
      setError(timetableError(err));
    }
  };

  return (
    <Panel
        title={schedule ? schedule.name : 'New bell schedule'}
        sub={
          schedule
            ? `Used by ${plural(schedule.classIds.length, 'class', 'classes')}. Their lessons move with these times.`
            : 'One set of bell times, for example Primary or Senior. Each class follows one schedule.'
        }
      >
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <FieldWrapper label="Name" required>
          <Input
            aria-label="Schedule name"
            maxLength={60}
            placeholder="Senior School"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </FieldWrapper>
        <fieldset className="space-y-1.5">
          <legend className="mb-1.5 text-[13px] font-semibold">School days</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-1">
            {WEEKDAYS.map((label, i) => (
              <label key={label} className="inline-flex min-h-10 items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5 accent-brand-700"
                  checked={draft.workingDays.includes(i + 1)}
                  onChange={() => toggleDay(i + 1)}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="space-y-2">
          {draft.periods.map((period, index) => {
            const number = draft.periods.slice(0, index + 1).filter((p) => !p.isBreak).length;
            const name = period.isBreak ? 'Break' : `Period ${number}`;
            return (
              <div
                key={index}
                className={`flex flex-wrap items-center gap-2 rounded-[10px] px-2 py-1.5 ${period.isBreak ? 'bg-slate-100' : ''}`}
              >
                <Input
                  aria-label={`Name of ${name}`}
                  className="min-w-28 flex-1"
                  maxLength={40}
                  placeholder={name}
                  value={period.label}
                  onChange={(e) => setPeriod(index, { label: e.target.value })}
                />
                <Input
                  type="time"
                  aria-label={`${name} starts`}
                  className="w-32"
                  value={period.startTime}
                  onChange={(e) => setPeriod(index, { startTime: e.target.value })}
                />
                <Input
                  type="time"
                  aria-label={`${name} ends`}
                  className="w-32"
                  value={period.endTime}
                  onChange={(e) => setPeriod(index, { endTime: e.target.value })}
                />
                <Button
                  type="button"
                  
                  variant="ghost"
                  aria-label={`Remove ${name}`}
                  onClick={() => setDraft({ ...draft, periods: draft.periods.filter((_, i) => i !== index) })}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          })}
          <div className="flex flex-wrap gap-2">
            {[false, true].map((isBreak) => (
              <Button
                key={String(isBreak)}
                type="button"
                
                variant="outline"
                onClick={() =>
                  setDraft({ ...draft, periods: [...draft.periods, nextPeriod(draft.periods, isBreak)] })
                }
              >
                <Plus className="h-3.5 w-3.5" /> {isBreak ? 'Add break' : 'Add period'}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            isLoading={save.isPending}
            onClick={() => void run(() => save.mutateAsync({ ...draft, id: schedule?.id }), 'Bell schedule saved')}
          >
            Save bell times
          </Button>
          {onDone ? (
            <Button type="button" variant="ghost" onClick={onDone}>
              Cancel
            </Button>
          ) : null}
          {schedule && schedule.classIds.length === 0 ? (
            <Button
              type="button"
              variant="ghost"
              isLoading={remove.isPending}
              onClick={() => void run(() => remove.mutateAsync(schedule.id), 'Bell schedule deleted')}
            >
              Delete
            </Button>
          ) : null}
        </div>
    </Panel>
  );
}
