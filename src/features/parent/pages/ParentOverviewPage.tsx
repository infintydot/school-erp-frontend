import { Link } from 'react-router-dom';
import { Bus, CalendarCheck2, ChevronRight, GraduationCap, Megaphone, MessageSquare, Star, TrendingUp, type LucideIcon } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useTenant } from '@/app/providers/TenantContext';
import { useAnnouncements } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Card } from '@/shared/components/ui/Card';
import { EmptyState, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { cn } from '@/shared/lib/cn';
import { formatCurrencyMinor } from '@/shared/lib/formatters';
import { scoreBandOf } from '@/shared/lib/scoreBands';
import { ChildSwitcher } from '../components/ChildSwitcher';
import {
  useChildBehaviorActivity,
  useChildFees,
  useChildOverview,
  useChildProgress,
  useChildTeacherNotes,
  useLiveBus,
} from '../hooks/useParent';
import { useSelectedChild } from '../hooks/useSelectedChild';
import type { ChildOverviewDTO } from '../types/parentTypes';

const FEED_LENGTH = 5;

interface FeedItem {
  key: string;
  when: string;
  icon: LucideIcon;
  title: string;
  detail: string;
  to: string;
  /** Shown instead of the arrow. */
  value?: string;
}

const dayMonth = (value: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long' }).format(new Date(value));
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

function attendanceLine(status: ChildOverviewDTO['todayAttendance'], name: string) {
  if (status === 'present') return { title: `${name} is at school`, detail: 'Marked present this morning' };
  if (status === 'late') return { title: `${name} is at school`, detail: 'Came late this morning' };
  if (status === 'absent') return { title: `${name} is absent today`, detail: 'Contact the school office if you did not expect this' };
  return { title: `${name}’s day`, detail: 'Attendance is not taken yet today' };
}

export function ParentOverviewPage() {
  const { hasFeature } = useTenant();
  const { childrenList, selectedChildId, setSelectedChildId, childrenQuery } = useSelectedChild();
  const overview = useChildOverview(selectedChildId);
  const fees = useChildFees(selectedChildId);
  const progress = useChildProgress(selectedChildId);
  const behavior = useChildBehaviorActivity(selectedChildId);
  const notes = useChildTeacherNotes(selectedChildId);
  const announcements = useAnnouncements();
  const bus = useLiveBus(hasFeature('bus_tracking') ? selectedChildId : null);

  const link = (path: string) => (selectedChildId ? `${path}?child=${selectedChildId}` : path);

  if (childrenQuery.error) return <AlertBanner variant="error" message={getSafeErrorMessage(childrenQuery.error)} />;
  if (childrenQuery.isLoading) return <SkeletonBlock className="mx-auto h-96 max-w-5xl" />;
  if (childrenList.length === 0) {
    return (
      <EmptyState
        icon={<GraduationCap className="h-5 w-5" />}
        title="No child is linked to you yet"
        description="Ask the school to add your email to your child’s record. Then their day shows here."
      />
    );
  }

  const feed: FeedItem[] = [
    ...(progress.data ?? []).map((exam) => ({
      key: `exam-${exam.examId}`,
      when: exam.examDate,
      icon: TrendingUp,
      title: `${exam.subjectName}, ${exam.title}`,
      detail: exam.isAbsent ? 'Absent for this exam' : `${scoreBandOf(exam.percentage).label}, ${Math.round(exam.percentage)}%`,
      to: link('/parent/activity'),
      value: exam.isAbsent ? undefined : `${exam.marksObtained}/${exam.maxMarks}`,
    })),
    ...(behavior.data ?? []).map((item) => ({
      key: `rating-${item.id}`,
      when: item.createdAt,
      icon: Star,
      title: `${item.rating} of 5 stars for ${item.category.replace(/_/g, ' ')}`,
      detail: item.remarks || `By ${item.teacherName}`,
      to: link('/parent/activity'),
    })),
    ...(notes.data ?? []).map((note) => ({
      key: `note-${note.id}`,
      when: note.sentAt,
      icon: MessageSquare,
      title: note.title,
      detail: `Note from ${note.senderName}`,
      to: link('/parent/pta'),
    })),
    ...(announcements.data ?? []).map((item) => ({
      key: `announcement-${item.id}`,
      when: item.createdAt,
      icon: Megaphone,
      title: item.title,
      detail: item.body,
      to: link('/parent/pta'),
    })),
  ]
    .sort((a, b) => Date.parse(b.when) - Date.parse(a.when))
    .slice(0, FEED_LENGTH);

  const child = overview.data;
  const day = child ? attendanceLine(child.todayAttendance, firstName(child.fullName)) : null;
  const dueMinor = fees.data ? fees.data.nextDueMinor || fees.data.remainingYearDueMinor : 0;
  const dueDate = fees.data?.nextDueDate ?? null;
  const isLate = dueDate !== null && new Date(`${dueDate.slice(0, 10)}T23:59:59`) < new Date();

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] items-start gap-3.5 text-[15px] lg:grid-cols-2 lg:gap-6">
      <div className="lg:col-span-2 empty:hidden">
        <ChildSwitcher childrenList={childrenList} selectedId={selectedChildId} onSelect={setSelectedChildId} />
      </div>

      <div className="space-y-3.5 lg:space-y-6">
        {overview.error ? <AlertBanner variant="error" message={getSafeErrorMessage(overview.error)} /> : null}
        {overview.isLoading ? <SkeletonBlock className="h-44 rounded-[18px]" /> : null}
        {child && day ? (
          <section className={cn('rounded-[18px] p-5 text-white', child.todayAttendance === 'absent' ? 'bg-rose-600' : 'bg-highlight')}>
            <h1 className="text-[26px] leading-tight font-bold tracking-[-0.02em]">{day.title}</h1>
            <p className={cn('mt-1', child.todayAttendance === 'absent' ? 'text-rose-50' : 'text-highlight-soft')}>
              {day.detail}, class {child.className}
            </p>
            {bus.data ? (
              <div className="mt-4 flex items-center gap-3 border-t border-white/30 pt-3.5">
                <Bus className="size-6 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">Bus {bus.data.busNumber}</p>
                  <p className="truncate text-sm text-highlight-soft">{bus.data.routeName}</p>
                </div>
                <Link to={link('/parent/bus')} aria-label={`Track bus ${bus.data.busNumber}`} className="flex h-11 items-center rounded-[10px] bg-white px-3.5 font-semibold text-highlight">
                  Track
                </Link>
              </div>
            ) : null}
          </section>
        ) : null}

        {fees.isLoading ? <SkeletonBlock className="h-20 rounded-[18px]" /> : null}
        {dueMinor > 0 ? (
          <section className="flex items-center gap-3 rounded-[18px] bg-amber-100 px-[18px] py-4">
            <div className="min-w-0 flex-1">
              <h2 className="font-sans text-sm font-medium text-amber-800">
                {dueDate ? `Fee, ${isLate ? 'was due' : 'due'} ${dayMonth(dueDate)}` : 'Fee to pay'}
              </h2>
              <p className="font-display text-2xl leading-snug font-bold">{formatCurrencyMinor(dueMinor)}</p>
            </div>
            <Link to={link('/parent/fees')} className="flex h-12 items-center rounded-xl bg-brand-700 px-5 font-semibold text-white hover:bg-brand-800">
              Pay now
            </Link>
          </section>
        ) : null}
      </div>

      <div className="space-y-3.5 lg:space-y-6">
        <Card className="rounded-[18px] px-[18px] pt-4 pb-1">
          <h2 className="mb-1 text-base font-semibold">Latest updates</h2>
          {feed.length === 0 ? (
            <p className="py-4 text-slate-600">{progress.isLoading || notes.isLoading ? 'Loading…' : 'Marks, notes and announcements will show here.'}</p>
          ) : null}
          {feed.map((item) => (
            <Link key={item.key} to={item.to} className="flex min-h-[62px] items-center gap-3 border-b border-hairline py-2 last:border-0">
              <item.icon className={cn('size-[22px] shrink-0', item.icon === Star ? 'text-amber-600' : 'text-brand-600')} />
              <span className="min-w-0 flex-1">
                <strong className="block truncate font-semibold">{item.title}</strong>
                <span className="block truncate text-sm text-slate-600">{item.detail}</span>
              </span>
              {item.value ? (
                <strong className="font-display text-[17px] font-bold">{item.value}</strong>
              ) : (
                <ChevronRight className="size-5 shrink-0 text-slate-600" />
              )}
            </Link>
          ))}
        </Card>
        <Link to={link('/parent/pta')} className="flex min-h-[60px] items-center gap-3 rounded-[18px] border border-hairline bg-white px-[18px] font-semibold">
          <CalendarCheck2 className="size-[22px] shrink-0 text-brand-600" />
          <span className="flex-1">
            Book a meeting with {child?.classTeacherName && child.classTeacherName !== '—' ? child.classTeacherName : 'the class teacher'}
          </span>
          <ChevronRight className="size-5 shrink-0 text-slate-600" />
        </Link>
      </div>
    </div>
  );
}
