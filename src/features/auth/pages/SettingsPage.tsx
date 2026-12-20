import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Copy, LogOut } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import { useToast } from '@/app/providers/ToastContext';
import { useStaffList } from '@/features/school-admin/hooks/useSchoolAdmin';
import { ChangePasswordCard, DisplayNameCard, SignedInDevicesCard } from '@/shared/components/AccountSettings';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { Avatar, Chip, Choice, Fact, Note, Panel } from '@/shared/components/ui/Kit';
import { ToggleSwitch } from '@/shared/components/ui/Primitives';
import { TENANT_FEATURE_LABELS } from '@/shared/layouts/navigation';
import { cn } from '@/shared/lib/cn';
import { isCompactDensity, saveDensity } from '@/shared/lib/density';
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

const SECTIONS = [
  { id: 'account', label: 'Your account' },
  { id: 'school', label: 'School' },
  { id: 'roles', label: 'Roles & permissions' },
  { id: 'modules', label: 'What is switched on' },
  { id: 'security', label: 'Password & devices' },
  { id: 'preferences', label: 'Display & help' },
] as const;
type SectionId = (typeof SECTIONS)[number]['id'];

export function SettingsPage() {
  const { user, activeRole, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  if (!user || !activeRole) return null;

  const managesStaff = activeRole === 'SCHOOL_ADMIN' || activeRole === 'SUB_ADMIN';
  const sections = SECTIONS.filter((s) => s.id !== 'roles' || managesStaff);
  const active: SectionId = sections.find((s) => s.id === searchParams.get('section'))?.id ?? 'account';
  const open = (id: SectionId) => {
    const next = new URLSearchParams(searchParams);
    next.set('section', id);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        actions={
          <Button
            size="lg"
            variant="outline"
            onClick={async () => {
              await logout();
              navigate('/login', { replace: true });
            }}
          >
            <LogOut className="size-[18px]" /> Sign out
          </Button>
        }
      />
      <div className="grid items-start gap-6 text-sm lg:grid-cols-[210px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="flex flex-wrap gap-1 lg:flex-col">
          {sections.map((section) => (
            <button
              key={section.id}
              type="button"
              aria-current={section.id === active ? 'page' : undefined}
              onClick={() => open(section.id)}
              className={cn(
                'min-h-11 cursor-pointer rounded-[10px] px-3 text-left font-semibold',
                section.id === active ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100',
              )}
            >
              {section.label}
            </button>
          ))}
        </nav>
        <div className="min-w-0 space-y-6">
          {active === 'account' ? <AccountSection /> : null}
          {active === 'school' ? <SchoolSection isSchoolAdmin={activeRole === 'SCHOOL_ADMIN'} /> : null}
          {active === 'roles' ? <RolesSection /> : null}
          {active === 'modules' ? <ModulesSection /> : null}
          {active === 'security' ? (
            <>
              <ChangePasswordCard userId={user.id} />
              <SignedInDevicesCard userId={user.id} />
              {FEE_BLOCKED_ROLES.has(activeRole) ? <Note>Your role cannot see student fees. This keeps teaching fair to every child.</Note> : null}
            </>
          ) : null}
          {active === 'preferences' ? <PreferencesSection /> : null}
        </div>
      </div>
    </div>
  );
}

function AccountSection() {
  const { user, activeRole, switchActiveRole, refreshSession } = useAuth();
  const navigate = useNavigate();
  if (!user || !activeRole) return null;
  const switchTo = (role: UserRole) => {
    if (role === activeRole) return;
    switchActiveRole(role);
    navigate(getDefaultRouteForRole(role));
  };
  return (
    <>
      <Panel title="Your account">
        <div className="flex items-center gap-3">
          <Avatar name={user.fullName} className="size-12 text-base" />
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold">{user.fullName}</p>
            <p className="break-all text-slate-600">{user.email}</p>
          </div>
        </div>
        <div className="max-w-md space-y-2.5">
          <Fact label="Role">{getRoleLabel(activeRole)}</Fact>
          {user.assignedClassName || activeRole === 'CLASS_TEACHER' ? (
            <Fact label="Your class">{user.assignedClassName ?? (user.assignedClassId ? 'Set' : 'Not set yet. Ask the school office.')}</Fact>
          ) : null}
        </div>
      </Panel>
      {user.effectiveRoles.length > 1 ? (
        <Panel title="Switch role" sub="You have more than one role. Switch without signing out.">
          <Choice label="Role" options={user.effectiveRoles.map((role) => ({ value: role, label: getRoleLabel(role) }))} value={activeRole} onChange={switchTo} />
        </Panel>
      ) : null}
      <DisplayNameCard name={user.fullName} onSaved={() => refreshSession()} />
      {activeRole === 'SUB_ADMIN' && user.departmentPermissions.length > 0 ? (
        <Panel title="What you can manage" sub="The school admin chose these for you.">
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {user.departmentPermissions.map((dept) => (
              <li key={dept}>
                <p className="font-semibold">{getPermissionGrantLabel(dept)}</p>
                <p className="text-slate-600">{getPermissionGrantDescription(dept)}</p>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </>
  );
}

function SchoolSection({ isSchoolAdmin }: { isSchoolAdmin: boolean }) {
  const { tenantInfo, tenantSlug, isSubdomainFixed } = useTenant();
  const { toast } = useToast();
  const navigate = useNavigate();
  const query = !isSubdomainFixed && tenantSlug ? `?tenant=${encodeURIComponent(tenantSlug)}` : '';
  const links = [
    { label: 'Sign-in page', url: `${window.location.origin}/login${query}` },
    { label: 'Join page', url: `${window.location.origin}/join${query}` },
  ];
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: 'Link copied', variant: 'success' });
    } catch {
      toast({ title: 'Your browser blocked copying', description: 'Select the link and copy it yourself.', variant: 'error' });
    }
  };
  return (
    <>
      <Panel title={tenantInfo?.name ?? 'Your school'}>
        <div className="max-w-md space-y-2.5">
          <Fact label="School code">{tenantSlug ?? '–'}</Fact>
          <Fact label="Time zone">{tenantInfo?.timezone ?? 'Asia/Kolkata'}</Fact>
        </div>
      </Panel>
      <Panel title="Links to share">
        {links.map((link) => (
          <div key={link.label} className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-100 px-4 py-3">
            <div className="min-w-0 flex-1 basis-60">
              <p className="font-semibold">{link.label}</p>
              <p className="break-all text-slate-600 select-all">{link.url}</p>
            </div>
            <Button variant="outline" aria-label={`Copy the ${link.label.toLowerCase()} link`} onClick={() => void copy(link.url)}>
              <Copy className="size-4" /> Copy link
            </Button>
          </div>
        ))}
      </Panel>
      {isSchoolAdmin ? (
        <Panel title="Set up the school">
          <div className="flex flex-wrap gap-2">
            {[
              ['Academic years', '/school-admin/academics?tab=years'],
              ['Classes', '/school-admin/academics?tab=classes'],
              ['Timetables', '/school-admin/academics?tab=timetable'],
              ['Join requests', '/school-admin/directory?tab=onboarding'],
            ].map(([label, to]) => (
              <Button key={to} size="lg" variant="outline" onClick={() => navigate(to!)}>
                {label}
              </Button>
            ))}
          </div>
        </Panel>
      ) : null}
    </>
  );
}

function RolesSection() {
  const navigate = useNavigate();
  const staff = useStaffList();
  const count = (role: string) => (staff.data ?? []).filter((s) => s.primaryRole === role).length;
  return (
    <>
      <Panel
        title="Staff by role"
        action={
          <Button variant="outline" onClick={() => navigate('/school-admin/directory?tab=staff')}>
            Open staff
          </Button>
        }
      >
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {STAFF_ROLES.map((role) => (
            <li key={role} className="flex min-h-11 items-center justify-between border-b border-hairline">
              <span>{getRoleLabel(role)}</span>
              <strong className="font-semibold tabular-nums">{staff.data ? count(role) : '–'}</strong>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="What a sub admin can be given" sub="Choose these for each sub admin under Students & staff.">
        <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {DEPARTMENT_KEYS.map((dept) => (
            <li key={dept}>
              <p className="font-semibold">{DEPARTMENT_LABELS[dept].label}</p>
              <p className="text-slate-600">{DEPARTMENT_LABELS[dept].description}</p>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}

function ModulesSection() {
  const { hasFeature } = useTenant();
  return (
    <Panel flush title="What is switched on" sub="Your school’s plan decides this. Ask Schoster to change it.">
      {(Object.keys(TENANT_FEATURE_LABELS) as TenantFeatureKey[]).map((key) => (
        <div key={key} className="flex min-h-[60px] items-center justify-between gap-4 border-t border-hairline px-5 py-2.5 sm:px-6">
          <div>
            <p className="font-semibold">{TENANT_FEATURE_LABELS[key].label}</p>
            <p className="text-slate-600">{TENANT_FEATURE_LABELS[key].description}</p>
          </div>
          <Chip tone={hasFeature(key) ? 'blue' : 'grey'}>{hasFeature(key) ? 'On' : 'Off'}</Chip>
        </div>
      ))}
    </Panel>
  );
}

function PreferencesSection() {
  const [compact, setCompact] = useState(isCompactDensity);
  return (
    <Panel title="Display & help">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <div>
          <p className="font-semibold">Smaller rows in tables</p>
          <p className="text-slate-600">Fits more on the screen. Saved in this browser only.</p>
        </div>
        <ToggleSwitch
          ariaLabel="Smaller rows in tables"
          checked={compact}
          onCheckedChange={(next) => {
            setCompact(next);
            saveDensity(next);
          }}
        />
      </div>
      <div className="flex min-h-11 items-center justify-between gap-4 border-t border-hairline pt-3.5">
        <div>
          <p className="font-semibold">User guide</p>
          <p className="text-slate-600">Short steps for every screen.</p>
        </div>
        <a
          href="/docs"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 shrink-0 items-center rounded-[10px] border border-slate-300 bg-white px-4 font-semibold text-brand-700 hover:bg-slate-50"
        >
          Open guide
        </a>
      </div>
    </Panel>
  );
}
