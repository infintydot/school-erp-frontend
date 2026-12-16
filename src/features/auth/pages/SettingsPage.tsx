import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight,
  BookOpen,
  Building2,
  Check,
  Copy,
  ExternalLink,
  GraduationCap,
  KeyRound,
  Layers,
  LogOut,
  Mail,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  UserCircle2,
  Users,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import { useToast } from '@/app/providers/ToastContext';
import { TENANT_FEATURE_LABELS } from '@/shared/layouts/navigation';
import { isCompactDensity, saveDensity } from '@/shared/lib/density';
import { getInitials } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import {
  DEPARTMENT_KEYS,
  DEPARTMENT_LABELS,
  FEE_BLOCKED_ROLES,
  STAFF_ROLES,
  getDefaultRouteForRole,
  getPermissionGrantDescription,
  getPermissionGrantLabel,
  getRoleLabel,
  type TenantFeatureKey,
  type UserRole,
} from '@/shared/types/auth';
import {
  ChangePasswordCard,
  DisplayNameCard,
  SignedInDevicesCard,
} from '@/shared/components/AccountSettings';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { useStaffList } from '@/features/school-admin/hooks/useSchoolAdmin';

type SettingsSectionId =
  | 'account'
  | 'school'
  | 'roles'
  | 'modules'
  | 'security'
  | 'preferences';


export function SettingsPage() {
  const { user, activeRole, switchActiveRole, refreshSession, logout } = useAuth();
  const { tenantInfo, tenantSlug, hasFeature, isSubdomainFixed } = useTenant();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const isSchoolAdmin = activeRole === 'SCHOOL_ADMIN';
  const isSubAdmin = activeRole === 'SUB_ADMIN';
  const canViewSchoolRoster = isSchoolAdmin || isSubAdmin;
  const staffQuery = useStaffList(canViewSchoolRoster);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [compactTables, setCompactTables] = useState(isCompactDensity);

  const sections = useMemo(() => {
    const items: Array<{
      id: SettingsSectionId;
      label: string;
      description: string;
      icon: typeof UserCircle2;
    }> = [
      {
        id: 'account',
        label: 'Account & Role',
        description: 'Display name, email & role switcher',
        icon: UserCircle2,
      },
      {
        id: 'school' as const,
        label: 'School Workspace',
        description: 'Institution profile, timezone & invite links',
        icon: Building2,
      },
      ...(isSchoolAdmin || isSubAdmin
        ? [
            {
              id: 'roles' as const,
              label: 'Roles & Permissions',
              description: 'Department access & staff role matrix',
              icon: Users,
            },
          ]
        : []),
      {
        id: 'modules' as const,
        label: 'Active Modules',
        description: 'Enabled campus features for this school',
        icon: Layers,
      },
      {
        id: 'security',
        label: 'Security & Access',
        description: 'Password, devices & access policy',
        icon: ShieldCheck,
      },
      {
        id: 'preferences',
        label: 'Preferences & Guide',
        description: 'Display density & platform documentation',
        icon: Sliders,
      },
    ];
    return items;
  }, [isSchoolAdmin, isSubAdmin]);

  if (!user || !activeRole) return null;

  const requestedSection = searchParams.get('section') as SettingsSectionId | null;
  const activeSection: SettingsSectionId =
    requestedSection && sections.some((s) => s.id === requestedSection)
      ? requestedSection
      : 'account';

  const setActiveSection = (id: SettingsSectionId) => {
    const next = new URLSearchParams(searchParams);
    next.set('section', id);
    setSearchParams(next, { replace: true });
  };

  const handleSwitchRole = (role: UserRole) => {
    switchActiveRole(role);
    navigate(getDefaultRouteForRole(role));
  };

  const handleCopy = async (key: string, value: string, title: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast({ title, variant: 'success' });
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast({ title: 'Copy failed', description: 'Copy the URL manually.', variant: 'error' });
    }
  };

  const toggleDensity = () => {
    const next = !compactTables;
    setCompactTables(next);
    saveDensity(next);
    toast({
      title: 'Saved successfully',
      description: `Display density set to ${next ? 'Compact' : 'Comfortable'}.`,
      variant: 'success',
    });
  };

  const isFeeBlocked = FEE_BLOCKED_ROLES.has(activeRole);
  const isTeacher = activeRole === 'CLASS_TEACHER' || activeRole === 'SUBJECT_TEACHER';

  const portalLoginUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/login${!isSubdomainFixed && tenantSlug ? `?tenant=${encodeURIComponent(tenantSlug)}` : ''}`
      : '';
  const selfJoinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/join${!isSubdomainFixed && tenantSlug ? `?tenant=${encodeURIComponent(tenantSlug)}` : ''}`
      : '';

  const staffByRole = new Map<string, number>();
  if (canViewSchoolRoster) {
    for (const s of staffQuery.data ?? []) {
      staffByRole.set(s.primaryRole, (staffByRole.get(s.primaryRole) ?? 0) + 1);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace & Account"
        title="Settings"
        subtitle="Manage your account profile, school workspace details, role permissions, modules, and security."
        badge={<Badge tone="teal">{getRoleLabel(activeRole)}</Badge>}
        actions={
          <Button
            variant="outline"
            onClick={async () => {
              await logout();
              navigate('/login', { replace: true });
            }}
          >
            <LogOut className="h-3.5 w-3.5 text-rose-600" />
            Sign Out
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Settings Sub-Navigation (Linear / Stripe pattern) */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="Settings sections"
            className="space-y-1 rounded-xl border border-hairline bg-white p-2 shadow-panel"
          >
            {sections.map((sec) => {
              const Icon = sec.icon;
              const active = sec.id === activeSection;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveSection(sec.id)}
                  className={cn(
                    'flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition cursor-pointer',
                    active
                      ? 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-700/15'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                  )}
                >
                  <Icon
                    className={cn(
                      'mt-0.5 h-4 w-4 shrink-0',
                      active ? 'text-brand-700' : 'text-slate-400',
                    )}
                  />
                  <div className="min-w-0">
                    <p className={cn('text-[13px]', active ? 'font-semibold' : 'font-medium')}>
                      {sec.label}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{sec.description}</p>
                  </div>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Detailed Settings Panel */}
        <div className="space-y-6 lg:col-span-9">
          {activeSection === 'account' ? (
            <>
              <Card>
                <CardHeader
                  title="Account Profile"
                  description="Your authenticated identity and active workspace role."
                />
                <CardContent className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-brand-700 text-base font-semibold text-white shadow-xs">
                        {getInitials(user.fullName)}
                      </div>
                      <div>
                        <h2 className="text-base font-semibold text-slate-900">{user.fullName}</h2>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <Badge tone="teal">{getRoleLabel(activeRole)}</Badge>
                  </div>

                  <div className="grid gap-3 rounded-lg border border-hairline bg-surface-subtle p-4 text-xs sm:grid-cols-2">
                    <div>
                      <p className="text-slate-500">Primary Role</p>
                      <p className="mt-0.5 font-semibold text-slate-900">
                        {getRoleLabel(user.primaryRole)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Active Mode</p>
                      <p className="mt-0.5 font-semibold text-brand-700">
                        {getRoleLabel(activeRole)}
                      </p>
                    </div>
                    {user.staffId ? (
                      <div>
                        <p className="text-slate-500">Staff Record ID</p>
                        <p className="mt-0.5 font-mono text-[11px] font-medium text-slate-700">
                          {user.staffId}
                        </p>
                      </div>
                    ) : null}
                    {user.assignedClassName || user.assignedClassId || activeRole === 'CLASS_TEACHER' ? (
                      <div>
                        <p className="text-slate-500">Assigned Class</p>
                        <p className="mt-0.5 font-semibold text-slate-900">
                          {user.assignedClassName ??
                            (user.assignedClassId
                              ? user.assignedClassId
                              : 'Not assigned yet (ask Admin / Academic Coordinator)')}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </CardContent>
              </Card>

              <DisplayNameCard name={user.fullName} onSaved={() => refreshSession()} />

              {user.effectiveRoles.length > 1 ? (
                <Card>
                  <CardHeader
                    title="Role Workspace Switcher"
                    description="Switch between your assigned roles without signing out."
                    action={<ArrowLeftRight className="h-4 w-4 text-brand-700" />}
                  />
                  <CardContent className="flex flex-wrap gap-2">
                    {user.effectiveRoles.map((role) => (
                      <Button
                        key={role}
                        size="sm"
                        variant={role === activeRole ? 'primary' : 'outline'}
                        onClick={() => handleSwitchRole(role)}
                      >
                        {getRoleLabel(role)}
                      </Button>
                    ))}
                  </CardContent>
                </Card>
              ) : null}

              {isSubAdmin && user.departmentPermissions.length > 0 ? (
                <Card>
                  <CardHeader
                    title="Assigned Sub-Admin Departments"
                    description="Departments authorized for your account by the School Admin."
                    action={<Shield className="h-4 w-4 text-brand-700" />}
                  />
                  <CardContent className="grid gap-2.5 sm:grid-cols-2">
                    {user.departmentPermissions.map((dept) => (
                      <div
                        key={dept}
                        className="rounded-lg border border-hairline bg-surface-subtle p-3 text-xs"
                      >
                        <p className="font-semibold text-slate-900">
                          {getPermissionGrantLabel(dept)}
                        </p>
                        <p className="mt-0.5 text-slate-500">
                          {getPermissionGrantDescription(dept)}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ) : null}
            </>
          ) : null}

          {activeSection === 'school' ? (
              <div className="space-y-6">
                <Card>
                  <CardHeader
                    title="School Workspace Profile"
                    description="Organization details, regional timezone, and workspace status."
                  />
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-hairline bg-surface-subtle p-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {tenantInfo?.name ?? 'School Workspace'}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Code: <span className="font-mono font-medium">{tenantSlug ?? '—'}</span> •
                          Timezone: {tenantInfo?.timezone ?? 'Asia/Kolkata'} • Locale:{' '}
                          {tenantInfo?.locale ?? 'en-IN'}
                        </p>
                      </div>
                      <Badge tone="emerald">
                        <GraduationCap className="h-3 w-3" /> {tenantInfo?.status ?? 'active'}
                      </Badge>
                    </div>

                    <div className="space-y-3 border-t border-slate-100 pt-4">
                      <p className="text-xs font-semibold text-slate-700">
                        Shareable Campus Links
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-lg border border-hairline p-3 text-xs">
                          <p className="font-semibold text-slate-800">Direct Sign-In URL</p>
                          <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                            {portalLoginUrl}
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="mt-2.5"
                            onClick={() =>
                              void handleCopy('login', portalLoginUrl, 'Sign-in link copied')
                            }
                          >
                            {copiedKey === 'login' ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            Copy Sign-In Link
                          </Button>
                        </div>

                        <div className="rounded-lg border border-hairline p-3 text-xs">
                          <p className="font-semibold text-slate-800">Self-Registration Portal</p>
                          <p className="mt-1 truncate font-mono text-[11px] text-slate-500">
                            {selfJoinUrl}
                          </p>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="mt-2.5"
                            onClick={() =>
                              void handleCopy('join', selfJoinUrl, 'Registration URL copied')
                            }
                          >
                            {copiedKey === 'join' ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            Copy Join Link
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {isSchoolAdmin ? (
                  <Card>
                    <CardHeader
                      title="Quick Setup Shortcuts"
                      description="Jump directly to core administrative configuration tabs."
                    />
                    <CardContent className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate('/school-admin/academics?tab=years')}
                      >
                        Academic Years
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate('/school-admin/academics?tab=classes')}
                      >
                        Classes &amp; Sections
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate('/school-admin/academics?tab=timetable')}
                      >
                        Class Timetables
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate('/school-admin/directory?tab=onboarding')}
                      >
                        Onboarding Invites
                      </Button>
                    </CardContent>
                  </Card>
                ) : null}
              </div>
          ) : null}

          {activeSection === 'roles' && (isSchoolAdmin || isSubAdmin) ? (
            <div className="space-y-6">
              <Card>
                <CardHeader
                  title="Staff Roles Directory Summary"
                  description="Active staff distribution across all school governance and teaching roles."
                  action={
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate('/school-admin/directory?tab=staff')}
                    >
                      Manage Staff &amp; Permissions
                    </Button>
                  }
                />
                <CardContent className="grid gap-2.5 sm:grid-cols-3">
                  {STAFF_ROLES.map((role) => (
                    <div
                      key={role}
                      className="flex items-center justify-between rounded-lg border border-hairline bg-surface-subtle px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-medium text-slate-800">{getRoleLabel(role)}</span>
                      <Badge tone="teal" className="tabular-nums">
                        {staffByRole.get(role) ?? 0}
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader
                  title="Sub-Admin Department Scopes"
                  description="Granular departments that can be granted individually to Sub Admins."
                />
                <CardContent className="grid gap-2.5 sm:grid-cols-2">
                  {DEPARTMENT_KEYS.map((dept) => {
                    const meta = DEPARTMENT_LABELS[dept];
                    return (
                      <div key={dept} className="rounded-lg border border-hairline p-3 text-xs">
                        <p className="font-semibold text-slate-900">{meta.label}</p>
                        <p className="mt-0.5 text-slate-500">{meta.description}</p>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          ) : null}

          {activeSection === 'modules' ? (
            <Card>
              <CardHeader
                title="Enabled School Modules"
                description="Platform capabilities active for your institution plan."
                action={<Sparkles className="h-4 w-4 text-brand-700" />}
              />
              <CardContent className="divide-y divide-slate-100 p-0">
                {(Object.keys(TENANT_FEATURE_LABELS) as TenantFeatureKey[]).map((key) => {
                  const meta = TENANT_FEATURE_LABELS[key];
                  const Icon = meta.icon;
                  const enabled = hasFeature(key);
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 text-xs"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-brand-700">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">{meta.label}</p>
                          <p className="mt-0.5 text-slate-500">{meta.description}</p>
                        </div>
                      </div>
                      <Badge tone={enabled ? 'emerald' : 'slate'}>
                        {enabled ? 'Enabled' : 'Disabled'}
                      </Badge>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ) : null}

          {activeSection === 'security' ? (
            <>
              <ChangePasswordCard userId={user.id} />
              <SignedInDevicesCard userId={user.id} />
              <Card>
                <CardHeader
                  title="Security & Access Policy"
                  description="Authentication session status and role-based data boundaries."
                  action={<KeyRound className="h-4 w-4 text-brand-700" />}
                />
                <CardContent className="space-y-4 text-xs">
                  <div className="flex items-start gap-3 rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-3.5 text-emerald-950">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                    <div>
                      <p className="font-semibold">Role-Based Access Active</p>
                      <p className="mt-0.5 leading-relaxed opacity-90">
                        {isFeeBlocked
                          ? isTeacher
                            ? 'Academic Isolation Active: Student fee ledgers and financial records are hidden from faculty accounts.'
                            : 'Financial modules are restricted for your role.'
                          : 'Your authenticated session is active and protected across school modules.'}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg border border-hairline p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900">Active Session</p>
                        <p className="mt-0.5 text-slate-500">
                          Signed in as {user.email} ({getRoleLabel(activeRole)}).
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await logout();
                          navigate('/login', { replace: true });
                        }}
                      >
                        <LogOut className="h-3.5 w-3.5 text-rose-600" />
                        Sign Out Now
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : null}

          {activeSection === 'preferences' ? (
            <Card>
              <CardHeader
                title="Display Preferences & Help"
                description="Customize your workspace experience and access platform guides."
              />
              <CardContent className="divide-y divide-slate-100 p-0 text-xs">
                <div className="flex items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <p className="font-semibold text-slate-900">Compact Table Density</p>
                    <p className="mt-0.5 text-slate-500">
                      Reduce row spacing in tables. Saved in this browser.
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={toggleDensity}>
                    {compactTables ? 'Compact' : 'Comfortable'}
                  </Button>
                </div>

                <div className="flex items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <p className="font-semibold text-slate-900">Documentation &amp; User Guide</p>
                    <p className="mt-0.5 text-slate-500">
                      Step-by-step help for parents and school staff.
                    </p>
                  </div>
                  <a
                    href="/docs"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Open Guide
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </a>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
