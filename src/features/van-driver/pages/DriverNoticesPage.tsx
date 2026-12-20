import { getSafeErrorMessage } from '@/api/errors';
import { useAnnouncements } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/formatters';

/** Large text, because drivers read this in the bus while it is parked. */
export function DriverNoticesPage() {
  const notices = useAnnouncements();
  const list = [...(notices.data ?? [])].sort((a, b) => Number(b.category === 'urgent') - Number(a.category === 'urgent') || b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="mx-auto max-w-xl space-y-3.5 text-base">
      <PageHeader title="Notices" subtitle="From the school" />
      {notices.error ? <AlertBanner variant="error" message={getSafeErrorMessage(notices.error)} /> : null}
      {notices.isLoading ? <SkeletonBlock className="h-40 rounded-[18px]" /> : null}
      {notices.data && list.length === 0 ? <p className="rounded-[18px] bg-slate-100 p-5 text-slate-700">No notices yet.</p> : null}
      {list.map((n) => {
        const urgent = n.category === 'urgent';
        return (
          <article key={n.id} className={cn('space-y-2 rounded-[18px] p-[18px]', urgent ? 'bg-amber-100 text-amber-900' : 'border border-hairline bg-white')}>
            {urgent ? <p className="text-sm font-semibold">Urgent</p> : null}
            <h2 className="text-xl leading-snug font-bold">{n.title}</h2>
            <p className="break-words whitespace-pre-wrap">{n.body}</p>
            <p className={cn('text-sm', !urgent && 'text-slate-600')}>{formatDateTime(n.createdAt)}</p>
          </article>
        );
      })}
    </div>
  );
}
