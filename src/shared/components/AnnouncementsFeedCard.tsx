import { getSafeErrorMessage } from '@/api/errors';
import { useAnnouncements } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Chip, EmptyLine, Panel } from '@/shared/components/ui/Kit';
import { formatDateTime } from '@/shared/lib/formatters';

export function AnnouncementsFeedCard({ title = 'From the school', limit = 5 }: { title?: string; limit?: number }) {
  const announcements = useAnnouncements();
  const items = (announcements.data ?? []).slice(0, limit);
  return (
    <Panel flush title={title}>
      {announcements.error ? (
        <div className="p-5">
          <AlertBanner variant="error" message={getSafeErrorMessage(announcements.error)} />
        </div>
      ) : announcements.isLoading ? (
        <SkeletonBlock className="m-5 h-24" />
      ) : items.length === 0 ? (
        <EmptyLine>No announcements yet.</EmptyLine>
      ) : (
        items.map((a) => (
          <article key={a.id} className={`border-t border-hairline px-5 py-3.5 sm:px-6 ${a.category === 'urgent' ? 'bg-amber-100 text-amber-800' : ''}`}>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-sans text-[15px] font-semibold">{a.title}</h3>
              {a.category === 'urgent' ? <Chip tone="amber">Urgent</Chip> : null}
            </div>
            <p className="mt-0.5 break-words whitespace-pre-wrap">{a.body}</p>
            <p className={`mt-1 text-[13px] ${a.category === 'urgent' ? '' : 'text-slate-600'}`}>{formatDateTime(a.createdAt)}</p>
          </article>
        ))
      )}
    </Panel>
  );
}
