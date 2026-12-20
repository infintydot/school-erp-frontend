import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { CoordinatorRole, StaffRole } from '@/shared/types/auth';
import { schoolAdminKeys } from './useSchoolAdmin';

export interface StaffRoles {
  staffId: string;
  fullName: string;
  primaryRole: StaffRole;
  extraRoles: CoordinatorRole[];
  teaches: Array<{ className: string; subjectName: string }>;
  classTeacherOf: string[];
  /** Why the extra roles cannot be changed, or null when they can. */
  locked: 'no_login' | 'own_roles' | 'other_role' | null;
  history: Array<{ changedAt: string; changedBy: string; added: StaffRole[]; removed: StaffRole[] }>;
}

export function useStaffRoles(staffId: string) {
  return useQuery({
    queryKey: schoolAdminKeys.staffRoles(staffId),
    queryFn: () => apiRequest<StaffRoles>(API_ENDPOINTS.schoolAdmin.staffRoles(staffId)),
  });
}

export function useSetExtraRoles(staffId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (roles: CoordinatorRole[]) =>
      apiRequest(API_ENDPOINTS.schoolAdmin.staffRoles(staffId), { method: 'PUT', body: { roles } }),
    // Also refreshes the roles in the staff list, whose key is the start of this one.
    onSettled: () => queryClient.invalidateQueries({ queryKey: schoolAdminKeys.staff }),
  });
}
