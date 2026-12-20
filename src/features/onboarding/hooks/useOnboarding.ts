import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { schoolAdminKeys } from '@/features/school-admin/hooks/useSchoolAdmin';
import type { StaffRole } from '@/shared/types/auth';
import type { CreateInviteInput } from '../schemas/onboardingSchemas';
import { onboardingService } from '../services/onboardingService';
import type {
  BulkStaffRowPayload,
  BulkStudentRowPayload,
  InviteTargetType,
  OnboardingRequestStatus,
} from '../types/onboardingTypes';

export const onboardingKeys = {
  invites: ['onboarding', 'invites'] as const,
  requestsRoot: ['onboarding', 'requests'] as const,
  requests: (filters?: {
    targetType?: InviteTargetType;
    status?: OnboardingRequestStatus;
    classId?: string;
  }) => ['onboarding', 'requests', filters ?? {}] as const,
  publicInvite: (code: string, tenantSlug?: string | null) =>
    ['onboarding', 'public-invite', code, tenantSlug ?? 'default'] as const,
};

export function usePublicInvite(code: string | undefined, tenantSlug?: string | null) {
  return useQuery({
    queryKey: onboardingKeys.publicInvite(code ?? '', tenantSlug),
    queryFn: () => onboardingService.getPublicInvite(code!, tenantSlug),
    enabled: Boolean(code),
    retry: false,
  });
}

export function useOnboardingInvites() {
  return useQuery({
    queryKey: onboardingKeys.invites,
    queryFn: () => onboardingService.listInvites(),
  });
}

export function useOnboardingRequests(filters?: {
  targetType?: InviteTargetType;
  status?: OnboardingRequestStatus;
  classId?: string;
}, enabled = true) {
  return useQuery({
    enabled,
    queryKey: onboardingKeys.requests(filters),
    queryFn: () => onboardingService.listRequests(filters),
  });
}

export function useCreateInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateInviteInput) => onboardingService.createInvite(payload),
    onSuccess: () => void qc.invalidateQueries({ queryKey: onboardingKeys.invites }),
  });
}

export function useRevokeInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (inviteId: string) => onboardingService.revokeInvite(inviteId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: onboardingKeys.invites }),
  });
}

export function useDeleteInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (inviteId: string) => onboardingService.deleteInvite(inviteId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: onboardingKeys.invites }),
  });
}

export function useReviewOnboardingRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      payload,
    }: {
      requestId: string;
      payload: {
        decision: 'approved' | 'rejected';
        rejectionReason?: string;
        primaryRole?: StaffRole;
        secondaryRoles?: StaffRole[];
        classId?: string | null;
        rollNumber?: string | null;
      };
    }) => onboardingService.reviewRequest(requestId, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: onboardingKeys.requestsRoot });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staff });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.students });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.dashboard });
    },
  });
}

export function useBulkApproveRequests() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (requestIds: string[]) => onboardingService.bulkApproveRequests(requestIds),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: onboardingKeys.requestsRoot });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staff });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.students });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.dashboard });
    },
  });
}

export function useBulkImportStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (rows: BulkStaffRowPayload[]) => onboardingService.bulkImportStaff(rows),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staff });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.dashboard });
    },
  });
}

export function useBulkImportStudents() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (rows: BulkStudentRowPayload[]) => onboardingService.bulkImportStudents(rows),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.students });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.dashboard });
    },
  });
}
