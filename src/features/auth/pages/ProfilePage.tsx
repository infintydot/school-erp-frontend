import { useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Building2,
  GraduationCap,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { TENANT_FEATURE_LABELS } from '@/shared/layouts/navigation';
import { getInitials } from '@/shared/lib/formatters';
import {
  FEE_BLOCKED_ROLES,
  getDefaultRouteForRole,
  getRoleLabel,
  type TenantFeatureKey,
  type UserRole,
} from '@/shared/types/auth';

export function ProfilePage() {
  const { user, activeRole, switchActiveRole, logout } = useAuth();
  const { tenantInfo, tenantSlug, hasFeature } = useTenant();
  const navigate = useNavigate();

  if (!user || !activeRole) return null;

  const isFeeBlocked = FEE_BLOCKED_ROLES.has(activeRole);
  const isTeacher = activeRole === 'CLASS_TEACHER' || activeRole === 'SUBJECT_TEACHER';

  const handleSwitchRole = (role: UserRole) => {
    switchActiveRole(role);
    navigate(getDefaultRouteForRole(role));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Account & Role Profile"
        subtitle="Zero-leak authenticated session details, active school workspace, and role permissions."
        badge={<Badge tone="teal">{getRoleLabel(activeRole)}</Badge>}
        actions={
          <Button
            variant="outline"
            onClick={async () => {
              await logout();
              navigate('/login', { replace: true });
            }}
          >
            <LogOut className="h-4 w-4 text-rose-600" />
            Sign Out
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader title="Identity & Active Role" action={<UserCircle2 className="h-4 w-4 text-teal-700" />} />
          <CardContent className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-700 text-lg font-bold text-white shadow-xs">
                {getInitials(user.fullName)}
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">{user.fullName}</h2>
                <p className="flex items-center gap-1.5 text-xs text-slate-600">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  {user.email}
                </p>
              </div>
            </div>

            <div className="grid gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs sm:grid-cols-2">
              <div>
                <p className="text-slate-500">Primary Role</p>
                <p className="mt-0.5 font-semibold text-slate-900">{getRoleLabel(user.primaryRole)}</p>
              </div>
              <div>
                <p className="text-slate-500">Active Portal Mode</p>
                <p className="mt-0.5 font-semibold text-teal-800">{getRoleLabel(activeRole)}</p>
              </div>
              {user.staffId ? (
                <div>
                  <p className="text-slate-500">Staff Profile ID</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-800">{user.staffId}</p>
                </div>
              ) : null}
              {user.assignedClassId ? (
                <div>
                  <p className="text-slate-500">Assigned Class ID</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-800">{user.assignedClassId}</p>
                </div>
              ) : null}
            </div>

            {user.effectiveRoles.length > 1 ? (
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <ArrowLeftRight className="h-3.5 w-3.5 text-teal-700" />
                  Switch Role Workspace (No Re-Login Needed)
                </p>
                <div className="flex flex-wrap gap-2">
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
                </div>
              </div>
            ) : null}

            <div className="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                {isFeeBlocked
                  ? isTeacher
                    ? 'Bias-Free Policy Active: Student & school fee records are strictly isolated and hidden from your teacher account.'
                    : 'Fee modules are strictly hidden for Student accounts.'
                  : 'HttpOnly Secure Cookie Session — zero tokens stored in browser storage.'}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader
            title={activeRole === 'SUPER_ADMIN' ? 'Platform Owner Posture' : 'School Workspace & Modules'}
            action={<Building2 className="h-4 w-4 text-teal-700" />}
          />
          <CardContent className="space-y-4">
            {activeRole === 'SUPER_ADMIN' ? (
              <div className="rounded-xl border border-teal-200/80 bg-teal-50/50 p-4 text-xs leading-relaxed text-teal-950">
                <p className="font-semibold">Global SaaS Owner Account</p>
                <p className="mt-1">
                  You manage cross-tenant school onboarding, schema provisioning, subscription
                  billing, per-school feature toggles, and global security audit logs.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {tenantInfo?.name ?? 'School Workspace'}
                    </p>
                    <p className="font-mono text-xs text-slate-500">
                      Slug: {tenantSlug ?? '—'} • Timezone: {tenantInfo?.timezone ?? 'Asia/Kolkata'}
                    </p>
                  </div>
                  <Badge tone="emerald">
                    <GraduationCap className="h-3 w-3" /> {tenantInfo?.status ?? 'active'}
                  </Badge>
                </div>

                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                    Enabled School Modules
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(TENANT_FEATURE_LABELS) as TenantFeatureKey[]).map((key) => {
                      const enabled = hasFeature(key);
                      return (
                        <Badge key={key} tone={enabled ? 'teal' : 'slate'}>
                          {TENANT_FEATURE_LABELS[key].label}: {enabled ? 'ON' : 'OFF'}
                        </Badge>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
