import type { AuthUser, TenantInfo, UserRole } from '@/shared/types/auth';

export interface AuthSessionState {
  user: AuthUser | null;
  activeRole: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface TenantState {
  slug: string | null;
  info: TenantInfo | null;
  isLoading: boolean;
  error: string | null;
}
