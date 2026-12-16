import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bus,
  CalendarClock,
  CheckCircle2,
  Circle,
  ClipboardList,
  GraduationCap,
  Megaphone,
  Package,
  Receipt,
  Settings,
  Shield,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { formatCurrencyMinor, formatDateTime, formatPercentage } from '@/shared/lib/formatters';
import { getPermissionGrantLabel, hasSubAdminDept, isFeeBlockedUser } from '@/shared/types/auth';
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
  const { user, activeRole } = useAuth();
  const isSubAdmin = activeRole === 'SUB_ADMIN';
  const canViewFees = !isFeeBlockedUser(user, activeRole);

  const dash = useSchoolDashboard();
  const years = useAcademicYears();
  const classes = useClasses();
  const subjects = useSubjects();
  const feeStructures = useFeeStructures(canViewFees);
  const announcements = useAnnouncements();
  const defaulters = useFeeDefaulters(canViewFees);

  const setupSteps = [
    {
      label: '1. Create Academic Year',
      done: (years.data?.length ?? 0) > 0,
      to: '/school-admin/academics?tab=years',
    },
    {
      label: '2. Add Classes & Sections (LKG–12th)',
      done: (classes.data?.length ?? 0) > 0,
      to: '/school-admin/academics?tab=classes',
    },
    {
      label: '3. Add Curriculum Subjects',
      done: (subjects.data?.length ?? 0) > 0,
      to: '/school-admin/academics?tab=subjects',
    },
    {
      label: '4. Provision Teachers & Staff Logins',
      done: (dash.data?.totalStaff ?? 0) > 0,
      to: '/school-admin/directory?tab=staff',
    },
    {
      label: '5. Admit Students (+ Student & Parent Logins)',
      done: (dash.data?.totalStudents ?? 0) > 0,
      to: '/school-admin/directory?tab=students',
    },
    ...(canViewFees
      ? [
          {
            label: '6. Configure Fee Structures & Ledgers',
            done: (feeStructures.data?.length ?? 0) > 0,
            to: '/school-admin/fees',
          },
        ]
      : []),
  ];
  const completedSteps = setupSteps.filter((s) => s.done).length;

  const quickActions = [
    ...(hasSubAdminDept(user, 'directory') || hasSubAdminDept(user, 'teachers')
      ? [{ label: 'Students & Staff', to: '/school-admin/directory', icon: Users }]
      : []),
    ...(hasSubAdminDept(user, 'academics')
      ? [{ label: 'Class Timetables', to: '/school-admin/academics?tab=timetable', icon: CalendarClock }]
      : []),
    ...(hasSubAdminDept(user, 'exams')
      ? [{ label: 'Exam Timetable', to: '/school-admin/exams', icon: ClipboardList }]
      : []),
    ...(hasSubAdminDept(user, 'hr')
      ? [{ label: 'HR & Staff In/Out', to: '/school-admin/hr', icon: UserCheck }]
      : []),
    ...(canViewFees
      ? [{ label: 'Fees & Reminders', to: '/school-admin/fees', icon: Receipt }]
      : []),
    ...(hasSubAdminDept(user, 'expenses') || hasSubAdminDept(user, 'accounts')
      ? [
          { label: 'Expenses', to: '/school-admin/expenses', icon: Wallet },
          { label: 'Inventory', to: '/school-admin/inventory', icon: Package },
        ]
      : []),
    ...(hasSubAdminDept(user, 'transport')
      ? [{ label: 'Transport & Vans', to: '/school-admin/transport', icon: Bus }]
      : []),
    ...(hasSubAdminDept(user, 'announcements')
      ? [{ label: 'Circulars', to: '/school-admin/announcements', icon: Megaphone }]
      : []),
    { label: 'Settings', to: '/settings', icon: Settings },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Campus Operations"
        title={isSubAdmin ? 'Department Workspace' : 'School Overview'}
        subtitle={
          isSubAdmin
            ? 'Department-scoped metrics, follow-ups, and circulars assigned to your role.'
            : 'Real-time enrollment, attendance, fee collection, and campus circulars.'
        }
        badge={<Badge tone="teal">{isSubAdmin ? 'Sub Admin' : 'School Admin'}</Badge>}
      />

      {isSubAdmin && user?.departmentPermissions && user.departmentPermissions.length > 0 ? (
        <Card>
          <CardContent className="flex flex-wrap items-center gap-2 py-3.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
              <Shield className="h-3.5 w-3.5 text-teal-700" /> Assigned Departments:
            </span>
            {user.departmentPermissions.map((dept) => (
              <Badge key={dept} tone="teal">
                {getPermissionGrantLabel(dept)}
              </Badge>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {dash.error ? <AlertBanner variant="error" message={getSafeErrorMessage(dash.error)} /> : null}

      <div className={`grid gap-4 sm:grid-cols-2 ${canViewFees ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {dash.isLoading ? (
          Array.from({ length: canViewFees ? 4 : 3 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-28" />
          ))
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
            {canViewFees ? (
              <StatCard
                label="Collected vs Pending Dues"
                value={formatCurrencyMinor(dash.data?.financeSummary.totalCollectedMinor ?? 0)}
                subtext={`Pending: ${formatCurrencyMinor(dash.data?.financeSummary.pendingDuesMinor ?? 0)}`}
                icon={<Wallet className="h-5 w-5" />}
                tone="amber"
              />
            ) : null}
          </>
        )}
      </div>

      {quickActions.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <Link
                key={qa.to}
                to={qa.to}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition hover:border-brand-700/30 hover:bg-brand-50 hover:text-brand-700"
              >
                <Icon className="h-3.5 w-3.5" />
                {qa.label}
              </Link>
            );
          })}
        </div>
      ) : null}

      {!isSubAdmin && completedSteps < setupSteps.length ? (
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
        {canViewFees ? (
          <Card className="lg:col-span-7">
            <CardHeader
              title="Priority Fee Follow-ups"
              description="Overdue student fee ledgers ready for SMS / WhatsApp / automated call reminders or offline receipting."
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
        ) : null}

        <Card className={canViewFees ? 'lg:col-span-5' : 'lg:col-span-12'}>
          <CardHeader
            title="Recent Circulars"
            description="School-wide and targeted announcements."
            action={
              !isSubAdmin || user?.departmentPermissions?.includes('announcements') ? (
                <Link
                  to="/school-admin/announcements"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                >
                  Manage <Receipt className="h-3.5 w-3.5" />
                </Link>
              ) : undefined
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
