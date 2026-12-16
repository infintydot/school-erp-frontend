import { useState } from 'react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { TabsList, TabsRoot, TabsTrigger } from '@/shared/components/ui/Primitives';
import { formatDateShort, formatDateTime } from '@/shared/lib/formatters';
import { ReviewModal } from '../components/ReviewModal';
import { STATUS_LABELS } from '../homeworkFormat';
import type { HomeworkRosterRow } from '../homeworkTypes';
import { useDeleteHomework, useHomeworkDetail } from '../useHomework';

const needsReview = (row: HomeworkRosterRow) => row.status === 'submitted' || row.status === 'late';

const FILTERS = {
  all: { label: 'All', match: () => true },
  review: { label: 'To review', match: needsReview },
  missing: { label: 'Not submitted', match: (row) => row.status === 'missing' },
  returned: { label: 'Returned', match: (row) => row.status === 'returned' },
  reviewed: { label: 'Reviewed', match: (row) => row.status === 'reviewed' },
} satisfies Record<string, { label: string; match: (row: HomeworkRosterRow) => boolean }>;
type FilterKey = keyof typeof FILTERS;

export function HomeworkDetailPage() {
  const { homeworkId = '' } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const detail = useHomeworkDetail(homeworkId);
  const remove = useDeleteHomework();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [openRow, setOpenRow] = useState<HomeworkRosterRow | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const backLink = (
    <Link
      to="/subject-teacher/homework"
      className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
    >
      <ArrowLeft className="h-3.5 w-3.5" /> All homework
    </Link>
  );

  if (!detail.data) {
    return (
      <div className="space-y-4">
        {backLink}
        {detail.error ? (
          <AlertBanner variant="error" message={getSafeErrorMessage(detail.error)} />
        ) : (
          <SkeletonBlock className="h-48" />
        )}
      </div>
    );
  }

  const { homework, students, canReview, isPastDue } = detail.data;
  const rows = students.filter(FILTERS[filter].match);
  const submittedCount = students.filter((row) => row.status !== 'missing').length;

  const handleDelete = async () => {
    setDeleteError(null);
    try {
      await remove.mutateAsync(homework.id);
      toast({ title: 'Homework deleted', description: homework.title, variant: 'success' });
      navigate('/subject-teacher/homework', { replace: true });
    } catch (err) {
      setDeleteError(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      {backLink}
      <PageHeader
        title={homework.title}
        subtitle={`Grade ${homework.gradeName}-${homework.section} • ${homework.subjectName} • Due ${formatDateShort(homework.dueDate)} • ${
          homework.maxMarks === null ? 'Feedback only' : `${homework.maxMarks} marks`
        }`}
        badge={isPastDue ? <Badge tone="slate">Due date passed</Badge> : null}
        actions={
          <Button variant="outline" onClick={() => setIsConfirmingDelete(true)}>
            <Trash2 className="h-4 w-4 text-rose-600" /> Delete
          </Button>
        }
      />
      {detail.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(detail.error)} />
      ) : null}
      <p className="max-w-3xl text-sm break-words whitespace-pre-wrap text-slate-700">
        {homework.description}
      </p>

      <TabsRoot value={filter} onValueChange={(value) => setFilter(value as FilterKey)}>
        <TabsList>
          {(Object.keys(FILTERS) as FilterKey[]).map((key) => (
            <TabsTrigger key={key} value={key}>
              {FILTERS[key].label} ({students.filter(FILTERS[key].match).length})
            </TabsTrigger>
          ))}
        </TabsList>
      </TabsRoot>

      <Card>
        {rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">
            {students.length === 0 ? 'This class has no students yet.' : 'No students in this list.'}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((row) => {
              const [label, tone] = STATUS_LABELS[row.status];
              return (
                <li
                  key={row.studentId}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-medium text-slate-900">
                      {row.fullName}
                      {row.rollNumber ? (
                        <span className="ml-2 text-xs font-normal text-slate-500">
                          Roll {row.rollNumber}
                        </span>
                      ) : null}
                    </p>
                    <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <Badge tone={tone}>{label}</Badge>
                      {row.isLate && row.status !== 'late' ? <Badge tone="amber">Late</Badge> : null}
                      {row.attemptNumber && row.attemptNumber > 1 ? (
                        <Badge tone="slate">Version {row.attemptNumber}</Badge>
                      ) : null}
                      {row.submittedAt ? formatDateTime(row.submittedAt) : null}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {row.marksObtained !== null ? (
                      <span className="text-sm font-semibold text-slate-900 tabular-nums">
                        {row.marksObtained} / {homework.maxMarks}
                      </span>
                    ) : null}
                    {row.submissionId ? (
                      <Button
                        size="sm"
                        variant={canReview && needsReview(row) ? 'primary' : 'outline'}
                        aria-label={`Open work from ${row.fullName}`}
                        onClick={() => setOpenRow(row)}
                      >
                        {canReview && needsReview(row) ? 'Review' : 'View'}
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {openRow?.submissionId ? (
        <ReviewModal
          key={openRow.submissionId}
          homework={homework}
          row={{ ...openRow, submissionId: openRow.submissionId }}
          canReview={canReview}
          onClose={() => setOpenRow(null)}
        />
      ) : null}
      <ConfirmDeleteModal
        open={isConfirmingDelete}
        onOpenChange={(open) => {
          setIsConfirmingDelete(open);
          setDeleteError(null);
        }}
        title="Delete Homework"
        itemName={homework.title}
        description={
          submittedCount > 0
            ? `This also deletes the work, files, marks and feedback of ${submittedCount} student${submittedCount === 1 ? '' : 's'}.`
            : undefined
        }
        error={deleteError}
        isLoading={remove.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
