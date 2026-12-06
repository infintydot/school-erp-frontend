import { Outlet } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useTenant } from '@/app/providers/TenantContext';
import type { TenantFeatureKey } from '@/shared/types/auth';

export function FeatureGuard({
  feature,
  label,
}: {
  feature: TenantFeatureKey;
  label: string;
}) {
  const { hasFeature } = useTenant();

  if (!hasFeature(feature)) {
    return (
      <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600">
          <Lock className="h-5 w-5" />
        </div>
        <h2 className="text-base font-semibold text-slate-900">{label} Is Disabled</h2>
        <p className="mt-1.5 text-sm text-slate-600">
          This module is not enabled on your school&apos;s current SaaS plan. Contact your School
          Admin or Platform Owner to activate it.
        </p>
      </div>
    );
  }

  return <Outlet />;
}
