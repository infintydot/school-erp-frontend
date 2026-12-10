import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authService } from '@/features/auth/services/authService';
import { ApiError, getSafeErrorMessage } from '@/api/errors';
import { isSubdomainLocked, resolveInitialTenantSlug } from '@/shared/lib/tenant';
import type { TenantFeatureKey } from '@/shared/types/auth';
import { TenantContext } from './TenantContext';

export function TenantProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [tenantSlug, setTenantSlugState] = useState<string | null>(() => resolveInitialTenantSlug());
  const isSubdomainFixed = useMemo(() => isSubdomainLocked(), []);

  const tenantQuery = useQuery({
    queryKey: ['tenant-info', tenantSlug],
    queryFn: () => authService.getTenantInfo(tenantSlug!),
    enabled: Boolean(tenantSlug),
    retry: false,
  });

  const setTenantSlug = useCallback(
    (nextSlug: string | null) => {
      if (isSubdomainFixed && nextSlug !== null) return;
      const cleaned = nextSlug?.trim().toLowerCase() || null;
      setTenantSlugState((prev) => {
        if (prev !== cleaned) {
          queryClient.removeQueries({
            predicate: (q) =>
              q.queryKey[0] !== 'tenant-info' && q.queryKey[0] !== 'auth-session-bootstrap',
          });
        }
        return cleaned;
      });
    },
    [isSubdomainFixed, queryClient],
  );

  const refetchTenant = useCallback(async () => {
    await tenantQuery.refetch();
  }, [tenantQuery]);

  const tenantInfo = tenantQuery.data ?? null;

  const hasFeature = useCallback(
    (feature: TenantFeatureKey): boolean => {
      if (!tenantInfo) return true;
      return tenantInfo.features[feature] !== false;
    },
    [tenantInfo],
  );

  const error = tenantQuery.error ? getSafeErrorMessage(tenantQuery.error) : null;
  const errorCode =
    tenantQuery.error instanceof ApiError ? tenantQuery.error.code : null;

  const value = useMemo(
    () => ({
      tenantSlug,
      setTenantSlug,
      tenantInfo,
      isLoading: tenantQuery.isLoading,
      error,
      errorCode,
      isSubdomainFixed,
      refetchTenant,
      hasFeature,
    }),
    [
      tenantSlug,
      setTenantSlug,
      tenantInfo,
      tenantQuery.isLoading,
      error,
      errorCode,
      isSubdomainFixed,
      refetchTenant,
      hasFeature,
    ],
  );

  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
}
