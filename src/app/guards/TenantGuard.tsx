import { Outlet } from 'react-router-dom';
import { Archive, Clock, ShieldAlert, LogOut } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';

export function TenantGuard() {
  const { activeRole, logout } = useAuth();
  const { tenantInfo, tenantSlug, error, errorCode } = useTenant();

  // Super Admin operates across tenants (tenantId: null)
  if (activeRole === 'SUPER_ADMIN') {
    return <Outlet />;
  }

  const derivedStatus: 'provisioning' | 'suspended' | 'archived' | null =
    tenantInfo && tenantInfo.status !== 'active'
      ? tenantInfo.status
      : errorCode === 'TENANT_SUSPENDED'
        ? 'suspended'
        : errorCode === 'TENANT_PROVISIONING'
          ? 'provisioning'
          : null;

  if (derivedStatus) {
    const config = {
      provisioning: {
        icon: Clock,
        tone: 'bg-teal-50 text-teal-700',
        title: 'School Workspace Provisioning',
        body:
          error ||
          'Your school database compartment is currently being initialized. Please check back in a few moments.',
      },
      suspended: {
        icon: ShieldAlert,
        tone: 'bg-amber-50 text-amber-700',
        title: 'Workspace Temporarily Suspended',
        body:
          tenantInfo?.statusReason ||
          error ||
          'Access to this school portal is currently paused due to subscription or administrative review. Please contact your school management.',
      },
      archived: {
        icon: Archive,
        tone: 'bg-slate-100 text-slate-700',
        title: 'Workspace Archived',
        body: 'This school workspace has been archived and is no longer active.',
      },
    }[derivedStatus];

    const Icon = config.icon;

    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f8faf8] p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div
            className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full ${config.tone}`}
          >
            <Icon className="h-6 w-6" />
          </div>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            {tenantInfo?.name ?? tenantSlug ?? 'School Workspace'}
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-900">{config.title}</h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{config.body}</p>
          <button
            type="button"
            onClick={() => void logout()}
            className="mt-6 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
