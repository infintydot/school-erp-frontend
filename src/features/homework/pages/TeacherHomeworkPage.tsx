import { useState } from 'react';
import { ChevronRight, FileText, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { formatDateShort } from '@/shared/lib/formatters';
import { GiveHomeworkModal } from '../components/GiveHomeworkModal';
import { useHomeworkTargets, useTeacherHomework } from '../useHomework';

export function TeacherHomeworkPage() {
  const targets = useHomeworkTargets();
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [isCreating, setIsCreating] = useState(false);

  const selected = filter === '' ? undefined : targets.data?.[Number(filter)];
  const homework = useTeacherHomework({
    classId: selected?.classId,
    subjectId: selected?.subjectId,
    page,
  });
  const items = homework.data?.items ?? [];
  const lastPage = homework.data
    ? Math.max(1, Math.ceil(homework.data.total / homework.data.pageSize))
    : 1;
  const hasNoTargets = targets.data?.length === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Homework"
        subtitle="Give homework, see who has submitted, and send marks and feedback."
        actions={
          <Button
            disabled={!targets.data || hasNoTargets}
            onClick={() => setIsCreating(true)}
          >
            <Plus className="h-4 w-4" /> Give Homework
          </Button>
        }
      />

      {targets.error ?? homework.error ? (
        <AlertBanner
          variant="error"
          message={getSafeErrorMessage(targets.error ?? homework.error)}
        />
      ) : null}
      {hasNoTargets ? (
        <AlertBanner
          variant="info"
          message="No subject is assigned yet. The School Admin can assign teachers to classes and subjects in Academics & Timetables."
        />
      ) : null}

      <Card>
        <CardHeader
          title="All Homework"
          action={
            targets.data && targets.data.length > 1 ? (
              <SelectInput
                aria-label="Filter by class and subject"
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All classes and subjects</option>
                {targets.data.map((target, index) => (
                  <option key={`${target.classId}-${target.subjectId}`} value={String(index)}>
                    Grade {target.gradeName}-{target.section} • {target.subjectName}
                  </option>
                ))}
              </SelectInput>
            ) : null
          }
        />
        {homework.isLoading ? (
          <CardContent>
            <SkeletonBlock className="h-24" />
          </CardContent>
        ) : homework.data && items.length === 0 ? (
          <CardContent>
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No homework here"
              description="Homework you give will appear here with its submissions."
            />
          </CardContent>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  to={`/subject-teacher/homework/${item.id}`}
                  className="flex items-center gap-3 px-5 py-4 hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">
                      Grade {item.gradeName}-{item.section} • {item.subjectName} • Due{' '}
                      {formatDateShort(item.dueDate)}
                    </p>
                    <p className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <Badge tone="slate">
                        {item.submittedCount} of {item.classSize} submitted
                      </Badge>
                      {item.toReviewCount > 0 ? (
                        <Badge tone="amber">{item.toReviewCount} to review</Badge>
                      ) : null}
                      {item.returnedCount > 0 ? (
                        <Badge tone="slate">{item.returnedCount} returned</Badge>
                      ) : null}
                      {item.reviewedCount > 0 ? (
                        <Badge tone="emerald">{item.reviewedCount} reviewed</Badge>
                      ) : null}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {lastPage > 1 ? (
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Previous
            </Button>
            Page {page} of {lastPage}
            <Button
              size="sm"
              variant="outline"
              disabled={page >= lastPage}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        ) : null}
      </Card>

      {isCreating && targets.data ? (
        <GiveHomeworkModal targets={targets.data} onClose={() => setIsCreating(false)} />
      ) : null}
    </div>
  );
}
