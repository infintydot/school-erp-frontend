import type { TenantFeatures, TenantStatus } from '@/shared/types/auth';

export interface SuperAdminOverview {
  totalSchools: number;
  activeSchools: number;
  suspendedSchools: number;
  totalStudentsAcrossPlatform?: number;
  monthlyRecurringRevenueMinor: number;
  overdueCount: number;
}

export interface TenantSubscriptionSummary {
  planTier: 'basic' | 'standard' | 'premium';
  billingCycle: 'monthly' | 'yearly';
  status: string;
  amountMinorUnits: number;
  currency: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
}

export interface SchoolTenantSummary {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  schemaName?: string;
  createdAt?: string;
  subscription?: TenantSubscriptionSummary | null;
  features?: TenantFeatures;
}

export interface OnboardSchoolResult {
  tenant: SchoolTenantSummary;
  adminCredentials?: {
    email: string;
    temporaryPassword?: string;
    note?: string;
  };
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actorEmail?: string;
  actorRole?: string;
  tenantSlug?: string | null;
  ipAddress?: string;
  severity?: 'info' | 'warning' | 'critical';
  createdAt: string;
}

export interface HealthReadiness {
  status: string;
  database?: {
    ok: boolean;
    latencyMs?: number;
  };
  timestamp?: string;
}

export interface MaintenanceNotice {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'maintenance' | 'critical';
  createdAt: string;
}
