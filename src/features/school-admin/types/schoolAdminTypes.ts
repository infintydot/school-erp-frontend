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

export interface SchoolExamItem {
  id: string;
  academicYearId: string;
  classId: string;
  subjectId: string;
  title: string;
  examType: 'daily' | 'monthly' | 'quarterly' | 'half_yearly' | 'annual';
  examDate: string;
  startTime?: string | null;
  endTime?: string | null;
  roomNumber?: string | null;
  invigilatorStaffId?: string | null;
  instructions?: string | null;
  maxMarks: number;
  chapterTopic?: string | null;
}

export type StaffDocumentType =
  | 'aadhaar'
  | 'pan'
  | 'degree_certificate'
  | 'experience_certificate'
  | 'police_verification'
  | 'other';

export type StaffDocumentStatus = 'uploaded' | 'verified' | 'rejected';

export interface StaffDocumentRef {
  name: string;
  docType: string;
  sizeKb: number;
}

export interface StaffDocumentSummaryItem {
  id: string;
  documentType: StaffDocumentType | string;
  title: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  verificationStatus: StaffDocumentStatus | string;
  createdAt: string;
}

export interface StaffDocumentItem extends StaffDocumentSummaryItem {
  staffId: string;
  documentNumberMasked?: string | null;
  remarks?: string | null;
  uploadedByUserId: string;
  updatedAt: string;
}

export interface PendingStaffUpload {
  file: File;
  documentType: StaffDocumentType;
  title?: string;
}

export interface PresignedDocumentUrlResponse {
  id: string;
  fileName: string;
  contentType: string;
  url: string;
  expiresInSeconds: number;
}

export interface StaffMemberItem {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  phone?: string | null;
  designation: string;
  department?: string | null;
  primaryRole: UserRole;
  secondaryRoles: UserRole[];
  departmentPermissions: string[];
  isActive?: boolean;
  dateOfJoining?: string | null;
  qualification?: string | null;
  temporaryPassword?: string;
  teachingSubject?: string;
  assignedClassTeacherClassId?: string;
  assignedClassTeacherLabel?: string;
  subjectClassIds?: string[];
  subjectClassLabels?: string[];
  aadhaarMasked?: string | null;
  panMasked?: string | null;
  documentsCount?: number;
  documents?: StaffDocumentSummaryItem[];
  uploadWarnings?: string[];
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
  parentEmail?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  aadhaarMasked?: string;
  address?: string | null;
  status?: 'active' | 'graduated' | 'transferred' | 'inactive';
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
  targetAudience: 'all' | 'teachers' | 'staff' | 'students' | 'parents' | 'drivers';
  targetClassId?: string | null;
  expiresAt?: string | null;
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
  category: 'admission' | 'term' | 'uniform' | 'book' | 'transport' | 'previous_due' | 'other';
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
  title?: string;
  category?: string;
  dueAmountMinorUnits: number;
  amountDueMinorUnits?: number;
  amountPaidMinorUnits?: number;
  status?: string;
  dueDate: string;
  reminderCount?: number;
  lastReminderChannel?: string | null;
  lastReminderAt?: string | null;
  ivrStatus?: 'not_sent' | 'answered' | 'no_answer' | 'queued';
  whatsappStatus?: 'not_sent' | 'delivered' | 'link_clicked';
}

export interface FeeReminderLogItem {
  id: string;
  ledgerId: string;
  studentId: string;
  studentName: string;
  parentName: string;
  parentPhone: string;
  feeTitle: string;
  channel: string;
  status: string;
  message: string | null;
  sentByUserId: string | null;
  triggeredAt: string;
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
  daysCount?: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface StaffAttendanceItem {
  id: string;
  staffId: string;
  staffName: string;
  employeeCode: string;
  designation: string;
  attendanceDate: string;
  checkInTime: string | null;
  checkOutTime: string | null;
  workingHours: number | null;
  status: 'present' | 'absent' | 'half_day' | 'late' | 'on_leave';
  remarks: string | null;
}

export interface StaffLeaveBalanceItem {
  staffId: string;
  staffName: string;
  employeeCode: string;
  casualUsed: number;
  casualQuota: number;
  sickUsed: number;
  sickQuota: number;
  earnedUsed: number;
  earnedQuota: number;
  lopDays: number;
}

export interface StaffSalaryStructureItem {
  id: string;
  staffId: string;
  basicMinorUnits: number;
  hraMinorUnits: number;
  allowancesMinorUnits: number;
  pfPercentage: number;
  esiPercentage: number;
  taxMinorUnits: number;
  bankAccountNumber?: string | null;
  bankIfsc?: string | null;
  panNumber?: string | null;
  updatedAt?: string;
}

export interface SchoolHolidayItem {
  id: string;
  name: string;
  holidayDate: string;
  holidayType: 'public' | 'school' | 'optional';
  description?: string | null;
}

export interface PayrollRecord {
  id: string;
  staffId: string;
  staffName?: string;
  payMonth: string;
  workingDays?: number;
  lopDays?: number;
  grossMinorUnits: number;
  lopDeductionMinor: number;
  pfDeductionMinor: number;
  /** ESI, tax and any other deductions, stored by the server as one total. */
  otherDeductionsMinor: number;
  netPayMinorUnits: number;
  status?: 'draft' | 'finalized' | 'paid';
  payslipNumber?: string;
  generatedAt: string;
}

export interface ExpenseItem {
  id: string;
  title: string;
  category: string;
  amountMinorUnits: number;
  incurredOn: string;
  vendorName?: string;
  invoiceRef?: string;
  notes?: string;
}

export interface MonthlyExpenseGroup {
  month: string;
  totalMinorUnits: number;
  count: number;
  byCategory: Array<{
    category: string;
    totalMinorUnits: number;
    count: number;
  }>;
}

export interface ExpensesResponse {
  totalMinorUnits: number;
  items: ExpenseItem[];
  categories: string[];
  monthlySummary: MonthlyExpenseGroup[];
}

export interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  reorderLevel: number;
  unitPriceMinorUnits: number;
  purchaseDate?: string | null;
  isLowStock?: boolean;
  createdAt?: string;
}

export interface MonthlyInventoryGroup {
  month: string;
  totalValueMinorUnits: number;
  totalQuantity: number;
  count: number;
  byCategory: Array<{
    category: string;
    totalValueMinorUnits: number;
    totalQuantity: number;
    count: number;
  }>;
}

export interface InventorySummaryResponse {
  items: InventoryItem[];
  categories: string[];
  monthlySummary: MonthlyInventoryGroup[];
}

export interface TransportRouteItem {
  id: string;
  routeCode?: string;
  routeName: string;
  busNumber: string;
  driverName: string;
  driverPhone: string;
  driverStaffId?: string | null;
  tripStatus?: string;
  stops: string[];
  lastGps?: {
    latitude: number;
    longitude: number;
    speedKmh?: number;
    updatedAt?: string;
  };
}

export interface StudentBusAssignmentItem {
  id: string;
  studentId: string;
  studentName: string;
  admissionNumber: string;
  parentName: string;
  parentPhone: string;
  routeId: string;
  routeCode: string;
  routeName: string;
  pickupStopName: string;
  dropStopName: string;
}

export interface DriverRouteItem {
  route: TransportRouteItem;
  latestPosition: {
    latitude: number;
    longitude: number;
    speedKmh: number;
    heading: number;
    recordedAt: string;
  } | null;
  students: Array<{
    assignmentId: string;
    studentId: string;
    studentName: string;
    admissionNumber: string;
    parentName: string;
    parentPhone: string;
    pickupStopName: string;
    dropStopName: string;
  }>;
}

export interface TeacherAssignmentItem {
  id: string;
  academicYearId: string;
  classId: string;
  subjectId: string;
  staffId: string;
  /** Null means no limit. */
  weeklyPeriods: number | null;
}

export interface AssignTeacherMappingPayload {
  academicYearId: string;
  classId: string;
  subjectId?: string;
  staffId: string;
  roleType: 'CLASS_TEACHER' | 'SUBJECT_TEACHER';
}
