import { useState } from 'react';
import { AlertTriangle, FileText } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { formatDateShort } from '@/shared/lib/formatters';
import { FeedbackNote } from '../components/AttemptView';
import { StudentSubmissionModal } from '../components/StudentSubmissionModal';
import { STATUS_LABELS } from '../homeworkFormat';
import type { StudentHomeworkItem } from '../homeworkTypes';
import { useStudentHomework } from '../useHomework';

const ACTION_LABELS: Record<StudentHomeworkItem['submissionStatus'], string> = {
  pending: 'Submit homework',
  submitted: 'View or change',
  late: 'View or change',
  returned: 'Correct and resubmit',
  reviewed: 'View my work',
};

export function StudentHomeworkPage() {
  const homework = useStudentHomework();
  const [openItem, setOpenItem] = useState<StudentHomeworkItem | null>(null);
  const items = homework.data?.items ?? [];
  const overdueCount = homework.data?.overdueCount ?? 0;
  const pendingCount = homework.data?.pendingCount ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Homework"
        subtitle="Send your work to your teacher, then check your marks and feedback here."
        badge={
          !homework.data ? null : overdueCount > 0 ? (
            <Badge tone="rose">
              <AlertTriangle className="h-3 w-3" /> {overdueCount} overdue
            </Badge>
          ) : pendingCount > 0 ? (
            <Badge tone="amber">{pendingCount} to do</Badge>
          ) : (
            <Badge tone="emerald">All done</Badge>
          )
        }
      />

      {homework.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(homework.error)} />
      ) : null}

      <Card>
        <CardHeader title="Homework Feed" />
        <CardContent>
          {homework.isLoading ? (
            <SkeletonBlock className="h-24" />
          ) : homework.data && items.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No homework yet"
              description="New homework from your teachers will appear here."
            />
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <HomeworkCard key={item.id} item={item} onOpen={() => setOpenItem(item)} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {openItem ? (
        <StudentSubmissionModal
          key={openItem.id}
          homework={openItem}
          onClose={() => setOpenItem(null)}
        />
      ) : null}
    </div>
  );
}

function HomeworkCard({ item, onOpen }: { item: StudentHomeworkItem; onOpen: () => void }) {
  const [label, tone] = item.isOverdue
    ? (['Overdue', 'rose'] as const)
    : STATUS_LABELS[item.submissionStatus];
  const needsAction = item.submissionStatus === 'pending' || item.submissionStatus === 'returned';

  return (
    <div
      className={`space-y-3 rounded-xl border p-4 ${
        item.isOverdue
          ? 'border-rose-200 bg-rose-50/50'
          : item.submissionStatus === 'returned'
            ? 'border-amber-200 bg-amber-50/30'
            : 'border-slate-200/80 bg-white'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="indigo">{item.subjectName}</Badge>
            <Badge tone={tone}>{label}</Badge>
            {item.isLate && item.submissionStatus !== 'late' ? (
              <Badge tone="amber">Late</Badge>
            ) : null}
            {item.marksObtained !== null ? (
              <Badge tone="emerald">
                {item.marksObtained} / {item.maxMarks} marks
              </Badge>
            ) : null}
          </div>
          <p className="mt-1.5 text-sm font-semibold break-words text-slate-900">{item.title}</p>
          <p className="mt-0.5 text-xs break-words whitespace-pre-wrap text-slate-600">
            {item.description}
          </p>
          <p className="mt-1 text-[11px] font-medium text-slate-500">
            Due {formatDateShort(item.dueDate)}
            {item.marksObtained === null && item.maxMarks !== null
              ? ` • ${item.maxMarks} marks`
              : ''}
          </p>
        </div>
        <Button size="sm" variant={needsAction ? 'primary' : 'outline'} onClick={onOpen}>
          {ACTION_LABELS[item.submissionStatus]}
        </Button>
      </div>
      {item.teacherFeedback ? (
        <FeedbackNote status={item.submissionStatus} text={item.teacherFeedback} />
      ) : null}
    </div>
  );
}
