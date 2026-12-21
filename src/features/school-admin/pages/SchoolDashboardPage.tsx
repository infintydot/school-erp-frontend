import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Circle, Megaphone, Search } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useOnboardingRequests } from '@/features/onboarding/hooks/useOnboarding';
import { AiAlertNotice } from '@/shared/components/AiFlags';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Modal } from '@/shared/components/ui/Modal';
import { cn } from '@/shared/lib/cn';
import { formatCurrencyMinor } from '@/shared/lib/formatters';
import { hasSubAdminDept, hasUserPermission, isFeeBlockedUser } from '@/shared/types/auth';
import { FeesBar } from '../components/fees/FeesBar';
import { RegistersCard, RemindTeacherLink } from '../components/RegistersCard';
import { useCoverBoard } from '../hooks/useCovers';
import { registerName, useRegisters } from '../hooks/useRegisters';
import {
  useAcademicYears,
  useAnnouncements,
  useClasses,
  useFeeDefaulters,
  useFeesOverview,
  useFeeStructures,
  useHrLeaves,
  useSchoolDashboard,
  useSubjects,
} from '../hooks/useSchoolAdmin';
import { useTimetableSetup, type BellSchedule } from '../hooks/useTimetableSetup';
import type { AnnouncementItem } from '../types/schoolAdminTypes';

const AUDIENCE: Record<AnnouncementItem['targetAudience'], string> = {
  all: 'Everyone',
  teachers: 'Teachers',
  staff: 'Staff',
  students: 'Students',
  parents: 'Parents',
  drivers: 'Drivers',
};

const LINK_BUTTON =
  'inline-flex h-10 shrink-0 items-center rounded-[10px] border border-slate-300 bg-white px-4 text-sm font-semibold text-brand-700 hover:bg-slate-50';

const pad = (value: number) => String(value).padStart(2, '0');
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const isoDay = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** "3-C, 7-A and 2 more" */
function shortList(names: string[], max = 4): string {
  if (names.length > max) return `${names.slice(0, max - 1).join(', ')} and ${names.length - max + 1} more`;
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : (names[0] ?? '');
}

/** Where the school day is now, from the bell schedule. */
function describeNow(schedules: BellSchedule[] | undefined, now: Date): string | null {
  const schedule = schedules?.find((s) => s.workingDays.includes(now.getDay() || 7));
  if (!schedule || schedule.periods.length === 0) return null;
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const current = schedule.periods.find((p) => p.startTime <= time && time < p.endTime);
  const lessons = schedule.periods.filter((p) => p.periodNumber !== null).length;
  if (current) {
    return current.periodNumber === null
      ? `${current.label || 'Break'}, until ${current.endTime}`
      : `Period ${current.periodNumber} of ${lessons}, until ${current.endTime}`;
  }
  const first = schedule.periods[0]!;
  const last = schedule.periods[schedule.periods.length - 1]!;
  if (time < first.startTime) return `Lessons start at ${first.startTime}`;
  return time >= last.endTime ? 'Lessons are over for today' : 'Between periods';
}

function WaitingItem({
  title,
  detail,
  tag,
  action,
  first,
}: {
  title: string;
  detail: string;
  tag?: string;
  action: ReactNode;
  /** The most urgent item gets the full-width layout. */
  first?: boolean;
}) {
  return (
    <li
      className={cn(
        'flex gap-3 border-b border-hairline py-3.5 text-sm last:border-0 last:pb-0',
        first ? 'flex-col items-start' : 'items-center',
      )}
    >
      <div className="w-full min-w-0 flex-1">
        <div className="flex justify-between gap-3">
          <strong className="font-semibold">{title}</strong>
          {tag ? (
            <span className="self-start rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-amber-800">
              {tag}
            </span>
          ) : null}
        </div>
        <p className={cn('text-slate-600', first && 'mt-1')}>{detail}</p>
      </div>
      {action}
    </li>
  );
}

export function SchoolDashboardPage() {
  const { user, activeRole } = useAuth();
  const navigate = useNavigate();
  const isSubAdmin = activeRole === 'SUB_ADMIN';
  const canViewFees = !isFeeBlockedUser(user, activeRole);
  const canSeeRegisters = ['school:master:manage', 'school:academics:manage', 'school:students:manage'].some((p) =>
    hasUserPermission(user, p),
  );
  const canCover = ['school:master:manage', 'school:academics:manage'].some((p) => hasUserPermission(user, p));
  const canHr = hasSubAdminDept(user, 'hr');
  const canDirectory = hasSubAdminDept(user, 'directory');
  const canAnnounce = hasSubAdminDept(user, 'announcements');

  const registers = useRegisters(canSeeRegisters);
  const covers = useCoverBoard(undefined, canCover);
  const setup = useTimetableSetup(canCover);
  const requests = useOnboardingRequests({ status: 'pending' }, canDirectory);
  const leaves = useHrLeaves(canHr);
  const announcements = useAnnouncements();
  const fees = useFeesOverview(canViewFees);
  const dues = useFeeDefaulters(canViewFees);

  const [search, setSearch] = useState('');
  const [reminding, setReminding] = useState(false);

  const now = new Date();
  const dayLabel = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  const nowLabel = describeNow(setup.data?.schedules, now);

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    if (search.trim()) navigate(`/school-admin/directory?tab=students&search=${encodeURIComponent(search.trim())}`);
  };

  // Teachers here for half a day still take some lessons, so those are not counted as open.
  const uncovered = (covers.data?.teachers ?? [])
    .filter((t) => t.reason !== 'half_day')
    .flatMap((t) => t.lessons)
    .filter((l) => !l.cover || l.cover.problem)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const missing = (registers.data?.classes ?? []).filter((r) => !r.marked && r.taker);
  const pendingRequests = requests.data ?? [];
  const pendingLeaves = (leaves.data ?? []).filter((l) => l.status === 'pending');

  const waiting = [
    uncovered.length > 0
      ? {
          key: 'cover',
          title: `${plural(uncovered.length, 'lesson')} ${uncovered.length === 1 ? 'needs' : 'need'} a cover teacher`,
          tag: `From ${uncovered[0]!.startTime}`,
          detail: `${uncovered.slice(0, 2).map((l) => `${l.className} ${l.subjectName}, period ${l.periodNumber}`).join('. ')}${uncovered.length > 2 ? ` and ${uncovered.length - 2} more` : ''}.`,
          action: (
            <Link to="/school-admin/covers" className="inline-flex h-10 items-center rounded-[10px] bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-800">
              Assign cover
            </Link>
          ),
          first: true,
        }
      : null,
    missing.length > 0
      ? {
          key: 'registers',
          title: `${plural(missing.length, 'register')} not taken`,
          detail: shortList(missing.map(registerName)),
          action: (
            <Button variant="outline" onClick={() => setReminding(true)}>
              Remind
            </Button>
          ),
        }
      : null,
    pendingRequests.length > 0
      ? {
          key: 'requests',
          title: `${pendingRequests.length} ${pendingRequests.length === 1 ? 'person' : 'people'} asked to join`,
          detail: 'From the self-join link',
          action: <Link to="/school-admin/directory?tab=onboarding" className={LINK_BUTTON}>Review</Link>,
        }
      : null,
    pendingLeaves.length > 0
      ? {
          key: 'leave',
          title: plural(pendingLeaves.length, 'leave request'),
          detail: shortList(pendingLeaves.map((l) => l.staffName ?? 'Staff member'), 3),
          action: <Link to="/school-admin/hr" className={LINK_BUTTON}>Review</Link>,
        }
      : null,
  ].filter((item) => item !== null);
  const waitingLoading = covers.isLoading || registers.isLoading || requests.isLoading || leaves.isLoading;

  const today = isoDay(now);
  const overdue = (dues.data ?? []).filter((d) => d.dueDate.slice(0, 10) < today);
  const overdueMinor = overdue.reduce((sum, d) => sum + d.dueAmountMinorUnits, 0);
  const overdueStudents = new Set(overdue.map((d) => d.studentId)).size;
  const collectedMinor = fees.data?.totalCollectedMinor ?? 0;
  const laterMinor = Math.max(0, (fees.data?.pendingDuesMinor ?? 0) - overdueMinor);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex-[1_1_300px]">
          <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em]">{dayLabel}</h1>
          {nowLabel ? <p className="mt-1 text-sm text-slate-600">{nowLabel}</p> : null}
        </div>
        {canDirectory ? (
          <form onSubmit={onSearch} role="search" className="flex-[0_1_280px]">
            <label className="flex h-11 items-center gap-2 rounded-[10px] border border-slate-300 bg-white px-3 text-slate-500 focus-within:border-brand-700 focus-within:ring-2 focus-within:ring-brand-700/20">
              <Search className="size-[18px] shrink-0" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Find a student or parent"
                placeholder="Find a student"
                className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500"
              />
            </label>
          </form>
        ) : null}
        {canAnnounce ? (
          <Button size="lg" onClick={() => navigate('/school-admin/announcements')}>
            <Megaphone className="size-[18px]" /> New announcement
          </Button>
        ) : null}
      </header>

      {isSubAdmin ? null : <AiAlertNotice to="/school-admin/ai-safety" />}
      {isSubAdmin ? null : <SetupChecklist canViewFees={canViewFees} />}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.8fr)_minmax(320px,1fr)]">
        {canSeeRegisters ? (
          <RegistersCard
            registers={registers.data?.classes}
            error={registers.error ? getSafeErrorMessage(registers.error) : null}
          />
        ) : null}
        <Card className="min-w-0 p-5 sm:p-6">
          <h2 className="mb-1.5 text-base font-semibold">Waiting for you</h2>
          {waiting.length > 0 ? (
            <ul>
              {waiting.map(({ key, ...item }) => (
                <WaitingItem key={key} {...item} />
              ))}
            </ul>
          ) : waitingLoading ? (
            <SkeletonBlock className="mt-3 h-40" />
          ) : (
            <p className="py-3 text-sm text-slate-600">Nothing needs you right now.</p>
          )}
        </Card>

        {canViewFees ? (
          <Card className="flex min-w-0 flex-col gap-4 p-5 sm:p-6">
            <div className="flex flex-wrap justify-between gap-2">
              <h2 className="text-base font-semibold">Fees</h2>
              <Link to="/school-admin/fees" className="flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
                Open fees <ArrowRight className="size-4" />
              </Link>
            </div>
            {fees.isLoading || dues.isLoading ? (
              <SkeletonBlock className="h-24" />
            ) : (
              <>
                <FeesBar collected={collectedMinor} overdue={overdueMinor} later={laterMinor} className="h-5" />
                <div className="grid gap-4 tabular-nums sm:grid-cols-3">
                  <Amount label="Collected" value={collectedMinor} />
                  <Amount label={`Overdue, ${plural(overdueStudents, 'student')}`} value={overdueMinor} warn />
                  <Amount label="Not due yet" value={laterMinor} />
                </div>
              </>
            )}
          </Card>
        ) : null}

        <Card className="flex min-w-0 flex-col gap-3.5 p-5 text-sm sm:p-6">
          <h2 className="text-base font-semibold">Latest announcements</h2>
          {announcements.isLoading ? (
            <SkeletonBlock className="h-20" />
          ) : (announcements.data ?? []).length === 0 ? (
            <p className="text-slate-600">No announcements yet.</p>
          ) : (
            (announcements.data ?? []).slice(0, 3).map((a) => (
              <div key={a.id}>
                <strong className="font-semibold">{a.title}</strong>
                <p className="text-slate-600">
                  {AUDIENCE[a.targetAudience]}, sent{' '}
                  {new Intl.DateTimeFormat('en-IN', { weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false }).format(
                    new Date(a.createdAt),
                  )}
                </p>
              </div>
            ))
          )}
        </Card>
      </div>

      <Modal
        open={reminding}
        onOpenChange={setReminding}
        title="Remind teachers"
        description="Each button opens WhatsApp with a message ready to send."
      >
        <ul className="divide-y divide-slate-200 text-sm">
          {missing.map((register) => (
            <li key={register.classId} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <strong className="font-semibold">{registerName(register)}</strong>
                <p className="text-slate-600">
                  {register.taker?.name}, {register.taker?.subjectName}
                </p>
              </div>
              <RemindTeacherLink register={register} />
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}

function Amount({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div>
      <p className={cn('text-sm', warn ? 'text-amber-800' : 'text-slate-600')}>{label}</p>
      <p className="font-display text-[22px] leading-snug font-bold">{formatCurrencyMinor(value)}</p>
    </div>
  );
}

/** Only for a new school: it disappears when every step is done. */
function SetupChecklist({ canViewFees }: { canViewFees: boolean }) {
  const dash = useSchoolDashboard();
  const years = useAcademicYears();
  const classes = useClasses();
  const subjects = useSubjects();
  const structures = useFeeStructures(canViewFees);
  const queries = [dash, years, classes, subjects, ...(canViewFees ? [structures] : [])];
  if (queries.some((q) => !q.data)) return null;

  const steps = [
    { label: 'Create the academic year', done: (years.data?.length ?? 0) > 0, to: '/school-admin/academics?tab=years' },
    { label: 'Add classes and sections', done: (classes.data?.length ?? 0) > 0, to: '/school-admin/academics?tab=classes' },
    { label: 'Add subjects', done: (subjects.data?.length ?? 0) > 0, to: '/school-admin/academics?tab=subjects' },
    { label: 'Add teachers and staff', done: (dash.data?.totalStaff ?? 0) > 0, to: '/school-admin/directory?tab=staff' },
    { label: 'Admit students', done: (dash.data?.totalStudents ?? 0) > 0, to: '/school-admin/directory?tab=students' },
    ...(canViewFees
      ? [{ label: 'Set up fees', done: (structures.data?.length ?? 0) > 0, to: '/school-admin/fees?tab=structures' }]
      : []),
  ];
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-base font-semibold">
        Finish setting up your school, {done} of {steps.length} done
      </h2>
      <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((step) => (
          <li key={step.label}>
            <Link to={step.to} className="flex min-h-11 items-center gap-2.5 rounded-[10px] border border-hairline px-3 text-sm hover:bg-slate-50">
              {step.done ? (
                <CheckCircle2 aria-label="Done" className="size-[18px] shrink-0 text-brand-700" />
              ) : (
                <Circle aria-label="To do" className="size-[18px] shrink-0 text-slate-400" />
              )}
              <span className={step.done ? 'text-slate-600' : 'font-semibold'}>{step.label}</span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}
