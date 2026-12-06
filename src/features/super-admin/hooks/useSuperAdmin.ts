import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { superAdminService } from '../services/superAdminService';
import type {
  MaintenanceNoticeInput,
  OnboardSchoolInput,
  UpdateSubscriptionInput,
  UpdateTenantStatusInput,
} from '../schemas/superAdminSchemas';

export const superAdminKeys = {
  overview: ['super-admin', 'overview'] as const,
  tenants: ['super-admin', 'tenants'] as const,
  tenantDetail: (id: string) => ['super-admin', 'tenant', id] as const,
  tenantFeatures: (id: string) => ['super-admin', 'tenant-features', id] as const,
  dueSubscriptions: ['super-admin', 'due-subscriptions'] as const,
  auditLogs: ['super-admin', 'audit-logs'] as const,
  readiness: ['super-admin', 'health-ready'] as const,
  notices: ['super-admin', 'maintenance-notices'] as const,
};

export function useSuperAdminOverview() {
  return useQuery({
    queryKey: superAdminKeys.overview,
    queryFn: () => superAdminService.getOverview(),
  });
}

export function useTenantsList() {
  return useQuery({
    queryKey: superAdminKeys.tenants,
    queryFn: () => superAdminService.listTenants(),
  });
}

export function useTenantDetail(tenantId: string | null) {
  return useQuery({
    queryKey: superAdminKeys.tenantDetail(tenantId ?? 'none'),
    queryFn: () => superAdminService.getTenantDetail(tenantId!),
    enabled: Boolean(tenantId),
  });
}

export function useTenantFeaturesQuery(tenantId: string | null) {
  return useQuery({
    queryKey: superAdminKeys.tenantFeatures(tenantId ?? 'none'),
    queryFn: () => superAdminService.getTenantFeatures(tenantId!),
    enabled: Boolean(tenantId),
  });
}

export function useOnboardTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: OnboardSchoolInput) => superAdminService.onboardTenant(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: superAdminKeys.tenants });
      void qc.invalidateQueries({ queryKey: superAdminKeys.overview });
    },
  });
}

export function useUpdateTenantStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tenantId, payload }: { tenantId: string; payload: UpdateTenantStatusInput }) =>
      superAdminService.updateTenantStatus(tenantId, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: superAdminKeys.tenants });
      void qc.invalidateQueries({ queryKey: superAdminKeys.overview });
    },
  });
}

export function useUpdateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tenantId, payload }: { tenantId: string; payload: UpdateSubscriptionInput }) =>
      superAdminService.updateSubscription(tenantId, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: superAdminKeys.tenants });
      void qc.invalidateQueries({ queryKey: superAdminKeys.dueSubscriptions });
      void qc.invalidateQueries({ queryKey: superAdminKeys.overview });
    },
  });
}

export function useUpdateTenantFeatures() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ tenantId, features }: { tenantId: string; features: Record<string, boolean> }) =>
      superAdminService.updateTenantFeatures(tenantId, features),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: superAdminKeys.tenantFeatures(vars.tenantId) });
      void qc.invalidateQueries({ queryKey: superAdminKeys.tenants });
    },
  });
}

export function useDueSubscriptions() {
  return useQuery({
    queryKey: superAdminKeys.dueSubscriptions,
    queryFn: () => superAdminService.listDueSubscriptions(),
  });
}

export function useEnforceOverdue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => superAdminService.enforceOverdue(),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: superAdminKeys.tenants });
      void qc.invalidateQueries({ queryKey: superAdminKeys.dueSubscriptions });
      void qc.invalidateQueries({ queryKey: superAdminKeys.overview });
    },
  });
}

export function useAuditLogs() {
  return useQuery({
    queryKey: superAdminKeys.auditLogs,
    queryFn: () => superAdminService.listAuditLogs(),
  });
}

export function useSystemReadiness() {
  return useQuery({
    queryKey: superAdminKeys.readiness,
    queryFn: () => superAdminService.getSystemReadiness(),
    refetchInterval: 30_000,
  });
}

export function useMaintenanceNotices() {
  return useQuery({
    queryKey: superAdminKeys.notices,
    queryFn: () => superAdminService.listMaintenanceNotices(),
  });
}

export function useCreateMaintenanceNotice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: MaintenanceNoticeInput) => superAdminService.createMaintenanceNotice(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: superAdminKeys.notices });
    },
  });
}
