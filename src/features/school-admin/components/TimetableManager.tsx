import { useMemo, useState } from 'react';
import { Calendar, CalendarClock, List, Plus, Save, Trash2 } from 'lucide-react';
import { ScheduleCalendar } from '@/shared/components/ui/ScheduleCalendar';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import {
  useClasses,
  useClassTimetable,
  useDeleteTimetableSlot,
  useReplaceClassTimetable,
  useStaffList,
  useSubjects,
} from '../hooks/useSchoolAdmin';

const DAYS = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
] as const;

interface DraftSlot {
  id?: string;
  dayOfWeek: number;
  periodNumber: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  staffId: string;
  roomNumber?: string | null;
}

export function TimetableManager({
  defaultClassId,
  lockToClassId,
}: {
  defaultClassId?: string | null;
  lockToClassId?: string | null;
}) {
  const { toast } = useToast();
  const classes = useClasses();
  const subjects = useSubjects();
  const staff = useStaffList();

  const [selectedClassId, setSelectedClassId] = useState<string>(lockToClassId ?? defaultClassId ?? '');
  const effectiveClassId = lockToClassId || selectedClassId || defaultClassId || classes.data?.[0]?.id || '';

  const timetable = useClassTimetable(effectiveClassId || null);
  const saveMutation = useReplaceClassTimetable();
  const deleteSlotMutation = useDeleteTimetableSlot();

  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [periodNumber, setPeriodNumber] = useState(1);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('09:45');
  const [subjectId, setSubjectId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('calendar');
  const [selectedCalDate, setSelectedCalDate] = useState<string | null>(
    new Date().toISOString().slice(0, 10),
  );

  const draftSlots: DraftSlot[] = useMemo(
    () =>
      (timetable.data ?? []).map((s) => ({
        id: s.id,
        dayOfWeek: s.dayOfWeek,
        periodNumber: s.periodNumber,
        startTime: s.startTime,
        endTime: s.endTime,
        subjectId: s.subjectId,
        staffId: s.staffId,
        roomNumber: s.roomNumber ?? '',
      })),
    [timetable.data],
  );

  const subjectById = useMemo(
    () => new Map((subjects.data ?? []).map((s) => [s.id, s.name])),
    [subjects.data],
  );
  const staffById = useMemo(
    () => new Map((staff.data ?? []).map((s) => [s.id, s.fullName])),
    [staff.data],
  );
  const teacherOptions = useMemo(
    () =>
      (staff.data ?? []).filter((s) =>
        ['CLASS_TEACHER', 'SUBJECT_TEACHER', 'ACADEMIC_COORDINATOR', 'SCHOOL_ADMIN'].includes(
          s.primaryRole,
        ),
      ),
    [staff.data],
  );

  const handleAddSlot = async () => {
    setErr(null);
    setSavedBanner(null);
    if (!effectiveClassId) {
      setErr('Select a class first.');
      return;
    }
    if (!subjectId || !staffId) {
      setErr('Select both a subject and a teacher.');
      return;
    }
    if (endTime <= startTime) {
      setErr('End time must be after start time.');
      return;
    }

    const nextSlot: DraftSlot = {
      dayOfWeek,
      periodNumber,
      startTime,
      endTime,
      subjectId,
      staffId,
      roomNumber: roomNumber.trim() || null,
    };

    const merged = [
      ...draftSlots.filter(
        (s) => !(s.dayOfWeek === dayOfWeek && s.periodNumber === periodNumber),
      ),
      nextSlot,
    ].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.periodNumber - b.periodNumber);

    try {
      await saveMutation.mutateAsync({
        classId: effectiveClassId,
        slots: merged.map((s) => ({
          subjectId: s.subjectId,
          staffId: s.staffId,
          dayOfWeek: s.dayOfWeek,
          periodNumber: s.periodNumber,
          startTime: s.startTime,
          endTime: s.endTime,
          roomNumber: s.roomNumber || null,
        })),
      });
      setPeriodNumber((p) => (p < 8 ? p + 1 : 1));
      setSavedBanner('Saved successfully');
      toast({
        title: 'Saved successfully',
        description: 'Class timetable slot saved.',
        variant: 'success',
      });
    } catch (e) {
      setErr(getSafeErrorMessage(e));
    }
  };

  const handleDeleteSlot = async (slot: DraftSlot) => {
    setErr(null);
    setSavedBanner(null);
    if (!effectiveClassId) return;
    try {
      if (slot.id) {
        await deleteSlotMutation.mutateAsync({ classId: effectiveClassId, slotId: slot.id });
      } else {
        const remaining = draftSlots.filter(
          (s) => !(s.dayOfWeek === slot.dayOfWeek && s.periodNumber === slot.periodNumber),
        );
        await saveMutation.mutateAsync({
          classId: effectiveClassId,
          slots: remaining.map((s) => ({
            subjectId: s.subjectId,
            staffId: s.staffId,
            dayOfWeek: s.dayOfWeek,
            periodNumber: s.periodNumber,
            startTime: s.startTime,
            endTime: s.endTime,
            roomNumber: s.roomNumber || null,
          })),
        });
      }
      toast({ title: 'Timetable Slot Deleted', variant: 'success' });
    } catch (e) {
      setErr(getSafeErrorMessage(e));
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-5">
        <CardHeader
          title="Create / Update Timetable Slot"
          description="Add or replace a period in the weekly class timetable."
          action={<CalendarClock className="h-4 w-4 text-teal-700" />}
        />
        <CardContent className="space-y-3">
          {err ? <AlertBanner variant="error" message={err} /> : null}
          {savedBanner ? <AlertBanner variant="success" message={savedBanner} /> : null}

          <FieldWrapper label="Class & Section" required>
            <SelectInput
              value={effectiveClassId}
              disabled={Boolean(lockToClassId)}
              onChange={(e) => setSelectedClassId(e.target.value)}
            >
              <option value="">Select class</option>
              {(classes.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  Grade {c.gradeName}-{c.section}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>

          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Day of Week" required>
              <SelectInput
                value={String(dayOfWeek)}
                onChange={(e) => setDayOfWeek(Number(e.target.value))}
              >
                {DAYS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </SelectInput>
            </FieldWrapper>
            <FieldWrapper label="Period #" required>
              <Input
                type="number"
                min={1}
                max={12}
                value={periodNumber}
                onChange={(e) => setPeriodNumber(Number(e.target.value))}
              />
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Start Time" required>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </FieldWrapper>
            <FieldWrapper label="End Time" required>
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Subject" required>
            <SelectInput value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">Select subject</option>
              {(subjects.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>

          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Teacher" required>
              <SelectInput value={staffId} onChange={(e) => setStaffId(e.target.value)}>
                <option value="">Select teacher</option>
                {(teacherOptions.length > 0 ? teacherOptions : staff.data ?? []).map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.fullName}
                  </option>
                ))}
              </SelectInput>
            </FieldWrapper>
            <FieldWrapper label="Room (Optional)">
              <Input
                placeholder="Room 101"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
              />
            </FieldWrapper>
          </div>

          <Button
            type="button"
            className="w-full"
            isLoading={saveMutation.isPending}
            onClick={() => void handleAddSlot()}
          >
            <Plus className="h-4 w-4" /> Save Timetable Slot
          </Button>
        </CardContent>
      </Card>

      <Card className="lg:col-span-7">
        <CardHeader
          title="Weekly Class Timetable"
          description="Monday through Saturday schedule. Delete any slot added by mistake."
          action={
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                    viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <List className="h-3.5 w-3.5" /> Weekly
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('calendar')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                    viewMode === 'calendar' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" /> Calendar
                </button>
              </div>
              <Badge tone="teal">
                <Save className="h-3 w-3" /> {draftSlots.length} Period(s)
              </Badge>
            </div>
          }
        />
        <CardContent className="space-y-4">
          {viewMode === 'calendar' ? (
            <div className="space-y-4">
              <ScheduleCalendar
                selectedDate={selectedCalDate}
                onSelectDate={(iso) => {
                  setSelectedCalDate(iso);
                  const dow = new Date(`${iso}T00:00:00`).getDay();
                  if (dow >= 1 && dow <= 6) setDayOfWeek(dow);
                }}
                getEventsForDate={(_isoDate, dow) =>
                  dow === 0
                    ? []
                    : draftSlots
                        .filter((s) => s.dayOfWeek === dow)
                        .sort((a, b) => a.periodNumber - b.periodNumber)
                        .map((s) => ({
                          id: s.id ?? `${dow}-${s.periodNumber}`,
                          title: `P${s.periodNumber}: ${subjectById.get(s.subjectId) ?? 'Subject'}`,
                          subtitle: `${s.startTime}–${s.endTime}`,
                          tone: 'teal' as const,
                        }))
                }
              />
              {selectedCalDate ? (
                (() => {
                  const dow = new Date(`${selectedCalDate}T00:00:00`).getDay();
                  const dayLabel = DAYS.find((d) => d.value === dow)?.label ?? 'Sunday';
                  const slotsForSelected =
                    dow === 0
                      ? []
                      : draftSlots
                          .filter((s) => s.dayOfWeek === dow)
                          .sort((a, b) => a.periodNumber - b.periodNumber);
                  return (
                    <div className="overflow-hidden rounded-xl border border-slate-200/80">
                      <div className="flex items-center justify-between bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700">
                        <span>
                          {selectedCalDate} ({dayLabel})
                        </span>
                        <span>{slotsForSelected.length} Period(s)</span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {dow === 0 ? (
                          <p className="px-4 py-4 text-center text-xs text-slate-500">
                            Sunday — Weekly Holiday.
                          </p>
                        ) : slotsForSelected.length === 0 ? (
                          <p className="px-4 py-4 text-center text-xs text-slate-500">
                            No periods scheduled for {dayLabel}. Add a period on the left.
                          </p>
                        ) : (
                          slotsForSelected.map((slot) => (
                            <div
                              key={`${slot.dayOfWeek}-${slot.periodNumber}`}
                              className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                            >
                              <div className="flex items-center gap-3">
                                <Badge tone="teal">P{slot.periodNumber}</Badge>
                                <div>
                                  <p className="font-semibold text-slate-900">
                                    {subjectById.get(slot.subjectId) ?? 'Subject'}
                                  </p>
                                  <p className="text-slate-500">
                                    {staffById.get(slot.staffId) ?? 'Teacher'}
                                    {slot.roomNumber ? ` • ${slot.roomNumber}` : ''}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-slate-600">
                                  {slot.startTime}–{slot.endTime}
                                </span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-rose-600 hover:bg-rose-50"
                                  onClick={() => void handleDeleteSlot(slot)}
                                  aria-label="Delete slot"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })()
              ) : null}
            </div>
          ) : timetable.isLoading ? (
            <SkeletonBlock className="h-40" />
          ) : draftSlots.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
              No timetable periods configured for this class yet. Add your first period on the left.
            </p>
          ) : (
            <div className="space-y-3">
              {DAYS.map((day) => {
                const slotsForDay = draftSlots
                  .filter((s) => s.dayOfWeek === day.value)
                  .sort((a, b) => a.periodNumber - b.periodNumber);
                if (slotsForDay.length === 0) return null;
                return (
                  <div
                    key={day.value}
                    className="overflow-hidden rounded-xl border border-slate-200/80"
                  >
                    <div className="bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 uppercase">
                      {day.label}
                    </div>
                    <div className="divide-y divide-slate-100">
                      {slotsForDay.map((slot) => (
                        <div
                          key={`${slot.dayOfWeek}-${slot.periodNumber}`}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <Badge tone="teal">P{slot.periodNumber}</Badge>
                            <div>
                              <p className="font-semibold text-slate-900">
                                {subjectById.get(slot.subjectId) ?? 'Subject'}
                              </p>
                              <p className="text-slate-500">
                                {staffById.get(slot.staffId) ?? 'Teacher'}
                                {slot.roomNumber ? ` • ${slot.roomNumber}` : ''}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-slate-600">
                              {slot.startTime}–{slot.endTime}
                            </span>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-rose-600 hover:bg-rose-50"
                              onClick={() => void handleDeleteSlot(slot)}
                              aria-label="Delete slot"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
