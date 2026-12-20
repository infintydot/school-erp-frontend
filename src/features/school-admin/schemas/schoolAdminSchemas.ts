import { z } from 'zod';
import { STAFF_ROLES } from '@/shared/types/auth';

export const createAcademicYearSchema = z.object({
  name: z.string().trim().min(4, 'Academic year name required (e.g. 2026-2027)'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  isCurrent: z.boolean(),
});

export const createClassSchema = z.object({
  academicYearId: z.string().min(1, 'Select an academic year'),
  gradeName: z.string().trim().min(1, 'Grade is required (e.g. LKG, 1, 10, 12)'),
  section: z.string().trim().min(1, 'Section is required (e.g. A)'),
  capacity: z.number().int().min(1, 'Capacity must be at least 1').max(200),
});

export const createSubjectSchema = z.object({
  code: z.string().trim().min(2, 'Subject code is required'),
  name: z.string().trim().min(2, 'Subject name is required'),
  department: z.string().trim().min(2, 'Department is required'),
});

export const BLOOD_GROUP_ENUM = [
  'O+',
  'O-',
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
] as const;

export const SUBJECT_ENUM_OPTIONS = [
  'Mathematics',
  'Science',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Tamil',
  'Hindi',
  'Social Science',
  'History',
  'Geography',
  'Computer Science',
  'Commerce',
  'Accountancy',
  'Economics',
  'General Knowledge',
  'Physical Education',
] as const;

const AADHAAR_REGEX = /^\d{12}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export const createStaffSchema = z
  .object({
    employeeCode: z.string().trim().min(2, 'Employee code is required'),
    fullName: z.string().trim().min(2, 'Full name is required'),
    email: z.string().trim().email('Valid email is required'),
    phone: z.string().trim().optional(),
    designation: z.string().trim().min(2, 'Designation is required'),
    department: z.string().trim().optional(),
    primaryRole: z.enum(STAFF_ROLES),
    departmentPermissions: z.array(z.string()),
    assignedClassTeacherClassId: z.string().optional(),
    secondarySubjectTeacher: z.boolean(),
    teachingSubject: z.string().trim().optional(),
    aadhaarNumber: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || AADHAAR_REGEX.test(val.replace(/\s|-/g, '')),
        'Aadhaar must be exactly 12 digits',
      ),
    panNumber: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || PAN_REGEX.test(val.toUpperCase()),
        'Enter valid 10-character PAN (e.g. ABCDE1234F)',
      ),
    documentType: z.string().trim().optional(),
    password: z
      .string()
      .optional()
      .refine(
        (val) => !val || val.length >= 8,
        'If provided, password must be at least 8 characters',
      ),
  })
  .refine(
    (val) => val.primaryRole !== 'SUB_ADMIN' || val.departmentPermissions.length > 0,
    {
      message: 'Select at least one permission for a Sub Admin',
      path: ['departmentPermissions'],
    },
  );

export const admitStudentSchema = z
  .object({
    admissionNumber: z.string().trim().min(2, 'Admission number is required'),
    rollNumber: z.string().trim().min(1, 'Roll number is required'),
    fullName: z.string().trim().min(2, 'Student full name is required'),
    bloodGroup: z.enum(BLOOD_GROUP_ENUM, { message: 'Select a valid blood group' }),
    dateOfBirth: z.string().optional(),
    gender: z.enum(['male', 'female', 'other']),
    aadhaarNumber: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || AADHAAR_REGEX.test(val.replace(/\s|-/g, '')),
        'Student Aadhaar must be exactly 12 digits',
      ),
    address: z.string().trim().optional(),
    classId: z.string().optional(),
    studentEmail: z
      .string()
      .trim()
      .optional()
      .refine((val) => !val || z.string().email().safeParse(val).success, 'Enter a valid student email'),
    createStudentLogin: z.boolean(),
    studentPassword: z
      .string()
      .optional()
      .refine(
        (val) => !val || val.length >= 8,
        'If provided, student password must be at least 8 characters',
      ),
    parentName: z.string().trim().min(2, 'Parent name is required'),
    parentPhone: z.string().trim().min(8, 'Valid parent phone is required'),
    parentEmail: z.string().trim().email('Valid parent email is required'),
    createParentLogin: z.boolean(),
    parentPassword: z
      .string()
      .optional()
      .refine(
        (val) => !val || val.length >= 8,
        'If provided, parent password must be at least 8 characters',
      ),
  })
  .refine((val) => !val.createStudentLogin || Boolean(val.studentEmail?.trim()), {
    message: 'Student email is required when creating a Student portal login',
    path: ['studentEmail'],
  });

/** Only a name, number and parent are required: older records have gaps, and fixing one must not force the rest. */
export const editStudentSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter the full name'),
  admissionNumber: z.string().trim().min(2, 'Enter the admission number').max(40, 'Use 40 characters or fewer'),
  rollNumber: z.string().trim().max(24, 'Use 24 characters or fewer'),
  classId: z.string(),
  dateOfBirth: z.string().refine((val) => !val || val <= new Date().toISOString().slice(0, 10), 'This date is in the future'),
  gender: z.string(),
  bloodGroup: z.string(),
  address: z.string().trim().max(400, 'Use 400 characters or fewer'),
  status: z.enum(['active', 'graduated', 'transferred', 'inactive']),
  parentName: z.string().trim().min(2, 'Enter the parent name'),
  parentPhone: z.string().trim().min(7, 'Enter a valid phone number').max(20, 'Enter a valid phone number'),
  parentEmail: z
    .string()
    .trim()
    .refine((val) => !val || z.string().email().safeParse(val).success, 'Enter a valid email'),
});

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3, 'Title is required'),
  body: z.string().trim().min(5, 'Circular body is required'),
  category: z.enum(['general', 'exam', 'holiday', 'event', 'urgent']),
  targetAudience: z.enum(['all', 'teachers', 'staff', 'students', 'parents', 'drivers']),
  targetClassId: z.string().optional(),
  expiresAt: z.string().optional(),
});

export const createFeeStructureSchema = z.object({
  academicYearId: z.string().min(1, 'Select academic year'),
  category: z.enum(['admission', 'term', 'uniform', 'book', 'transport', 'previous_due', 'other']),
  name: z.string().trim().min(2, 'Fee structure name is required'),
  amountRupees: z.number().min(1, 'Fee amount must be at least ₹1'),
  dueDate: z.string().min(1, 'Due date is required'),
});

export const assignFeeLedgerSchema = z.object({
  feeStructureId: z.string().min(1, 'Select a fee structure'),
  classId: z.string().optional(),
  studentId: z.string().optional(),
}).refine((val) => Boolean(val.classId || val.studentId), {
  message: 'Provide either a Class or Student ID to assign the fee ledger',
  path: ['classId'],
});

export const offlinePaymentSchema = z.object({
  ledgerId: z.string().min(1, 'Ledger ID is required'),
  amountRupees: z.number().min(1, 'Amount must be positive'),
  paymentMethod: z.enum(['cash', 'cheque', 'upi', 'card', 'netbanking']),
});

export const hrLeaveSchema = z.object({
  staffId: z.string().min(1, 'Select a staff member'),
  leaveType: z.enum(['casual', 'sick', 'earned', 'lop']),
  startDate: z.string().min(1, 'Start date required'),
  endDate: z.string().min(1, 'End date required'),
  reason: z.string().trim().min(3, 'Reason required'),
});

export const generatePayrollSchema = z.object({
  staffId: z.string().min(1, 'Select a staff member'),
  payMonth: z.string().regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM format'),
  grossRupees: z.number().min(1, 'Gross salary required'),
  lopDays: z.number().int().min(0).max(31),
  pfPercentage: z.number().min(0).max(25),
});

export const createExpenseSchema = z.object({
  title: z.string().trim().min(2, 'Expense description must be at least 2 characters'),
  category: z.string().trim().min(2, 'Category is required').max(60),
  amountRupees: z.number().min(1, 'Amount must be at least ₹1'),
  incurredOn: z.string().min(1, 'Date required'),
  vendorName: z.string().trim().optional(),
  invoiceRef: z.string().trim().optional(),
});

export const createInventorySchema = z.object({
  sku: z.string().trim().min(2, 'SKU required'),
  name: z.string().trim().min(2, 'Item name required'),
  category: z.string().trim().min(2, 'Category is required').max(60),
  quantity: z.number().int().min(0),
  reorderLevel: z.number().int().min(0),
  unitPriceRupees: z.number().min(0),
  purchaseDate: z.string().min(1, 'Date required'),
});

export const createRouteSchema = z.object({
  routeCode: z.string().trim().min(2, 'Route code required (e.g. VAN-01)'),
  routeName: z.string().trim().min(2, 'Route name required'),
  busNumber: z.string().trim().min(4, 'Vehicle number must be at least 4 characters'),
  driverStaffId: z.string().optional(),
  driverName: z.string().trim().min(2, 'Driver name required'),
  driverPhone: z.string().trim().min(7, 'Driver phone required'),
  stopsText: z.string().trim().min(3, 'Enter comma-separated pickup stops'),
});

export const gpsPingSchema = z.object({
  routeId: z.string().min(1, 'Select bus route'),
  latitude: z.number('Enter the latitude').min(-90).max(90),
  longitude: z.number('Enter the longitude').min(-180).max(180),
  speedKmh: z.number().min(0).max(140).optional(),
  heading: z.number().min(0).max(360).optional(),
});

export type CreateAcademicYearInput = z.infer<typeof createAcademicYearSchema>;
export type CreateClassInput = z.infer<typeof createClassSchema>;
export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;
export type CreateStaffInput = z.infer<typeof createStaffSchema>;
export type EditStudentInput = z.infer<typeof editStudentSchema>;
export type AdmitStudentInput = z.infer<typeof admitStudentSchema>;
export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type CreateFeeStructureInput = z.infer<typeof createFeeStructureSchema>;
export type AssignFeeLedgerInput = z.infer<typeof assignFeeLedgerSchema>;
export type OfflinePaymentValues = z.infer<typeof offlinePaymentSchema>;
export type HrLeaveInput = z.infer<typeof hrLeaveSchema>;
export type GeneratePayrollInput = z.infer<typeof generatePayrollSchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type CreateInventoryInput = z.infer<typeof createInventorySchema>;
export type CreateRouteInput = z.infer<typeof createRouteSchema>;
export type GpsPingInput = z.infer<typeof gpsPingSchema>;
