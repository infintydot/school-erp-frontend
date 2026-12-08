export type InviteTargetType = 'staff' | 'student';
export type OnboardingRequestStatus = 'pending' | 'approved' | 'rejected';

export interface PublicInviteInfo {
  code: string;
  targetType: InviteTargetType;
  label: string;
  schoolName: string;
  schoolSlug: string;
  classId: string | null;
  className: string | null;
  defaultRole: string | null;
  expiresAt: string | null;
}

export interface OnboardingInviteItem {
  id: string;
  code: string;
  targetType: InviteTargetType;
  label: string;
  classId: string | null;
  className: string | null;
  defaultRole: string | null;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface OnboardingRequestItem {
  id: string;
  inviteId: string | null;
  targetType: InviteTargetType;
  classId: string | null;
  className: string | null;
  status: OnboardingRequestStatus;
  applicantName: string;
  applicantEmail: string | null;
  payload: Record<string, unknown>;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface BulkStaffRowPayload {
  employeeCode: string;
  fullName: string;
  email: string;
  phone?: string | null;
  designation: string;
  primaryRole: 'SCHOOL_ADMIN' | 'CLASS_TEACHER' | 'SUBJECT_TEACHER';
  secondaryRoles?: ('SCHOOL_ADMIN' | 'CLASS_TEACHER' | 'SUBJECT_TEACHER')[];
  qualification?: string | null;
  createLoginAccount?: boolean;
  initialPassword?: string;
}

export interface BulkStudentRowPayload {
  admissionNumber: string;
  rollNumber?: string | null;
  fullName: string;
  classId?: string | null;
  className?: string;
  dateOfBirth?: string | null;
  gender?: 'male' | 'female' | 'other' | null;
  bloodGroup?: string | null;
  parentName: string;
  parentPhone: string;
  parentEmail?: string | null;
  studentEmail?: string;
  address?: string | null;
  createStudentLogin?: boolean;
  createParentLogin?: boolean;
  studentPassword?: string;
  parentPassword?: string;
}

export interface BulkStaffImportResult {
  total: number;
  createdCount: number;
  failedCount: number;
  created: Array<{
    rowNumber: number;
    employeeCode: string;
    fullName: string;
    email: string;
    temporaryPassword?: string;
  }>;
  errors: Array<{
    rowNumber: number;
    identifier: string;
    message: string;
  }>;
}

export interface BulkStudentsImportResult {
  total: number;
  createdCount: number;
  failedCount: number;
  created: Array<{
    rowNumber: number;
    admissionNumber: string;
    fullName: string;
    credentials: Array<{
      email: string;
      role: string;
      temporaryPassword: string;
    }>;
  }>;
  errors: Array<{
    rowNumber: number;
    identifier: string;
    message: string;
  }>;
}
