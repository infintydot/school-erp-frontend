import { Bell } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAnnouncements } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { formatDateTime } from '@/shared/lib/formatters';

export function AnnouncementsFeedCard({
  title = 'School Announcements',
  limit = 5,
}: {
  title?: string;
  limit?: number;
}) {
  const announcements = useAnnouncements();

  return (
    <Card>
      <CardHeader title={title} action={<Bell className="h-4 w-4 text-teal-700" />} />
      <CardContent className="divide-y divide-slate-100 p-0">
        {announcements.error ? (
          <div className="p-4">
            <AlertBanner variant="error" message={getSafeErrorMessage(announcements.error)} />
          </div>
        ) : announcements.isLoading ? (
          <div className="space-y-2 p-4">
            <SkeletonBlock className="h-12" />
            <SkeletonBlock className="h-12" />
          </div>
        ) : (announcements.data ?? []).length === 0 ? (
          <p className="p-5 text-center text-xs text-slate-500">No announcements published yet.</p>
        ) : (
          (announcements.data ?? []).slice(0, limit).map((a) => (
            <div key={a.id} className="px-5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                <div className="flex items-center gap-1">
                  <Badge tone={a.category === 'urgent' ? 'rose' : 'indigo'}>{a.category}</Badge>
                  <Badge tone="teal">{a.targetAudience}</Badge>
                </div>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{a.body}</p>
              <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(a.createdAt)}</p>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
