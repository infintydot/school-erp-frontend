import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { SubjectPerformancePanel } from '@/shared/components/charts/SubjectPerformancePanel';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { EmptyLine, Panel, Split } from '@/shared/components/ui/Kit';
import { Stars } from '@/shared/components/ui/Stars';
import { cn } from '@/shared/lib/cn';
import { formatDateShort } from '@/shared/lib/formatters';
import { addMonths, monthLabel, plainLabel, plural, todayIso } from '@/shared/lib/labels';
import { ChildSwitcher } from '../components/ChildSwitcher';
import { SubjectGoalMarkers } from '../components/SubjectGoalMarkers';
import { useChildAttendance, useChildBehaviorActivity, useChildGoals, useChildProgress } from '../hooks/useParent';
import { useSelectedChild } from '../hooks/useSelectedChild';
import type { ChildAttendanceDay } from '../types/parentTypes';

export function ParentActivityPage() {
  const { childrenList, selectedChildId, setSelectedChildId } = useSelectedChild();
  const attendance = useChildAttendance(selectedChildId);
  const ratings = useChildBehaviorActivity(selectedChildId);
  const progress = useChildProgress(selectedChildId);
  const goals = useChildGoals(selectedChildId);

  return (
    <div className="mx-auto max-w-5xl space-y-4 text-[15px]">
      <PageHeader title="Activity" />
      <ChildSwitcher childrenList={childrenList} selectedId={selectedChildId} onSelect={setSelectedChildId} />
      <Split even>
        <div className="min-w-0 space-y-5">
          {attendance.error ? <AlertBanner variant="error" message={getSafeErrorMessage(attendance.error)} /> : null}
          {attendance.isLoading ? <SkeletonBlock className="h-72" /> : null}
          {attendance.data ? <AttendanceMonth key={selectedChildId} days={attendance.data} /> : null}
          <Panel flush title="What teachers say">
            {ratings.isLoading ? <SkeletonBlock className="m-5 h-20" /> : null}
            {ratings.data?.length === 0 ? <EmptyLine>No ratings yet.</EmptyLine> : null}
            {(ratings.data ?? []).map((r) => (
              <div key={r.id} className="border-t border-hairline px-5 py-3.5 sm:px-6">
                <div className="flex items-center justify-between gap-3">
                  <strong className="font-semibold">{plainLabel(r.category)}</strong>
                  <Stars value={r.rating} />
                </div>
                {r.remarks ? <p className="text-slate-700">“{r.remarks}”</p> : null}
                <p className="text-[13px] text-slate-600">
                  {r.teacherName}, {formatDateShort(r.createdAt)}
                </p>
              </div>
            ))}
          </Panel>
        </div>
        <div className="min-w-0 space-y-5">
          <Panel title="Marks">
            {progress.error ? <AlertBanner variant="error" message={getSafeErrorMessage(progress.error)} /> : null}
            {progress.isLoading ? <SkeletonBlock className="h-56" /> : null}
            {progress.data ? (
              <SubjectPerformancePanel exams={progress.data} goalOf={(id) => goals.data?.subjects.find((s) => s.subjectId === id)?.targetPercentage ?? null} />
            ) : null}
          </Panel>
          <Panel title="Goals" sub="Your child sets these. The gold line is the goal.">
            {goals.isLoading ? <SkeletonBlock className="h-24" /> : <SubjectGoalMarkers subjects={goals.data?.subjects ?? []} />}
          </Panel>
        </div>
      </Split>
    </div>
  );
}

const LOOKS: Record<string, { label: string; className: string }> = {
  present: { label: 'At school', className: 'bg-brand-600 text-white' },
  late: { label: 'Late', className: 'bg-amber-300 text-amber-900' },
  absent: { label: 'Absent', className: 'bg-rose-600 text-white' },
  excused: { label: 'Excused', className: 'bg-slate-600 text-white' },
};

/** One month as a calendar. Days without a register stay white. */
function AttendanceMonth({ days }: { days: ChildAttendanceDay[] }) {
  const today = todayIso();
  const [month, setMonth] = useState(today.slice(0, 7));
  const byDay = new Map(days.map((d) => [d.date, d.status]));
  const [year = 2000, number = 1] = month.split('-').map(Number);
  const length = new Date(year, number, 0).getDate();
  const lead = (new Date(year, number - 1, 1).getDay() + 6) % 7;
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  const marked = days.filter((d) => d.date.startsWith(month));
  const atSchool = marked.filter((d) => d.status === 'present' || d.status === 'late').length;
  const used = [...new Set(marked.map((d) => d.status))];
  const arrow = 'grid size-11 cursor-pointer place-items-center rounded-[10px] text-slate-700 hover:bg-slate-100 disabled:opacity-40';

  return (
    <Panel
      title={monthLabel(month)}
      sub={marked.length === 0 ? 'No registers in this month' : atSchool === marked.length ? `At school all ${plural(marked.length, 'day')}` : `At school ${atSchool} of ${plural(marked.length, 'day')}`}
      action={
        <>
          <button type="button" aria-label="Month before" className={arrow} onClick={() => setMonth(addMonths(month, -1))}>
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" aria-label="Next month" className={arrow} disabled={month >= today.slice(0, 7)} onClick={() => setMonth(addMonths(month, 1))}>
            <ChevronRight className="size-5" />
          </button>
        </>
      }
    >
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <span key={d} className="text-[13px] text-slate-600">
            {d}
          </span>
        ))}
        {cells.map((day, i) => {
          if (!day) return <span key={`blank-${i}`} />;
          const look = LOOKS[byDay.get(day) ?? ''];
          return (
            <span
              key={day}
              aria-label={`${Number(day.slice(8))}${look ? `, ${look.label}` : ''}`}
              className={cn('grid h-9 place-items-center rounded-[9px] font-semibold', look ? look.className : 'text-slate-600', day === today && !look && 'border border-slate-400')}
            >
              {Number(day.slice(8))}
            </span>
          );
        })}
      </div>
      {used.length > 0 ? (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-600">
          {used.map((status) => (
            <span key={status} className="inline-flex items-center gap-1.5">
              <span className={cn('size-3 rounded-[3px]', LOOKS[status]?.className)} /> {LOOKS[status]?.label ?? status}
            </span>
          ))}
        </div>
      ) : null}
    </Panel>
  );
}
