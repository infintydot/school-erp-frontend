import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { StaffRole } from '@/shared/types/auth';
import type {
  CreateInviteInput,
  StaffSelfRegisterInput,
  StudentSelfRegisterInput,
} from '../schemas/onboardingSchemas';
import type {
  BulkStaffImportResult,
  BulkStaffRowPayload,
  BulkStudentRowPayload,
  BulkStudentsImportResult,
  InviteTargetType,
  OnboardingInviteItem,
  OnboardingRequestItem,
  OnboardingRequestStatus,
  PublicInviteInfo,
} from '../types/onboardingTypes';

export const onboardingService = {
  async getPublicInvite(code: string, tenantSlug?: string | null): Promise<PublicInviteInfo> {
    return apiRequest<PublicInviteInfo>(API_ENDPOINTS.onboarding.publicInvite(code), {
      tenantSlug: tenantSlug ?? undefined,
    });
  },

  async registerStaffViaInvite(
    code: string,
    payload: StaffSelfRegisterInput,
    tenantSlug?: string | null,
  ): Promise<OnboardingRequestItem> {
    return apiRequest<OnboardingRequestItem>(API_ENDPOINTS.onboarding.publicRegister(code), {
      method: 'POST',
      tenantSlug: tenantSlug ?? undefined,
      body: {
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone?.trim() || undefined,
        employeeCode: payload.employeeCode?.trim() || undefined,
        designation: payload.designation,
        qualification: payload.qualification?.trim() || undefined,
        teachingSubject: payload.teachingSubject?.trim() || undefined,
        password: payload.password,
      },
    });
  },

  async registerStudentViaInvite(
    code: string,
    payload: StudentSelfRegisterInput,
    tenantSlug?: string | null,
  ): Promise<OnboardingRequestItem> {
    return apiRequest<OnboardingRequestItem>(API_ENDPOINTS.onboarding.publicRegister(code), {
      method: 'POST',
      tenantSlug: tenantSlug ?? undefined,
      body: {
        fullName: payload.fullName,
        admissionNumber: payload.admissionNumber?.trim() || undefined,
        rollNumber: payload.rollNumber?.trim() || undefined,
        dateOfBirth: payload.dateOfBirth || undefined,
        gender: payload.gender,
        bloodGroup: payload.bloodGroup?.trim() || undefined,
        address: payload.address?.trim() || undefined,
        parentName: payload.parentName,
        parentPhone: payload.parentPhone,
        parentEmail: payload.parentEmail,
        parentPassword: payload.parentPassword,
        studentEmail: payload.studentEmail?.trim() || undefined,
        studentPassword: payload.studentPassword?.trim() || undefined,
      },
    });
  },

  async createInvite(payload: CreateInviteInput): Promise<OnboardingInviteItem> {
    return apiRequest<OnboardingInviteItem>(API_ENDPOINTS.onboarding.invites, {
      method: 'POST',
      body: {
        targetType: payload.targetType,
        label: payload.label,
        classId: payload.targetType === 'student' && payload.classId ? payload.classId : null,
        defaultRole: payload.targetType === 'staff' ? payload.defaultRole ?? 'SUBJECT_TEACHER' : null,
        maxUses: payload.maxUses ?? null,
        expiresInDays: payload.expiresInDays,
      },
    });
  },

  async listInvites(): Promise<OnboardingInviteItem[]> {
    return apiRequest<OnboardingInviteItem[]>(API_ENDPOINTS.onboarding.invites);
  },

  async revokeInvite(inviteId: string): Promise<OnboardingInviteItem> {
    return apiRequest<OnboardingInviteItem>(API_ENDPOINTS.onboarding.revokeInvite(inviteId), {
      method: 'PATCH',
      body: {},
    });
  },

  async deleteInvite(inviteId: string): Promise<{ deleted: boolean; id: string }> {
    return apiRequest<{ deleted: boolean; id: string }>(
      API_ENDPOINTS.onboarding.inviteDetail(inviteId),
      { method: 'DELETE' },
    );
  },

  async listRequests(filters?: {
    targetType?: InviteTargetType;
    status?: OnboardingRequestStatus;
    classId?: string;
  }): Promise<OnboardingRequestItem[]> {
    return apiRequest<OnboardingRequestItem[]>(API_ENDPOINTS.onboarding.requests, {
      query: filters,
    });
  },

  async reviewRequest(
    requestId: string,
    payload: {
      decision: 'approved' | 'rejected';
      rejectionReason?: string;
      primaryRole?: StaffRole;
      secondaryRoles?: StaffRole[];
      classId?: string | null;
      rollNumber?: string | null;
    },
  ): Promise<OnboardingRequestItem> {
    return apiRequest<OnboardingRequestItem>(API_ENDPOINTS.onboarding.reviewRequest(requestId), {
      method: 'PATCH',
      body: payload,
    });
  },

  async bulkApproveRequests(
    requestIds: string[],
  ): Promise<{ approvedIds: string[]; failed: Array<{ id: string; message: string }> }> {
    return apiRequest<{ approvedIds: string[]; failed: Array<{ id: string; message: string }> }>(
      API_ENDPOINTS.onboarding.bulkApprove,
      {
        method: 'POST',
        body: { requestIds },
      },
    );
  },

  async bulkImportStaff(rows: BulkStaffRowPayload[]): Promise<BulkStaffImportResult> {
    return apiRequest<BulkStaffImportResult>(API_ENDPOINTS.onboarding.bulkStaff, {
      method: 'POST',
      body: { rows },
    });
  },

  async bulkImportStudents(rows: BulkStudentRowPayload[]): Promise<BulkStudentsImportResult> {
    return apiRequest<BulkStudentsImportResult>(API_ENDPOINTS.onboarding.bulkStudents, {
      method: 'POST',
      body: { rows },
    });
  },
};
