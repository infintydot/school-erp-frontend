import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import {
  isValidSubAdminGrant,
  USER_ROLES,
  type AuthUser,
  type TenantFeatures,
  type TenantInfo,
  type TenantStatus,
  type UserRole,
} from '@/shared/types/auth';

function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);
}

function normalizeAuthUser(raw: unknown): AuthUser {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const userObj = (
    data.user && typeof data.user === 'object' ? data.user : data
  ) as Record<string, unknown>;

  const primaryRole = userObj.primaryRole ?? userObj.role;
  if (!isUserRole(primaryRole)) {
    throw new Error('A school account is required.');
  }

  const secondaryRaw = Array.isArray(userObj.secondaryRoles) ? userObj.secondaryRoles : [];
  const secondaryRoles = secondaryRaw.filter(isUserRole);

  const effectiveRaw = Array.isArray(userObj.effectiveRoles) ? userObj.effectiveRoles : [];
  const effectiveSet = new Set<UserRole>([primaryRole, ...secondaryRoles, ...effectiveRaw.filter(isUserRole)]);

  const deptRaw = Array.isArray(userObj.departmentPermissions)
    ? userObj.departmentPermissions
    : Array.isArray(data.departmentPermissions)
      ? data.departmentPermissions
      : [];
  const departmentPermissions = deptRaw.filter(isValidSubAdminGrant);

  const tenantObj =
    data.tenant && typeof data.tenant === 'object'
      ? (data.tenant as Record<string, unknown>)
      : null;

  return {
    id: String(userObj.id ?? ''),
    email: String(userObj.email ?? ''),
    fullName: String(userObj.fullName ?? userObj.name ?? 'User'),
    tenantId:
      typeof userObj.tenantId === 'string'
        ? userObj.tenantId
        : typeof data.tenantId === 'string'
          ? data.tenantId
          : null,
    tenantSlug:
      typeof userObj.tenantSlug === 'string'
        ? userObj.tenantSlug
        : tenantObj && typeof tenantObj.slug === 'string'
          ? tenantObj.slug
          : null,
    primaryRole,
    secondaryRoles,
    effectiveRoles: Array.from(effectiveSet),
    departmentPermissions,
    permissions: Array.isArray(data.permissions)
      ? data.permissions.map(String)
      : Array.isArray(userObj.permissions)
        ? userObj.permissions.map(String)
        : [],
    avatarUrl: typeof userObj.avatarUrl === 'string' ? userObj.avatarUrl : null,
    staffId: typeof userObj.staffId === 'string' ? userObj.staffId : null,
    studentId: typeof userObj.studentId === 'string' ? userObj.studentId : null,
    assignedClassId: typeof userObj.assignedClassId === 'string' ? userObj.assignedClassId : null,
    assignedClassName: typeof userObj.assignedClassName === 'string' ? userObj.assignedClassName : null,
  };
}

function normalizeTenantInfo(raw: unknown): TenantInfo {
  const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawFeatures = (
    data.features && typeof data.features === 'object' ? data.features : {}
  ) as Record<string, unknown>;

  const features: TenantFeatures = {
    ai_smart_notes: Boolean(rawFeatures.ai_smart_notes ?? true),
    ai_question_paper: Boolean(rawFeatures.ai_question_paper ?? true),
    ivr_calls: Boolean(rawFeatures.ivr_calls ?? true),
    whatsapp_alerts: Boolean(rawFeatures.whatsapp_alerts ?? true),
    bus_tracking: Boolean(rawFeatures.bus_tracking ?? true),
    digital_library: Boolean(rawFeatures.digital_library ?? true),
    gamification: Boolean(rawFeatures.gamification ?? true),
  };

  for (const [k, v] of Object.entries(rawFeatures)) {
    features[k] = Boolean(v);
  }

  const rawStatus = String(data.status ?? 'active').toLowerCase();
  const status: TenantStatus =
    rawStatus === 'provisioning' || rawStatus === 'suspended' || rawStatus === 'archived'
      ? rawStatus
      : 'active';

  return {
    slug: String(data.slug ?? ''),
    name: String(data.name ?? 'School Workspace'),
    logoUrl: typeof data.logoUrl === 'string' ? data.logoUrl : null,
    timezone: String(data.timezone ?? 'Asia/Kolkata'),
    locale: String(data.locale ?? 'en-IN'),
    status,
    statusReason: typeof data.statusReason === 'string' ? data.statusReason : null,
    features,
  };
}

export const authService = {
  async signInWithEmail(payload: {
    email: string;
    password: string;
    tenantSlug?: string | null;
    skipTenantHeader?: boolean;
  }): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.auth.signInEmail, {
      method: 'POST',
      body: { email: payload.email, password: payload.password },
      tenantSlug: payload.tenantSlug ?? null,
      skipTenantHeader: payload.skipTenantHeader,
    });
  },

  async signOut(): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.auth.signOut, {
      method: 'POST',
      body: {},
    });
  },

  async getMe(tenantSlug?: string | null): Promise<AuthUser> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.auth.me, {
      method: 'GET',
      tenantSlug: tenantSlug ?? undefined,
      skipTenantHeader: !tenantSlug,
    });
    return normalizeAuthUser(raw);
  },

  async getTenantInfo(tenantSlug: string): Promise<TenantInfo> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.auth.tenantInfo, {
      method: 'GET',
      tenantSlug,
    });
    return normalizeTenantInfo(raw);
  },
};
