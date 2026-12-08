import { AlertTriangle, CheckCircle2, FileText } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { formatDateShort } from '@/shared/lib/formatters';
import { useStudentHomework, useSubmitHomework } from '../hooks/useStudent';

export function StudentHomeworkPage() {
  const { toast } = useToast();
  const homework = useStudentHomework();
  const submitHw = useSubmitHomework();

  const items = homework.data ?? [];
  const overdueCount = items.filter((h) => h.status === 'overdue').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Homework & Pending Works"
        subtitle="Daily subject-wise homework feed with due-date reminders and completion tracking."
        badge={
          overdueCount > 0 ? (
            <Badge tone="rose">
              <AlertTriangle className="h-3 w-3" /> {overdueCount} Overdue
            </Badge>
          ) : (
            <Badge tone="emerald">On Track</Badge>
          )
        }
      />

      {homework.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(homework.error)} />
      ) : null}

      <Card>
        <CardHeader
          title="Homework Feed"
          description="Submit completed assignments directly to your teachers."
        />
        <CardContent>
          {homework.isLoading ? (
            <SkeletonBlock className="h-24" />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No pending homework"
              description="You are all caught up on your classwork."
            />
          ) : (
            <div className="space-y-3">
              {items.map((hw) => (
                <div
                  key={hw.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
                    hw.status === 'overdue'
                      ? 'border-rose-200 bg-rose-50/50'
                      : hw.status === 'submitted'
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-slate-200/80 bg-white'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="indigo">{hw.subjectName}</Badge>
                      <Badge
                        tone={
                          hw.status === 'overdue'
                            ? 'rose'
                            : hw.status === 'submitted'
                              ? 'emerald'
                              : 'amber'
                        }
                      >
                        {hw.status}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900">{hw.title}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{hw.description}</p>
                    <p className="mt-1 text-[11px] font-medium text-slate-500">
                      Due: {formatDateShort(hw.dueDate)}
                    </p>
                  </div>
                  {hw.status !== 'submitted' ? (
                    <Button
                      size="sm"
                      isLoading={submitHw.isPending}
                      onClick={async () => {
                        try {
                          await submitHw.mutateAsync(hw.id);
                          toast({
                            title: 'Homework Marked Submitted',
                            description: hw.title,
                            variant: 'success',
                          });
                        } catch (err) {
                          toast({
                            title: 'Submission Failed',
                            description: getSafeErrorMessage(err),
                            variant: 'error',
                          });
                        }
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Done
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
