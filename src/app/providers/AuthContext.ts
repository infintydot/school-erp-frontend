import { createContext, useContext } from 'react';
import type { AuthUser, UserRole } from '@/shared/types/auth';

export interface AuthContextValue {
  user: AuthUser | null;
  activeRole: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  switchActiveRole: (role: UserRole) => void;
  refreshSession: (overrideSlug?: string | null) => Promise<AuthUser | null>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
