import { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { Chip, EmptyLine, Panel, RemoveButton, type ChipTone } from '@/shared/components/ui/Kit';
import { useToast } from '@/app/providers/ToastContext';
import { cn } from '@/shared/lib/cn';
import { formatDateShort } from '@/shared/lib/formatters';
import { classLabel, plural } from '@/shared/lib/labels';
import { ReviewPanels } from '../components/ReviewPanels';
import type { HomeworkRosterRow } from '../homeworkTypes';
import { useDeleteHomework, useHomeworkDetail } from '../useHomework';

const needsReview = (row: HomeworkRosterRow) => row.status === 'submitted' || row.status === 'late';

const FILTERS = {
  review: { label: 'To review', match: needsReview },
  missing: { label: 'Not handed in', match: (row) => row.status === 'missing' },
  returned: { label: 'Sent back', match: (row) => row.status === 'returned' },
  reviewed: { label: 'Reviewed', match: (row) => row.status === 'reviewed' },
  all: { label: 'Everyone', match: () => true },
} satisfies Record<string, { label: string; match: (row: HomeworkRosterRow) => boolean }>;
type FilterKey = keyof typeof FILTERS;

function badge(row: HomeworkRosterRow, maxMarks: number | null): { label: string; tone: ChipTone } {
  if (row.status === 'missing') return { label: 'Not yet', tone: 'grey' };
  if (row.status === 'returned') return { label: 'Sent back', tone: 'amber' };
  if (row.status === 'reviewed') return { label: row.marksObtained !== null ? `${row.marksObtained} of ${maxMarks}` : 'Reviewed', tone: 'grey' };
  if ((row.attemptNumber ?? 1) > 1) return { label: 'Corrected', tone: 'violet' };
  return row.isLate || row.status === 'late' ? { label: 'Late', tone: 'amber' } : { label: 'New', tone: 'blue' };
}

export function HomeworkDetailPage() {
  const { homeworkId = '' } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const detail = useHomeworkDetail(homeworkId);
  const remove = useDeleteHomework();
  const [chosenFilter, setFilter] = useState<FilterKey | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const back = (
    <Link to="/subject-teacher/homework" className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
      <ChevronLeft className="size-4" /> All homework
    </Link>
  );
  if (!detail.data) {
    return (
      <div className="space-y-4">
        {back}
        {detail.error ? <AlertBanner variant="error" message={getSafeErrorMessage(detail.error)} /> : <SkeletonBlock className="h-96" />}
      </div>
    );
  }

  const { homework, students, canReview, isPastDue } = detail.data;
  const waiting = students.filter(needsReview);
  const filter = chosenFilter ?? (waiting.length > 0 ? 'review' : 'all');
  const rows = students.filter(FILTERS[filter].match);
  const picked = students.find((s) => s.studentId === pickedId) ?? rows.find((s) => s.submissionId) ?? rows[0];
  const handedIn = students.filter((row) => row.status !== 'missing').length;

  const openNext = () => {
    const next = waiting.find((row) => row.studentId !== picked?.studentId);
    setPickedId(next?.studentId ?? null);
    if (!next && filter === 'review') setFilter('all');
  };
  const deleteAll = async () => {
    setDeleteError(null);
    try {
      await remove.mutateAsync(homework.id);
      toast({ title: 'Homework deleted', variant: 'success' });
      navigate('/subject-teacher/homework', { replace: true });
    } catch (err) {
      setDeleteError(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      {back}
      <PageHeader
        title={homework.title}
        subtitle={`${classLabel(homework)} ${homework.subjectName}, ${isPastDue ? 'was due' : 'due'} ${formatDateShort(homework.dueDate)}, ${homework.maxMarks === null ? 'feedback only' : `out of ${homework.maxMarks}`}`}
        actions={<RemoveButton onClick={() => setConfirming(true)}>Delete homework</RemoveButton>}
      />
      <p className="max-w-3xl text-sm break-words whitespace-pre-wrap text-slate-700">{homework.description}</p>

      <div className="grid items-start gap-6 text-sm lg:grid-cols-[minmax(230px,1fr)_minmax(0,3fr)]">
        <Panel flush title={waiting.length > 0 ? `${waiting.length} to review` : `${handedIn} of ${students.length} handed in`}>
          <div className="px-5 pb-3.5">
            <SelectInput
              aria-label="Show"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value as FilterKey);
                setPickedId(null);
              }}
            >
              {(Object.keys(FILTERS) as FilterKey[]).map((key) => (
                <option key={key} value={key}>
                  {FILTERS[key].label}, {students.filter(FILTERS[key].match).length}
                </option>
              ))}
            </SelectInput>
          </div>
          {rows.length === 0 ? <EmptyLine>{students.length === 0 ? 'This class has no students yet.' : 'No one in this list.'}</EmptyLine> : null}
          <ul className="max-h-[560px] overflow-y-auto">
            {rows.map((row) => {
              const on = row.studentId === picked?.studentId;
              const mark = badge(row, homework.maxMarks);
              return (
                <li key={row.studentId} className="border-t border-hairline">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setPickedId(row.studentId);
                      document.getElementById('work')?.scrollIntoView({ block: 'nearest' });
                    }}
                    className={cn('flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-2 px-5 text-left', on ? 'bg-brand-50/60 text-brand-700' : 'hover:bg-slate-50')}
                  >
                    <span className="font-semibold">{row.fullName}</span>
                    <Chip tone={mark.tone}>{mark.label}</Chip>
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>
        {picked?.submissionId ? (
          <ReviewPanels
            key={picked.submissionId}
            homework={homework}
            row={{ ...picked, submissionId: picked.submissionId }}
            canReview={canReview}
            hasNext={waiting.some((row) => row.studentId !== picked.studentId)}
            onDone={openNext}
          />
        ) : picked ? (
          <Panel id="work" title={picked.fullName}>
            <p className="text-slate-600">Nothing handed in yet.</p>
          </Panel>
        ) : null}
      </div>

      <ConfirmDeleteModal
        open={confirming}
        onOpenChange={(open) => {
          setConfirming(open);
          setDeleteError(null);
        }}
        title="Delete homework"
        itemName={homework.title}
        description={handedIn > 0 ? `This also deletes the work, files, marks and feedback of ${plural(handedIn, 'student')}.` : undefined}
        error={deleteError}
        isLoading={remove.isPending}
        onConfirm={deleteAll}
      />
    </div>
  );
}
