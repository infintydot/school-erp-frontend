import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  GraduationCap,
  Receipt,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { formatCurrencyMinor, formatDateTime, formatPercentage } from '@/shared/lib/formatters';
import {
  useAcademicYears,
  useAnnouncements,
  useClasses,
  useFeeDefaulters,
  useFeeStructures,
  useSchoolDashboard,
  useSubjects,
} from '../hooks/useSchoolAdmin';

export function SchoolDashboardPage() {
  const dash = useSchoolDashboard();
  const years = useAcademicYears();
  const classes = useClasses();
  const subjects = useSubjects();
  const feeStructures = useFeeStructures();
  const announcements = useAnnouncements();
  const defaulters = useFeeDefaulters();

  const setupSteps = [
    {
      label: '1. Create Academic Year',
      done: (years.data?.length ?? 0) > 0,
      to: '/school-admin/academics',
    },
    {
      label: '2. Add Classes & Sections (LKG–12th)',
      done: (classes.data?.length ?? 0) > 0,
      to: '/school-admin/academics',
    },
    {
      label: '3. Add Curriculum Subjects',
      done: (subjects.data?.length ?? 0) > 0,
      to: '/school-admin/academics',
    },
    {
      label: '4. Provision Teachers & Staff Logins',
      done: (dash.data?.totalStaff ?? 0) > 0,
      to: '/school-admin/directory',
    },
    {
      label: '5. Admit Students (+ Student & Parent Logins)',
      done: (dash.data?.totalStudents ?? 0) > 0,
      to: '/school-admin/directory',
    },
    {
      label: '6. Configure Fee Structures & Ledgers',
      done: (feeStructures.data?.length ?? 0) > 0,
      to: '/school-admin/fees',
    },
  ];
  const completedSteps = setupSteps.filter((s) => s.done).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="School Master Dashboard"
        subtitle="Live attendance sync, academic counts, and exclusive finance overview."
        badge={<Badge tone="teal">School Admin</Badge>}
      />

      {dash.error ? <AlertBanner variant="error" message={getSafeErrorMessage(dash.error)} /> : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {dash.isLoading ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonBlock key={i} className="h-28" />)
        ) : (
          <>
            <StatCard
              label="Total Students"
              value={dash.data?.totalStudents ?? 0}
              subtext={`${dash.data?.totalClasses ?? 0} active classes`}
              icon={<GraduationCap className="h-5 w-5" />}
              tone="teal"
            />
            <StatCard
              label="Teaching & Admin Staff"
              value={dash.data?.totalStaff ?? 0}
              subtext="Active employee roster"
              icon={<Users className="h-5 w-5" />}
              tone="indigo"
            />
            <StatCard
              label="Live Daily Attendance"
              value={formatPercentage(dash.data?.attendanceToday.markedPercentage ?? 0)}
              subtext={`${dash.data?.attendanceToday.present ?? 0} present • ${dash.data?.attendanceToday.absent ?? 0} absent`}
              icon={<UserCheck className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              label="Collected vs Pending Dues"
              value={formatCurrencyMinor(dash.data?.financeSummary.totalCollectedMinor ?? 0)}
              subtext={`Pending: ${formatCurrencyMinor(dash.data?.financeSummary.pendingDuesMinor ?? 0)}`}
              icon={<Wallet className="h-5 w-5" />}
              tone="amber"
            />
          </>
        )}
      </div>

      {completedSteps < setupSteps.length ? (
        <Card>
          <CardHeader
            title={`School Setup Checklist (${completedSteps}/${setupSteps.length} Complete)`}
            description="Complete these steps in order so Teachers, Students, and Parents can log in immediately."
          />
          <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {setupSteps.map((step) => (
              <Link
                key={step.label}
                to={step.to}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-teal-300 hover:bg-teal-50/40"
              >
                <span className="flex items-center gap-2">
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <span className={step.done ? 'text-slate-500 line-through' : ''}>{step.label}</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-teal-700" />
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Priority Fee Follow-ups"
            description="Overdue student fee ledgers ready for IVR / WhatsApp reminders or offline receipting."
            action={
              <Link
                to="/school-admin/fees"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
              >
                Open Fees <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <CardContent className="p-0">
            {defaulters.isLoading ? (
              <div className="p-5">
                <SkeletonBlock className="h-24" />
              </div>
            ) : (defaulters.data ?? []).length === 0 ? (
              <div className="flex items-center justify-center gap-2 p-8 text-sm text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                No overdue fee defaulters right now.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {(defaulters.data ?? []).slice(0, 5).map((d) => (
                  <div key={d.ledgerId} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{d.studentName}</p>
                      <p className="truncate text-xs text-slate-500">
                        {d.className ?? 'Class'} • Parent: {d.parentName ?? '—'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-bold text-rose-700">
                        {formatCurrencyMinor(d.dueAmountMinorUnits)}
                      </p>
                      <Badge tone="amber">Due</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Recent Circulars"
            description="School-wide and targeted announcements."
            action={
              <Link
                to="/school-admin/announcements"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
              >
                Manage <Receipt className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <CardContent className="divide-y divide-slate-100 p-0">
            {announcements.isLoading ? (
              <div className="p-5">
                <SkeletonBlock className="h-24" />
              </div>
            ) : (announcements.data ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No circulars published yet.</p>
            ) : (
              (announcements.data ?? []).slice(0, 5).map((a) => (
                <div key={a.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900">{a.title}</p>
                    <Badge tone="teal">{a.targetAudience}</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{a.body}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(a.createdAt)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
