import { createContext, useContext } from 'react';
import type { TenantFeatureKey, TenantInfo } from '@/shared/types/auth';

export interface TenantContextValue {
  tenantSlug: string | null;
  setTenantSlug: (slug: string | null) => void;
  tenantInfo: TenantInfo | null;
  isLoading: boolean;
  error: string | null;
  errorCode: string | null;
  isSubdomainFixed: boolean;
  refetchTenant: () => Promise<void>;
  hasFeature: (feature: TenantFeatureKey) => boolean;
}

export const TenantContext = createContext<TenantContextValue | null>(null);

export function useTenant(): TenantContextValue {
  const ctx = useContext(TenantContext);
  if (!ctx) {
    throw new Error('useTenant must be used within TenantProvider');
  }
  return ctx;
}
