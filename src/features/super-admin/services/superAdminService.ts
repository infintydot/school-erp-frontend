import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { TenantFeatures } from '@/shared/types/auth';
import type {
  MaintenanceNoticeInput,
  OnboardSchoolInput,
  UpdateSubscriptionInput,
  UpdateTenantStatusInput,
} from '../schemas/superAdminSchemas';
import type {
  AuditLogEntry,
  HealthReadiness,
  MaintenanceNotice,
  OnboardSchoolResult,
  SchoolTenantSummary,
  SuperAdminOverview,
} from '../types/superAdminTypes';

function extractList<T>(raw: unknown, keys: string[]): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const rec = raw as Record<string, unknown>;
    for (const k of keys) {
      if (Array.isArray(rec[k])) return rec[k] as T[];
    }
  }
  return [];
}

// TODO: wire backend endpoint when global maintenance announcements API is added to openapi.json
let mockMaintenanceNotices: MaintenanceNotice[] = [
  {
    id: 'mnt-1',
    title: 'Scheduled Sunday Backup Window',
    message: 'Automated schema snapshots run Sunday 02:00–02:15 IST with zero expected downtime.',
    severity: 'info',
    createdAt: new Date().toISOString(),
  },
];

export const superAdminService = {
  async getOverview(): Promise<SuperAdminOverview> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.superAdmin.overview, {
      skipTenantHeader: true,
    });
    return {
      totalSchools: Number(raw.totalSchools ?? raw.totalTenants ?? 0),
      activeSchools: Number(raw.activeSchools ?? raw.activeTenants ?? 0),
      suspendedSchools: Number(raw.suspendedSchools ?? raw.suspendedTenants ?? 0),
      totalStudentsAcrossPlatform:
        raw.totalStudents !== undefined ? Number(raw.totalStudents) : undefined,
      monthlyRecurringRevenueMinor: Number(
        raw.monthlyRecurringRevenueMinor ?? raw.mrrMinorUnits ?? 0,
      ),
      overdueCount: Number(raw.overdueCount ?? raw.pastDueCount ?? 0),
    };
  },

  async listTenants(): Promise<SchoolTenantSummary[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.superAdmin.tenants, {
      skipTenantHeader: true,
    });
    return extractList<SchoolTenantSummary>(raw, ['tenants', 'items', 'data']);
  },

  async getTenantDetail(tenantId: string): Promise<SchoolTenantSummary> {
    return apiRequest<SchoolTenantSummary>(API_ENDPOINTS.superAdmin.tenantDetail(tenantId), {
      skipTenantHeader: true,
    });
  },

  async onboardTenant(payload: OnboardSchoolInput): Promise<OnboardSchoolResult> {
    const body: Record<string, unknown> = {
      name: payload.name,
      slug: payload.slug,
      planTier: payload.planTier,
      billingCycle: payload.billingCycle,
      amountMinorUnits: payload.amountMinorUnits,
      adminName: payload.adminName,
      adminEmail: payload.adminEmail,
    };
    if (payload.adminPassword && payload.adminPassword.trim().length > 0) {
      body.adminPassword = payload.adminPassword;
    }

    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.superAdmin.tenants, {
      method: 'POST',
      body,
      skipTenantHeader: true,
    });

    const tenantObj = (
      raw.tenant && typeof raw.tenant === 'object'
        ? raw.tenant
        : raw.school && typeof raw.school === 'object'
          ? raw.school
          : raw
    ) as SchoolTenantSummary;

    const credContainer = (
      raw.adminCredentials ??
      raw.initialAdmin ??
      raw.admin ??
      raw.credentials ??
      raw.adminAccount ??
      raw
    ) as Record<string, unknown>;

    const emailVal =
      (typeof credContainer.email === 'string' && credContainer.email) ||
      (typeof raw.adminEmail === 'string' && raw.adminEmail) ||
      payload.adminEmail;

    const passVal =
      (typeof credContainer.temporaryPassword === 'string' && credContainer.temporaryPassword) ||
      (typeof credContainer.initialPassword === 'string' && credContainer.initialPassword) ||
      (typeof credContainer.tempPassword === 'string' && credContainer.tempPassword) ||
      (typeof credContainer.password === 'string' && credContainer.password) ||
      (typeof credContainer.generatedPassword === 'string' && credContainer.generatedPassword) ||
      (typeof raw.temporaryPassword === 'string' && raw.temporaryPassword) ||
      (typeof raw.initialPassword === 'string' && raw.initialPassword) ||
      (payload.adminPassword?.trim() ? payload.adminPassword.trim() : undefined);

    return {
      tenant: tenantObj,
      adminCredentials: {
        email: emailVal,
        temporaryPassword: passVal,
        note: typeof credContainer.note === 'string' ? credContainer.note : undefined,
      },
    };
  },

  async updateTenantStatus(tenantId: string, payload: UpdateTenantStatusInput): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.superAdmin.tenantStatus(tenantId), {
      method: 'PATCH',
      body: payload,
      skipTenantHeader: true,
    });
  },

  async updateSubscription(tenantId: string, payload: UpdateSubscriptionInput): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.superAdmin.tenantSubscription(tenantId), {
      method: 'PUT',
      body: {
        ...payload,
        currentPeriodStart: new Date(payload.currentPeriodStart).toISOString(),
        currentPeriodEnd: new Date(payload.currentPeriodEnd).toISOString(),
      },
      skipTenantHeader: true,
    });
  },

  async getTenantFeatures(tenantId: string): Promise<TenantFeatures> {
    const raw = await apiRequest<{ features?: TenantFeatures } | TenantFeatures>(
      API_ENDPOINTS.superAdmin.tenantFeatures(tenantId),
      { skipTenantHeader: true },
    );
    if (
      raw &&
      typeof raw === 'object' &&
      'features' in raw &&
      raw.features &&
      typeof raw.features === 'object'
    ) {
      return raw.features;
    }
    return raw as TenantFeatures;
  },

  async updateTenantFeatures(tenantId: string, features: Record<string, boolean>): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.superAdmin.tenantFeatures(tenantId), {
      method: 'PUT',
      body: { features },
      skipTenantHeader: true,
    });
  },

  async listDueSubscriptions(): Promise<SchoolTenantSummary[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.superAdmin.dueSubscriptions, {
      skipTenantHeader: true,
    });
    return extractList<SchoolTenantSummary>(raw, ['subscriptions', 'tenants', 'items']);
  },

  async enforceOverdue(): Promise<{ suspendedCount?: number }> {
    return apiRequest<{ suspendedCount?: number }>(API_ENDPOINTS.superAdmin.enforceOverdue, {
      method: 'POST',
      body: {},
      skipTenantHeader: true,
    });
  },

  async listAuditLogs(): Promise<AuditLogEntry[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.superAdmin.auditLogs, {
      skipTenantHeader: true,
    });
    return extractList<AuditLogEntry>(raw, ['logs', 'auditLogs', 'items']);
  },

  async getSystemReadiness(): Promise<HealthReadiness> {
    return apiRequest<HealthReadiness>(API_ENDPOINTS.health.ready, {
      skipTenantHeader: true,
    });
  },

  // TODO: wire backend endpoint (e.g. GET /api/v1/super-admin/maintenance-notices)
  async listMaintenanceNotices(): Promise<MaintenanceNotice[]> {
    return Promise.resolve([...mockMaintenanceNotices]);
  },

  // TODO: wire backend endpoint (e.g. POST /api/v1/super-admin/maintenance-notices)
  async createMaintenanceNotice(payload: MaintenanceNoticeInput): Promise<MaintenanceNotice> {
    const next: MaintenanceNotice = {
      id: `mnt-${Date.now()}`,
      ...payload,
      createdAt: new Date().toISOString(),
    };
    mockMaintenanceNotices = [next, ...mockMaintenanceNotices];
    return Promise.resolve(next);
  },
};
