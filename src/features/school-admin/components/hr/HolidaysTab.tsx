import { useState, type FormEvent } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { Chip, Panel, RemoveButton, RemoveDialog, Split, type ChipTone } from '@/shared/components/ui/Kit';
import { cn } from '@/shared/lib/cn';
import { dayLabel, monthLabel, todayIso } from '@/shared/lib/labels';
import { useCreateHoliday, useDeleteHoliday, useHolidays } from '../../hooks/useSchoolAdmin';
import type { SchoolHolidayItem } from '../../types/schoolAdminTypes';

const TYPES: Record<SchoolHolidayItem['holidayType'], { label: string; tone: ChipTone }> = {
  school: { label: 'School holiday', tone: 'grey' },
  public: { label: 'Public holiday', tone: 'blue' },
  optional: { label: 'Optional holiday', tone: 'violet' },
};

export function HolidaysTab() {
  const { toast } = useToast();
  const holidays = useHolidays();
  const create = useCreateHoliday();
  const remove = useDeleteHoliday();
  const [name, setName] = useState('');
  const [date, setDate] = useState(todayIso);
  const [type, setType] = useState<SchoolHolidayItem['holidayType']>('school');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<SchoolHolidayItem | null>(null);
  const [showPast, setShowPast] = useState(false);

  const today = todayIso();
  const sorted = [...(holidays.data ?? [])].sort((a, b) => a.holidayDate.localeCompare(b.holidayDate));
  const past = sorted.filter((h) => h.holidayDate < today);
  const shown = showPast ? sorted : sorted.filter((h) => h.holidayDate >= today);
  const months = [...new Set(shown.map((h) => h.holidayDate.slice(0, 7)))];

  const add = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (name.trim().length < 2) return setError('Enter a name for the holiday.');
    try {
      await create.mutateAsync({ name: name.trim(), holidayDate: date, holidayType: type, description: note.trim() || undefined });
      toast({ title: `${name.trim()} added`, variant: 'success' });
      setName('');
      setNote('');
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <Split>
      <Panel
        flush
        title={showPast ? 'All holidays' : 'Coming holidays'}
        action={
          past.length > 0 ? (
            <Button variant="outline" onClick={() => setShowPast(!showPast)}>
              {showPast ? 'Hide past ones' : `Show ${past.length} past`}
            </Button>
          ) : undefined
        }
      >
        {holidays.error ? (
          <div className="p-5">
            <AlertBanner variant="error" message={getSafeErrorMessage(holidays.error)} />
          </div>
        ) : null}
        {holidays.isLoading ? <SkeletonBlock className="m-5 h-48" /> : null}
        {holidays.data && shown.length === 0 ? <p className="border-t border-hairline px-6 py-8 text-slate-600">No holidays coming up. Add the next one.</p> : null}
        {months.map((month) => (
          <section key={month}>
            <h3 className="border-t border-hairline bg-slate-50 px-5 py-2.5 text-sm font-semibold sm:px-6">{monthLabel(month)}</h3>
            <ul>
              {shown
                .filter((h) => h.holidayDate.startsWith(month))
                .map((h) => (
                  <li
                    key={h.id}
                    className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-hairline px-5 py-2.5 sm:px-6', h.holidayDate < today && 'text-slate-500')}
                  >
                    <span className="w-8 font-display text-xl font-bold">{dayLabel(h.holidayDate, { day: 'numeric' })}</span>
                    <span className="w-24 text-slate-600">{dayLabel(h.holidayDate, { weekday: 'long' })}</span>
                    <span className="min-w-40 flex-1">
                      <strong className="font-semibold">{h.name}</strong>
                      {h.description ? <span className="block text-[13px] text-slate-600">{h.description}</span> : null}
                    </span>
                    <Chip tone={TYPES[h.holidayType].tone}>{TYPES[h.holidayType].label}</Chip>
                    <RemoveButton label={`Delete ${h.name}`} onClick={() => setDeleting(h)} />
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </Panel>
      <Panel title="Add a holiday">
        <form onSubmit={(event) => void add(event)} className="space-y-3.5">
          <FieldWrapper label="Name" htmlFor="hol-name" required>
            <Input id="hol-name" value={name} placeholder="Sports day" onChange={(e) => setName(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Date" htmlFor="hol-date" required>
            <Input id="hol-date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </FieldWrapper>
          <FieldWrapper label="Type" htmlFor="hol-type">
            <SelectInput id="hol-type" value={type} onChange={(e) => setType(e.target.value as SchoolHolidayItem['holidayType'])}>
              {Object.entries(TYPES).map(([value, t]) => (
                <option key={value} value={value}>
                  {t.label}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
          <FieldWrapper label="Note for staff and parents" htmlFor="hol-note">
            <Textarea id="hol-note" value={note} placeholder="Optional" onChange={(e) => setNote(e.target.value)} />
          </FieldWrapper>
          {error ? <AlertBanner variant="error" message={error} /> : null}
          <Button type="submit" size="lg" className="w-full" isLoading={create.isPending}>
            Add holiday
          </Button>
        </form>
      </Panel>
      {deleting ? (
        <RemoveDialog title="Delete holiday" name={deleting.name} onClose={() => setDeleting(null)} onRemove={() => remove.mutateAsync(deleting.id)} />
      ) : null}
    </Split>
  );
}
