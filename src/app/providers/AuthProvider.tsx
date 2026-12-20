import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { configureApiClient } from '@/api/client';
import { authService } from '@/features/auth/services/authService';
import { hasExplicitTenantInLocation } from '@/shared/lib/tenant';
import type { AuthUser, UserRole } from '@/shared/types/auth';
import { AuthContext } from './AuthContext';
import { useTenant } from './TenantContext';

/** The role chosen in this tab, so a refresh keeps the page a person with two roles was on. */
const ROLE_KEY = 'erp-active-role';

function startingRole(me: AuthUser): UserRole {
  const saved = sessionStorage.getItem(ROLE_KEY) as UserRole | null;
  return saved && me.effectiveRoles.includes(saved) ? saved : me.primaryRole;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { tenantSlug, setTenantSlug } = useTenant();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [activeRole, setActiveRole] = useState<UserRole | null>(null);
  const [bootstrapped, setBootstrapped] = useState(false);

  const tenantSlugRef = useRef<string | null>(tenantSlug);
  const activeRoleRef = useRef<UserRole | null>(activeRole);

  useEffect(() => {
    tenantSlugRef.current = tenantSlug;
  }, [tenantSlug]);

  useEffect(() => {
    activeRoleRef.current = activeRole;
  }, [activeRole]);

  const handleUnauthorized = useCallback(() => {
    setUser(null);
    setActiveRole(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    configureApiClient({
      getTenantSlug: () => tenantSlugRef.current,
      getActiveRole: () => activeRoleRef.current,
      onUnauthorized: handleUnauthorized,
    });
  }, [handleUnauthorized]);

  const sessionQuery = useQuery({
    queryKey: ['auth-session-bootstrap'],
    queryFn: async () => {
      const explicitInUrl = hasExplicitTenantInLocation();
      if (explicitInUrl && tenantSlugRef.current) {
        try {
          return await authService.getMe(tenantSlugRef.current);
        } catch {
          // Fall back to cookie-based resolution without forced tenant header
        }
      }
      try {
        return await authService.getMe(null);
      } catch {
        if (!explicitInUrl && tenantSlugRef.current) {
          try {
            return await authService.getMe(tenantSlugRef.current);
          } catch {
            return null;
          }
        }
        return null;
      }
    },
    retry: false,
    staleTime: Infinity,
  });

  useEffect(() => {
    if (sessionQuery.isFetched && !bootstrapped) {
      const me = sessionQuery.data ?? null;
      queueMicrotask(() => {
        setUser(me);
        setActiveRole(me ? startingRole(me) : null);
        if (me?.tenantSlug && me.tenantSlug !== tenantSlugRef.current) {
          // Right away, because the page sends its first requests before the effect above runs.
          tenantSlugRef.current = me.tenantSlug;
          setTenantSlug(me.tenantSlug);
        }
        setBootstrapped(true);
      });
    }
  }, [sessionQuery.isFetched, sessionQuery.data, bootstrapped, setTenantSlug]);

  const refreshSession = useCallback(
    async (overrideSlug?: string | null): Promise<AuthUser | null> => {
      try {
        const slugToUse = overrideSlug !== undefined ? overrideSlug : tenantSlugRef.current;
        const me = await authService.getMe(slugToUse);
        setUser(me);
        setActiveRole((prev) =>
          prev && me.effectiveRoles.includes(prev) ? prev : me.primaryRole,
        );
        if (me.tenantSlug && me.tenantSlug !== tenantSlugRef.current) {
          tenantSlugRef.current = me.tenantSlug;
          setTenantSlug(me.tenantSlug);
        } else if (overrideSlug && overrideSlug !== tenantSlugRef.current) {
          tenantSlugRef.current = overrideSlug;
          setTenantSlug(overrideSlug);
        }
        setBootstrapped(true);
        return me;
      } catch {
        setUser(null);
        setActiveRole(null);
        setBootstrapped(true);
        return null;
      }
    },
    [setTenantSlug],
  );

  const switchActiveRole = useCallback(
    (role: UserRole) => {
      if (!user) return;
      if (!user.effectiveRoles.includes(role)) return;
      sessionStorage.setItem(ROLE_KEY, role);
      setActiveRole(role);
    },
    [user],
  );

  const logout = useCallback(async () => {
    try {
      await authService.signOut();
    } catch {
      // Ignore network issues on sign-out and still clear client memory
    } finally {
      sessionStorage.removeItem(ROLE_KEY);
      setUser(null);
      setActiveRole(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const value = useMemo(
    () => ({
      user,
      activeRole,
      isAuthenticated: Boolean(user),
      // Until the session is stored. Otherwise a refresh looks signed out for a moment and loses the page.
      isLoading: !bootstrapped,
      switchActiveRole,
      refreshSession,
      logout,
    }),
    [
      user,
      activeRole,
      bootstrapped,
      switchActiveRole,
      refreshSession,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
