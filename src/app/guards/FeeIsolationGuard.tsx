import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { getDefaultRouteForRole, isFeeBlockedUser } from '@/shared/types/auth';

/**
 * Hard RBAC boundary enforcing Bias-Free Fee Isolation:
 * CLASS_TEACHER, SUBJECT_TEACHER, and STUDENT can never access fee routes.
 */
export function FeeIsolationGuard() {
  const { user, activeRole } = useAuth();

  if (!user || !activeRole) {
    return <Navigate to="/login" replace />;
  }

  if (isFeeBlockedUser(user, activeRole)) {
    return <Navigate to={getDefaultRouteForRole(activeRole)} replace />;
  }

  return <Outlet />;
}
