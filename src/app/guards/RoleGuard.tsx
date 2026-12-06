import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { getDefaultRouteForRole, type UserRole } from '@/shared/types/auth';

interface RoleGuardProps {
  allowedRoles: readonly UserRole[];
}

export function RoleGuard({ allowedRoles }: RoleGuardProps) {
  const { user, activeRole } = useAuth();

  if (!user || !activeRole) {
    return <Navigate to="/login" replace />;
  }

  const isAllowed =
    allowedRoles.includes(activeRole) && user.effectiveRoles.includes(activeRole);

  if (!isAllowed) {
    return <Navigate to={getDefaultRouteForRole(activeRole)} replace />;
  }

  return <Outlet />;
}
