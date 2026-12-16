import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import {
  getDefaultRouteForRole,
  hasSubAdminDept,
  type DepartmentKey,
  type UserRole,
} from '@/shared/types/auth';

interface RoleGuardProps {
  allowedRoles: readonly UserRole[];
  /** If activeRole is SUB_ADMIN, require at least one of these department keys */
  subAdminDepartments?: readonly DepartmentKey[];
}

export function RoleGuard({ allowedRoles, subAdminDepartments }: RoleGuardProps) {
  const { user, activeRole } = useAuth();

  if (!user || !activeRole) {
    return <Navigate to="/login" replace />;
  }

  const isRoleAllowed =
    allowedRoles.includes(activeRole) && user.effectiveRoles.includes(activeRole);

  if (!isRoleAllowed) {
    return <Navigate to={getDefaultRouteForRole(activeRole)} replace />;
  }

  if (
    activeRole === 'SUB_ADMIN' &&
    subAdminDepartments &&
    subAdminDepartments.length > 0 &&
    !user.effectiveRoles.includes('SCHOOL_ADMIN')
  ) {
    const hasDept = subAdminDepartments.some((d) => hasSubAdminDept(user, d));
    if (!hasDept) {
      return <Navigate to={getDefaultRouteForRole(activeRole)} replace />;
    }
  }

  return <Outlet />;
}
