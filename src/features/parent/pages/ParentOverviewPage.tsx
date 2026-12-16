import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, GraduationCap, TrendingUp, Wallet } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AnnouncementsFeedCard } from '@/shared/components/AnnouncementsFeedCard';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { ChildSwitcher } from '../components/ChildSwitcher';
import { useChildFees, useChildOverview } from '../hooks/useParent';
import { useSelectedChild } from '../hooks/useSelectedChild';

export function ParentOverviewPage() {
  const { childrenList, selectedChildId, setSelectedChildId, childrenQuery } = useSelectedChild();
  const overview = useChildOverview(selectedChildId);
  const fees = useChildFees(selectedChildId);

  const att = overview.data?.todayAttendance ?? 'unmarked';
  const pendingMinor =
    fees.data?.remainingYearDueMinor ?? overview.data?.feeStatus.pendingMinorUnits ?? 0;
  const nextDueDate = fees.data?.nextDueDate ?? overview.data?.feeStatus.nextDueDate ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Family Portal"
        title="Student Overview"
        subtitle={
          overview.data
            ? `${overview.data.fullName} • Class ${overview.data.className} • Class Teacher: ${overview.data.classTeacherName}`
            : 'Live attendance, assessment performance, and fee balance.'
        }
        actions={
          <ChildSwitcher
            childrenList={childrenList}
            selectedId={selectedChildId}
            onSelect={setSelectedChildId}
          />
        }
      />

      {childrenQuery.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(childrenQuery.error)} />
      ) : null}
      {overview.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(overview.error)} />
      ) : null}

      {att === 'absent' ? (
        <AlertBanner
          variant="warning"
          title="Absent Today Alert"
          message={`${overview.data?.fullName ?? 'Your child'} was marked absent during today's morning roll call. Check Class Teacher notes or contact the school office if unexpected.`}
        />
      ) : null}

      {!childrenQuery.isLoading && !childrenQuery.error && childrenList.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="h-5 w-5" />}
          title="No linked child profiles yet"
          description="Ask your School Admin to admit your child with your parent email so their live snapshot appears here."
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        {overview.isLoading || childrenQuery.isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <SkeletonBlock key={i} className="h-28" />)
        ) : (
          <>
            <StatCard
              label="Today's Attendance"
              value={att.toUpperCase()}
              subtext="Synced from morning roll call"
              icon={<CheckCircle2 className="h-5 w-5" />}
              tone={att === 'present' ? 'emerald' : att === 'absent' ? 'rose' : 'amber'}
            />
            <StatCard
              label="Recent Exam Average"
              value={
                overview.data && overview.data.recentMarksSummary.length > 0
                  ? `${Math.round(
                      overview.data.recentMarksSummary.reduce((acc, m) => acc + m.score, 0) /
                        overview.data.recentMarksSummary.length,
                    )}%`
                  : '—'
              }
              subtext={`${overview.data?.recentMarksSummary.length ?? 0} recent tests`}
              icon={<TrendingUp className="h-5 w-5" />}
              tone="teal"
            />
            <StatCard
              label="Pending Fee Balance"
              value={formatCurrencyMinor(pendingMinor)}
              subtext={
                nextDueDate
                  ? `Next due: ${formatDateShort(nextDueDate)}`
                  : 'All dues clear'
              }
              icon={<Wallet className="h-5 w-5" />}
              tone={pendingMinor > 0 ? 'rose' : 'emerald'}
            />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Recent Test Marks"
            action={
              <Link
                to="/parent/activity"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
              >
                Activity &amp; Stars <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <CardContent className="divide-y divide-slate-100 p-0">
            {(overview.data?.recentMarksSummary ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No recent marks available.</p>
            ) : (
              (overview.data?.recentMarksSummary ?? []).map((m, idx) => (
                <div key={idx} className="flex items-center justify-between px-5 py-3">
                  <span className="text-sm font-medium text-slate-900">{m.subject}</span>
                  <Badge tone={m.score >= 90 ? 'emerald' : m.score < 40 ? 'rose' : 'amber'}>
                    {m.score} / {m.maxMarks}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader title="Quick Parent Actions" action={<GraduationCap className="h-4 w-4 text-teal-700" />} />
          <CardContent className="grid gap-2.5">
            <Link
              to="/parent/fees"
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm font-semibold text-slate-800 transition hover:border-teal-300 hover:bg-teal-50/40"
            >
              <span>Pay Fees via UPI / Card &amp; Download Receipt</span>
              <ArrowRight className="h-4 w-4 text-teal-700" />
            </Link>
            <Link
              to="/parent/pta"
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm font-semibold text-slate-800 transition hover:border-teal-300 hover:bg-teal-50/40"
            >
              <span>Book 1-on-1 PTA Slot with Class Teacher</span>
              <ArrowRight className="h-4 w-4 text-teal-700" />
            </Link>
            <Link
              to="/parent/bus"
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm font-semibold text-slate-800 transition hover:border-teal-300 hover:bg-teal-50/40"
            >
              <span>Track School Bus Live GPS &amp; ETA</span>
              <ArrowRight className="h-4 w-4 text-teal-700" />
            </Link>
          </CardContent>
        </Card>
      </div>

      <AnnouncementsFeedCard limit={4} />
    </div>
  );
}
