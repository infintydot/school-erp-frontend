import { Activity, CheckCircle2 } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, StarRating } from '@/shared/components/ui/DataDisplay';
import { formatDateTime } from '@/shared/lib/formatters';
import { ChildSwitcher } from '../components/ChildSwitcher';
import { useChildBehaviorActivity, useChildOverview } from '../hooks/useParent';
import { useSelectedChild } from '../hooks/useSelectedChild';

export function ParentActivityPage() {
  const { childrenList, selectedChildId, setSelectedChildId } = useSelectedChild();
  const overview = useChildOverview(selectedChildId);
  const activity = useChildBehaviorActivity(selectedChildId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance & 5-Star Activity Report"
        subtitle="Real-time daily attendance status plus Class Teacher discipline, sports, and extracurricular ratings."
        actions={
          <ChildSwitcher
            childrenList={childrenList}
            selectedId={selectedChildId}
            onSelect={setSelectedChildId}
          />
        }
      />

      {activity.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(activity.error)} />
      ) : null}

      <Card>
        <CardHeader title="Today's Attendance Status" action={<CheckCircle2 className="h-4 w-4 text-emerald-600" />} />
        <CardContent className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900">
              {overview.data?.fullName ?? 'Student'}
            </p>
            <p className="text-xs text-slate-500">
              Class {overview.data?.className ?? '—'} • Class Teacher: {overview.data?.classTeacherName ?? '—'}
            </p>
          </div>
          <Badge
            tone={
              overview.data?.todayAttendance === 'present'
                ? 'emerald'
                : overview.data?.todayAttendance === 'absent'
                  ? 'rose'
                  : 'amber'
            }
          >
            {(overview.data?.todayAttendance ?? 'unmarked').toUpperCase()}
          </Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader title="5-Star Behavior, Sports & Extracurricular Updates" action={<Activity className="h-4 w-4 text-teal-700" />} />
        <CardContent className="divide-y divide-slate-100 p-0">
          {(activity.data ?? []).length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">
              No behavior or activity ratings recorded yet.
            </p>
          ) : (
            (activity.data ?? []).map((item) => (
              <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone="teal" className="capitalize">{item.category}</Badge>
                    <span className="text-xs text-slate-500">by {item.teacherName}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-800">{item.remarks}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(item.createdAt)}</p>
                </div>
                <StarRating value={item.rating} readOnly />
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
