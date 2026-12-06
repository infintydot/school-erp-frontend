export const USER_ROLES = [
  'SUPER_ADMIN',
  'SCHOOL_ADMIN',
  'CLASS_TEACHER',
  'SUBJECT_TEACHER',
  'STUDENT',
  'PARENT',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

/**
 * Strict Bias-Free Fee Isolation:
 * Teachers and Students must NEVER view fee UI, routes, or trigger fee API calls.
 */
export const FEE_BLOCKED_ROLES: ReadonlySet<UserRole> = new Set<UserRole>([
  'CLASS_TEACHER',
  'SUBJECT_TEACHER',
  'STUDENT',
]);

export type TenantStatus = 'active' | 'provisioning' | 'suspended' | 'archived';

export type TenantFeatureKey =
  | 'ai_smart_notes'
  | 'ai_question_paper'
  | 'ivr_calls'
  | 'whatsapp_alerts'
  | 'bus_tracking'
  | 'digital_library'
  | 'gamification';

export type TenantFeatures = Record<TenantFeatureKey, boolean> & Record<string, boolean>;

export interface TenantInfo {
  slug: string;
  name: string;
  logoUrl: string | null;
  timezone: string;
  locale: string;
  status: TenantStatus;
  statusReason?: string | null;
  features: TenantFeatures;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  tenantId: string | null;
  tenantSlug: string | null;
  primaryRole: UserRole;
  secondaryRoles: UserRole[];
  effectiveRoles: UserRole[];
  permissions: string[];
  avatarUrl?: string | null;
  staffId?: string | null;
  studentId?: string | null;
  assignedClassId?: string | null;
}

export function isFeeBlockedUser(user: AuthUser | null, activeRole: UserRole | null): boolean {
  if (!user || !activeRole) return true;
  if (FEE_BLOCKED_ROLES.has(activeRole)) return true;
  const hasFeePrivilege =
    user.effectiveRoles.includes('SCHOOL_ADMIN') || user.effectiveRoles.includes('PARENT');
  return !hasFeePrivilege;
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'Super Admin';
    case 'SCHOOL_ADMIN':
      return 'School Admin';
    case 'CLASS_TEACHER':
      return 'Class Teacher';
    case 'SUBJECT_TEACHER':
      return 'Subject Teacher';
    case 'STUDENT':
      return 'Student';
    case 'PARENT':
      return 'Parent';
  }
}

export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/super-admin';
    case 'SCHOOL_ADMIN':
      return '/school-admin';
    case 'CLASS_TEACHER':
      return '/class-teacher';
    case 'SUBJECT_TEACHER':
      return '/subject-teacher';
    case 'STUDENT':
      return '/student';
    case 'PARENT':
      return '/parent';
  }
}
