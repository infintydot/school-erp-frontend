import type { UserRole } from '@/shared/types/auth';

export interface SchoolDashboardSummary {
  totalStudents: number;
  totalStaff: number;
  totalClasses: number;
  attendanceToday: {
    present: number;
    absent: number;
    markedPercentage: number;
  };
  financeSummary: {
    totalCollectedMinor: number;
    pendingDuesMinor: number;
  };
}

export interface AcademicYearItem {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface ClassSectionItem {
  id: string;
  academicYearId: string;
  gradeName: string;
  section: string;
  capacity: number;
  classTeacherStaffId?: string | null;
  classTeacherName?: string | null;
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  department?: string | null;
}

export interface StaffDocumentRef {
  name: string;
  docType: string;
  sizeKb: number;
}

export interface StaffMemberItem {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  designation: string;
  primaryRole: UserRole;
  secondaryRoles: UserRole[];
  temporaryPassword?: string;
  teachingSubject?: string;
  assignedClassTeacherClassId?: string;
  assignedClassTeacherLabel?: string;
  subjectClassIds?: string[];
  subjectClassLabels?: string[];
  aadhaarMasked?: string;
  panMasked?: string;
  documents?: StaffDocumentRef[];
}

export interface StudentDirectoryItem {
  id: string;
  admissionNumber: string;
  rollNumber: string;
  fullName: string;
  bloodGroup?: string | null;
  classId?: string | null;
  className?: string | null;
  parentName?: string | null;
  parentPhone?: string | null;
  dateOfBirth?: string;
  gender?: string;
  aadhaarMasked?: string;
  address?: string;
  documentsChecklist?: string[];
  generatedCredentials?: {
    studentEmail?: string;
    studentPassword?: string;
    parentEmail?: string;
    parentPassword?: string;
  };
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  category: string;
  targetAudience: 'all' | 'teachers' | 'students' | 'parents';
  createdAt: string;
}

export interface FeeOverviewSummary {
  totalCollectedMinor: number;
  totalBilledMinor: number;
  pendingDuesMinor: number;
  defaulterCount: number;
}

export interface FeeStructureItem {
  id: string;
  academicYearId: string;
  category: 'admission' | 'term' | 'uniform' | 'book' | 'previous_due';
  name: string;
  amountMinorUnits: number;
  dueDate: string;
}

export interface FeeDefaulterItem {
  ledgerId: string;
  studentId: string;
  studentName: string;
  admissionNumber?: string;
  className?: string;
  parentName?: string;
  parentPhone?: string;
  dueAmountMinorUnits: number;
  dueDate: string;
  ivrStatus?: 'not_sent' | 'answered' | 'no_answer' | 'queued';
  whatsappStatus?: 'not_sent' | 'delivered' | 'link_clicked';
}

export interface DigitalReceiptDTO {
  receiptNumber: string;
  studentName: string;
  amountMinorUnits: number;
  paymentMethod: string;
  paidAt: string;
  categoryName?: string;
}

export interface HrLeaveItem {
  id: string;
  staffId?: string;
  staffName?: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface PayrollRecord {
  id: string;
  staffId: string;
  staffName?: string;
  payMonth: string;
  grossMinorUnits: number;
  lopDeductionMinor: number;
  pfDeductionMinor: number;
  netPayMinorUnits: number;
  generatedAt: string;
}

export interface ExpenseItem {
  id: string;
  title: string;
  category: string;
  amountMinorUnits: number;
  incurredOn: string;
  notes?: string;
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  reorderLevel: number;
  unitPriceMinorUnits: number;
}

export interface TransportRouteItem {
  id: string;
  routeCode?: string;
  routeName: string;
  busNumber: string;
  driverName: string;
  driverPhone: string;
  stops: string[];
  lastGps?: {
    latitude: number;
    longitude: number;
    speedKmh?: number;
    updatedAt?: string;
  };
}

export interface TeacherAssignmentItem {
  id: string;
  academicYearId: string;
  classId: string;
  subjectId: string;
  staffId: string;
}

export interface AssignTeacherMappingPayload {
  academicYearId: string;
  classId: string;
  subjectId?: string;
  staffId: string;
  roleType: 'CLASS_TEACHER' | 'SUBJECT_TEACHER';
}
