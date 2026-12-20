import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Chip, type ChipTone } from '@/shared/components/ui/Kit';
import { dayLabel } from '@/shared/lib/labels';
import { StudentSubmissionModal } from '../components/StudentSubmissionModal';
import { localIsoDate } from '../homeworkFormat';
import type { StudentHomeworkItem } from '../homeworkTypes';
import { useStudentHomework } from '../useHomework';

function due(item: StudentHomeworkItem): { label: string; tone: ChipTone } {
  if (item.isOverdue) return { label: 'Late', tone: 'alert' };
  if (item.dueDate === localIsoDate()) return { label: 'Today', tone: 'alert' };
  if (item.dueDate === localIsoDate(1)) return { label: 'Tomorrow', tone: 'white' };
  // Within a week the weekday is enough.
  return { label: dayLabel(item.dueDate, item.dueDate < localIsoDate(7) ? { weekday: 'long' } : { day: 'numeric', month: 'long' }), tone: 'white' };
}

export function StudentHomeworkPage() {
  const homework = useStudentHomework();
  const [open, setOpen] = useState<StudentHomeworkItem | null>(null);
  const items = homework.data?.items ?? [];
  const byDue = (a: StudentHomeworkItem, b: StudentHomeworkItem) => a.dueDate.localeCompare(b.dueDate);
  const toDo = items.filter((i) => i.submissionStatus === 'pending').sort(byDue);
  const returned = items.filter((i) => i.submissionStatus === 'returned').sort(byDue);
  const waiting = items.filter((i) => i.submissionStatus === 'submitted' || i.submissionStatus === 'late');
  const checked = items.filter((i) => i.submissionStatus === 'reviewed');

  const row = (item: StudentHomeworkItem, chip: { label: string; tone: ChipTone }, detail: string) => (
    <button
      key={item.id}
      type="button"
      onClick={() => setOpen(item)}
      className="flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-[14px] bg-slate-100 px-4 py-2.5 text-left hover:bg-slate-200"
    >
      <span className="min-w-0 flex-1">
        <strong className="block font-semibold">{item.title}</strong>
        <span className="block truncate text-sm text-slate-600">{detail}</span>
      </span>
      <Chip tone={chip.tone}>{chip.label}</Chip>
    </button>
  );
  const groups = [
    { title: 'Hand in', rows: toDo.map((i) => row(i, due(i), `${i.subjectName}${i.maxMarks !== null ? `, out of ${i.maxMarks}` : ''}`)) },
    { title: 'Waiting for your teacher', rows: waiting.map((i) => row(i, i.isLate ? { label: 'Sent late', tone: 'amber' } : { label: 'Sent', tone: 'blue' }, i.subjectName)) },
    {
      title: 'Checked by your teachers',
      rows: checked.map((i) =>
        row(
          i,
          i.marksObtained !== null ? { label: `${i.marksObtained} of ${i.maxMarks}`, tone: 'blue' } : { label: 'Checked', tone: 'blue' },
          `${i.subjectName}${i.teacherFeedback ? `. “${i.teacherFeedback}”` : ''}`,
        ),
      ),
    },
  ].filter((g) => g.rows.length > 0);

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-[15px]">
      <PageHeader
        title="Homework"
        subtitle={homework.data ? (toDo.length + returned.length === 0 ? 'Nothing to do now' : `${toDo.length} to hand in${returned.length > 0 ? `, ${returned.length} to correct` : ''}`) : undefined}
      />
      {homework.error ? <AlertBanner variant="error" message={getSafeErrorMessage(homework.error)} /> : null}
      {homework.isLoading ? <SkeletonBlock className="h-72" /> : null}
      {homework.data && items.length === 0 ? <p className="rounded-[14px] bg-slate-100 px-4 py-5 text-slate-700">No homework yet. New homework from your teachers shows here.</p> : null}

      {returned.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Correct and send again</h2>
          {returned.map((item) => (
            <div key={item.id} className="space-y-3 rounded-[18px] bg-amber-100 p-4 text-amber-900">
              <div>
                <strong className="font-semibold">{item.title}</strong>
                <p className="text-sm">{item.subjectName}</p>
              </div>
              {item.teacherFeedback ? <p className="break-words whitespace-pre-wrap">“{item.teacherFeedback}”</p> : null}
              <Button size="lg" className="h-12 w-full text-[15px]" aria-label={`Correct ${item.title}`} onClick={() => setOpen(item)}>
                Correct it
              </Button>
            </div>
          ))}
        </section>
      ) : null}
      {groups.map((g) => (
        <section key={g.title} className="space-y-2">
          <h2 className="text-lg font-semibold">{g.title}</h2>
          {g.rows}
        </section>
      ))}

      {open ? <StudentSubmissionModal key={open.id} homework={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}
