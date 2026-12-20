export const USER_ROLES = [
  'SUPER_ADMIN',
  'SCHOOL_ADMIN',
  'SUB_ADMIN',
  'HR',
  'ACADEMIC_COORDINATOR',
  'EXAM_COORDINATOR',
  'ACCOUNTS_STAFF',
  'CLASS_TEACHER',
  'SUBJECT_TEACHER',
  'STUDENT',
  'PARENT',
  'VAN_DRIVER',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const STAFF_ROLES = [
  'SCHOOL_ADMIN',
  'SUB_ADMIN',
  'HR',
  'ACADEMIC_COORDINATOR',
  'EXAM_COORDINATOR',
  'ACCOUNTS_STAFF',
  'CLASS_TEACHER',
  'SUBJECT_TEACHER',
  'VAN_DRIVER',
] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

/** Extra roles that an authorized admin can switch on for a teacher. */
export const COORDINATOR_ROLES = ['EXAM_COORDINATOR', 'ACADEMIC_COORDINATOR'] as const;
export type CoordinatorRole = (typeof COORDINATOR_ROLES)[number];

export const DEPARTMENT_KEYS = [
  'accounts',
  'transport',
  'teachers',
  'academics',
  'exams',
  'hr',
  'expenses',
  'announcements',
  'directory',
] as const;

export type DepartmentKey = (typeof DEPARTMENT_KEYS)[number];

export const DEPARTMENT_LABELS: Record<DepartmentKey, { label: string; description: string }> = {
  accounts: {
    label: 'Accounts & Fees',
    description: 'Fee management, student dues, offline payments, and parent reminder messages/calls',
  },
  transport: {
    label: 'Van Drivers & Transport',
    description: 'Manage van drivers, bus/van routes, student transport assignments, and GPS tracking',
  },
  teachers: {
    label: 'Teachers & Staff',
    description: 'Manage Class Teachers, Subject Teachers, staff profiles, and class/subject mappings',
  },
  academics: {
    label: 'Academics & Timetables',
    description: 'Academic years, classes, subjects, syllabus, and class timetables',
  },
  exams: {
    label: 'Exams & Exam Timetables',
    description: 'Create and manage school-wide exams, schedules, rooms, and marks overview',
  },
  hr: {
    label: 'HR & Payroll',
    description: 'Staff in/out attendance, leaves, leave balances, salary structures, holidays & payroll',
  },
  expenses: {
    label: 'Expenses & Inventory',
    description: 'Record monthly expenses & inventory stock with dynamic categories',
  },
  announcements: {
    label: 'Announcements & Circulars',
    description: 'Publish and manage school-wide or targeted circulars',
  },
  directory: {
    label: 'Students & Admissions',
    description: 'Student admissions, directory profiles, and onboarding approvals',
  },
};

export const ALL_PERMISSIONS = [
  'school:dashboard:read',
  'school:master:manage',
  'school:academics:manage',
  'school:teachers:manage',
  'staff:roles:manage',
  'school:students:manage',
  'school:hr:manage',
  'school:expenses:manage',
  'school:inventory:manage',
  'school:transport:manage',
  'school:announcements:manage',
  'timetable:manage',
  'exams:manage',
  'fees:manage',
  'fees:reminders:manage',
  'fees:pay_own_child',
  'fees:read_own_child',
  'class:roster:read',
  'attendance:mark',
  'attendance:read',
  'behavior:rate',
  'parent_broadcast:send',
  'pta:manage',
  'marks:enter',
  'marks:read',
  'bucketing:read',
  'ai_paper:generate',
  'doubts:resolve',
  'syllabus:manage',
  'homework:read',
  'homework:submit',
  'doubts:create',
  'ai_notes:read',
  'library:read',
  'pta:book',
  'bus:track_live',
  'transport:driver:self',
] as const;

export type PermissionKey = (typeof ALL_PERMISSIONS)[number];

export const PERMISSION_LABELS: Record<PermissionKey, { label: string; description: string }> = {
  'school:dashboard:read': { label: 'School Dashboard', description: 'View school-wide dashboard overview & KPIs' },
  'school:master:manage': { label: 'School Master Settings', description: 'Manage core school master setup & delete records' },
  'school:academics:manage': { label: 'Academics Management', description: 'Manage academic years, classes & subjects' },
  'school:teachers:manage': { label: 'Teachers & Staff Governance', description: 'Add/manage teachers, staff & subject mappings' },
  'staff:roles:manage': { label: 'Manage Teacher Roles', description: 'Switch coordinator roles on and off. Also needs Teachers & Staff.' },
  'school:students:manage': { label: 'Students & Admissions', description: 'Admit, edit & manage student profiles' },
  'school:hr:manage': { label: 'HR & Payroll Management', description: 'Manage staff attendance, leaves, salary & payroll' },
  'school:expenses:manage': { label: 'Expenses Management', description: 'Record & manage school expenses' },
  'school:inventory:manage': { label: 'Inventory Management', description: 'Manage school inventory & stock' },
  'school:transport:manage': { label: 'Transport & Routes', description: 'Manage vans, drivers, routes & assignments' },
  'school:announcements:manage': { label: 'Announcements & Circulars', description: 'Publish & delete school circulars' },
  'timetable:manage': { label: 'Class Timetable Management', description: 'Create & update weekly class timetables' },
  'exams:manage': { label: 'Exam Timetable & Setup', description: 'Schedule school exams, rooms & invigilators' },
  'fees:manage': { label: 'Fee Structure & Collection', description: 'Manage student fees, dues & offline payments' },
  'fees:reminders:manage': { label: 'Fee Reminders (IVR/WhatsApp)', description: 'Send fee reminders & alerts to parents' },
  'fees:pay_own_child': { label: 'Pay Child Fees', description: 'Parent fee payment access' },
  'fees:read_own_child': { label: 'View Child Fees', description: 'Read own child fee ledger & receipts' },
  'class:roster:read': { label: 'View Class & Staff Roster', description: 'Read student rosters & staff directory' },
  'attendance:mark': { label: 'Mark Student Attendance', description: 'Mark daily student attendance' },
  'attendance:read': { label: 'View Attendance Records', description: 'Read student attendance history' },
  'behavior:rate': { label: 'Student Behavior Ratings', description: 'Rate & review student conduct' },
  'parent_broadcast:send': { label: 'Parent Broadcast Notes', description: 'Send class notes/broadcasts to parents' },
  'pta:manage': { label: 'Manage PTA Meetings', description: 'Approve & schedule parent-teacher meetings' },
  'marks:enter': { label: 'Enter Exam Marks', description: 'Submit & update student exam scores' },
  'marks:read': { label: 'View Exam Marks', description: 'View student marks & results' },
  'bucketing:read': { label: 'Performance Bucketing', description: 'View student grade/performance buckets' },
  'ai_paper:generate': { label: 'AI Question Paper Generator', description: 'Generate AI question papers & banks' },
  'doubts:resolve': { label: 'Resolve Student Doubts', description: 'Answer & resolve student questions' },
  'syllabus:manage': { label: 'Syllabus Tracker', description: 'Create & track syllabus completion' },
  'homework:read': { label: 'View Homework Feed', description: 'Read assigned class homework' },
  'homework:submit': { label: 'Submit Homework', description: 'Submit student homework' },
  'doubts:create': { label: 'Ask Doubts', description: 'Post academic doubts to teachers' },
  'ai_notes:read': { label: 'AI Smart Notes', description: 'Access AI study notes' },
  'library:read': { label: 'Digital Library & Badges', description: 'Access digital library resources' },
  'pta:book': { label: 'Book PTA Slots', description: 'Book parent-teacher meeting slots' },
  'bus:track_live': { label: 'Live Bus GPS Tracking', description: 'View live transport tracking map' },
  'transport:driver:self': { label: 'Driver Route Manifest', description: 'Manage assigned van route & stops' },
};

export interface RolePermissionGroup {
  groupKey: string;
  roleLabel: string;
  permissions: readonly PermissionKey[];
}

export const ROLE_PERMISSION_GROUPS: readonly RolePermissionGroup[] = [
  {
    groupKey: 'school_admin',
    roleLabel: 'School Admin & Core Governance',
    permissions: [
      'school:dashboard:read',
      'school:master:manage',
      'school:teachers:manage',
      'staff:roles:manage',
      'school:students:manage',
      'school:announcements:manage',
      'class:roster:read',
    ],
  },
  {
    groupKey: 'academic_coordinator',
    roleLabel: 'Academic Coordinator',
    permissions: [
      'school:academics:manage',
      'timetable:manage',
      'syllabus:manage',
      'attendance:read',
      'marks:read',
    ],
  },
  {
    groupKey: 'exam_coordinator',
    roleLabel: 'Exam Coordinator',
    permissions: ['exams:manage', 'marks:enter', 'marks:read', 'bucketing:read'],
  },
  {
    groupKey: 'accounts_staff',
    roleLabel: 'Accounts & Finance',
    permissions: ['fees:manage', 'fees:reminders:manage', 'school:expenses:manage', 'school:inventory:manage'],
  },
  {
    groupKey: 'hr',
    roleLabel: 'HR & Payroll',
    permissions: ['school:hr:manage'],
  },
  {
    groupKey: 'class_teacher',
    roleLabel: 'Class Teacher',
    permissions: [
      'attendance:mark',
      'attendance:read',
      'behavior:rate',
      'parent_broadcast:send',
      'pta:manage',
      'timetable:manage',
      'marks:enter',
      'marks:read',
      'bucketing:read',
    ],
  },
  {
    groupKey: 'subject_teacher',
    roleLabel: 'Subject Teacher',
    permissions: [
      'marks:enter',
      'marks:read',
      'bucketing:read',
      'ai_paper:generate',
      'doubts:resolve',
      'syllabus:manage',
    ],
  },
  {
    groupKey: 'van_driver',
    roleLabel: 'Transport & Van Driver',
    permissions: ['school:transport:manage', 'bus:track_live', 'transport:driver:self'],
  },
  {
    groupKey: 'student_parent',
    roleLabel: 'Student & Parent Portal',
    permissions: [
      'homework:read',
      'homework:submit',
      'doubts:create',
      'ai_notes:read',
      'library:read',
      'pta:book',
      'fees:read_own_child',
      'fees:pay_own_child',
    ],
  },
];

export const ROLE_PERMISSION_PRESETS: ReadonlyArray<{
  role: UserRole;
  label: string;
  permissions: readonly string[];
}> = [
  {
    role: 'SCHOOL_ADMIN',
    label: 'School Admin (All)',
    permissions: [
      ...DEPARTMENT_KEYS,
      'school:dashboard:read',
      'school:master:manage',
      'school:academics:manage',
      'school:teachers:manage',
      'staff:roles:manage',
      'school:students:manage',
      'school:hr:manage',
      'school:expenses:manage',
      'school:inventory:manage',
      'school:transport:manage',
      'school:announcements:manage',
      'timetable:manage',
      'exams:manage',
      'fees:manage',
      'fees:reminders:manage',
      'class:roster:read',
      'attendance:read',
      'marks:enter',
      'marks:read',
      'bucketing:read',
      'syllabus:manage',
      'bus:track_live',
    ],
  },
  {
    role: 'HR',
    label: 'HR & Payroll',
    permissions: ['hr', 'school:hr:manage', 'class:roster:read'],
  },
  {
    role: 'ACADEMIC_COORDINATOR',
    label: 'Academic Coordinator',
    permissions: [
      'academics',
      'school:academics:manage',
      'timetable:manage',
      'syllabus:manage',
      'class:roster:read',
      'attendance:read',
      'marks:read',
    ],
  },
  {
    role: 'EXAM_COORDINATOR',
    label: 'Exam Coordinator',
    permissions: ['exams', 'exams:manage', 'marks:enter', 'marks:read', 'bucketing:read', 'class:roster:read'],
  },
  {
    role: 'ACCOUNTS_STAFF',
    label: 'Accounts Staff',
    permissions: [
      'accounts',
      'expenses',
      'fees:manage',
      'fees:reminders:manage',
      'school:expenses:manage',
      'school:inventory:manage',
      'class:roster:read',
    ],
  },
  {
    role: 'CLASS_TEACHER',
    label: 'Class Teacher',
    permissions: [
      'class:roster:read',
      'attendance:mark',
      'attendance:read',
      'behavior:rate',
      'parent_broadcast:send',
      'pta:manage',
      'timetable:manage',
      'marks:enter',
      'marks:read',
      'bucketing:read',
    ],
  },
  {
    role: 'SUBJECT_TEACHER',
    label: 'Subject Teacher',
    permissions: [
      'class:roster:read',
      'marks:enter',
      'marks:read',
      'bucketing:read',
      'ai_paper:generate',
      'doubts:resolve',
      'syllabus:manage',
    ],
  },
  {
    role: 'VAN_DRIVER',
    label: 'Van Driver',
    permissions: ['transport:driver:self', 'bus:track_live'],
  },
];

export const DEPARTMENT_PERMISSION_EQUIVALENTS: Record<DepartmentKey, readonly PermissionKey[]> = {
  accounts: ['fees:manage', 'fees:reminders:manage'],
  transport: ['school:transport:manage'],
  teachers: ['school:teachers:manage'],
  academics: ['school:academics:manage', 'timetable:manage'],
  exams: ['exams:manage'],
  hr: ['school:hr:manage'],
  expenses: ['school:expenses:manage', 'school:inventory:manage'],
  announcements: ['school:announcements:manage'],
  directory: ['school:students:manage', 'school:teachers:manage'],
};

/**
 * Strict Bias-Free Fee Isolation:
 * Teachers, Students, Van Drivers, HR, and Academic/Exam Coordinators
 * must NEVER view fee UI, routes, or trigger fee API calls.
 */
export const FEE_BLOCKED_ROLES: ReadonlySet<UserRole> = new Set<UserRole>([
  'CLASS_TEACHER',
  'SUBJECT_TEACHER',
  'STUDENT',
  'VAN_DRIVER',
  'ACADEMIC_COORDINATOR',
  'EXAM_COORDINATOR',
  'HR',
]);

export type TenantStatus = 'active' | 'provisioning' | 'suspended' | 'archived';

export type TenantFeatureKey =
  | 'ai_smart_notes'
  | 'ai_question_paper'
  | 'ivr_calls'
  | 'whatsapp_alerts'
  | 'bus_tracking'
  | 'digital_library'
  | 'gamification';

export type TenantFeatures = Record<TenantFeatureKey, boolean> & Record<string, boolean>;

export interface TenantInfo {
  slug: string;
  name: string;
  logoUrl: string | null;
  timezone: string;
  locale: string;
  status: TenantStatus;
  statusReason?: string | null;
  features: TenantFeatures;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  tenantId: string | null;
  tenantSlug: string | null;
  primaryRole: UserRole;
  secondaryRoles: UserRole[];
  effectiveRoles: UserRole[];
  departmentPermissions: string[];
  permissions: string[];
  avatarUrl?: string | null;
  staffId?: string | null;
  studentId?: string | null;
  assignedClassId?: string | null;
  assignedClassName?: string | null;
}

export function isDepartmentKey(value: unknown): value is DepartmentKey {
  return typeof value === 'string' && (DEPARTMENT_KEYS as readonly string[]).includes(value);
}

export function isPermissionKey(value: unknown): value is PermissionKey {
  return typeof value === 'string' && (ALL_PERMISSIONS as readonly string[]).includes(value);
}

export function isValidSubAdminGrant(value: unknown): value is string {
  return isDepartmentKey(value) || isPermissionKey(value);
}

export function getPermissionGrantLabel(grant: string): string {
  if (isDepartmentKey(grant)) return DEPARTMENT_LABELS[grant].label;
  if (isPermissionKey(grant)) return PERMISSION_LABELS[grant].label;
  return grant;
}

export function getPermissionGrantDescription(grant: string): string {
  if (isDepartmentKey(grant)) return DEPARTMENT_LABELS[grant].description;
  if (isPermissionKey(grant)) return PERMISSION_LABELS[grant].description;
  return 'Custom Sub Admin role permission';
}

export function hasUserPermission(user: AuthUser | null, permission: string): boolean {
  if (!user) return false;
  if (user.effectiveRoles.includes('SCHOOL_ADMIN')) return true;
  return user.permissions.includes(permission) || user.departmentPermissions.includes(permission);
}

/** The server applies the same rule: admins come from the School Admin, coordinators need a permission. */
export function rolesUserMayGive(user: AuthUser | null): StaffRole[] {
  if (user?.effectiveRoles.includes('SCHOOL_ADMIN')) return [...STAFF_ROLES];
  const coordinators = hasUserPermission(user, 'staff:roles:manage');
  return STAFF_ROLES.filter(
    (role) =>
      role !== 'SCHOOL_ADMIN' &&
      role !== 'SUB_ADMIN' &&
      (coordinators || !(COORDINATOR_ROLES as readonly string[]).includes(role)),
  );
}

export function hasSubAdminDept(user: AuthUser | null, dept: DepartmentKey): boolean {
  if (!user) return false;
  if (user.effectiveRoles.includes('SCHOOL_ADMIN')) return true;
  if (!user.effectiveRoles.includes('SUB_ADMIN')) return false;
  if (user.departmentPermissions.includes(dept)) return true;
  const equivalents = DEPARTMENT_PERMISSION_EQUIVALENTS[dept] ?? [];
  return equivalents.some((perm) => user.permissions.includes(perm) || user.departmentPermissions.includes(perm));
}

/**
 * Only School Admin or a Sub Admin who has been granted the matching department
 * can delete important/core records (students, staff, classes, fees, expenses, inventory, routes, payroll, announcements).
 */
export function canDeleteImportant(
  user: AuthUser | null,
  ...depts: DepartmentKey[]
): boolean {
  if (!user) return false;
  if (user.effectiveRoles.includes('SCHOOL_ADMIN')) return true;
  if (user.effectiveRoles.includes('SUB_ADMIN')) {
    return depts.some((d) => hasSubAdminDept(user, d));
  }
  return false;
}

export function isFeeBlockedUser(user: AuthUser | null, activeRole: UserRole | null): boolean {
  if (!user || !activeRole) return true;
  if (FEE_BLOCKED_ROLES.has(activeRole)) return true;
  if (activeRole === 'SUB_ADMIN') {
    return !user.departmentPermissions.includes('accounts') && !user.permissions.includes('fees:manage');
  }
  const hasFeePrivilege =
    user.effectiveRoles.includes('SCHOOL_ADMIN') ||
    user.effectiveRoles.includes('ACCOUNTS_STAFF') ||
    user.effectiveRoles.includes('PARENT') ||
    (user.effectiveRoles.includes('SUB_ADMIN') &&
      (user.departmentPermissions.includes('accounts') || user.permissions.includes('fees:manage')));
  return !hasFeePrivilege;
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'Platform Owner';
    case 'SCHOOL_ADMIN':
      return 'School Admin';
    case 'SUB_ADMIN':
      return 'Sub Admin';
    case 'HR':
      return 'HR & Payroll';
    case 'ACADEMIC_COORDINATOR':
      return 'Academic Coordinator';
    case 'EXAM_COORDINATOR':
      return 'Exam Coordinator';
    case 'ACCOUNTS_STAFF':
      return 'Accounts Staff';
    case 'CLASS_TEACHER':
      return 'Class Teacher';
    case 'SUBJECT_TEACHER':
      return 'Subject Teacher';
    case 'STUDENT':
      return 'Student';
    case 'PARENT':
      return 'Parent';
    case 'VAN_DRIVER':
      return 'Van Driver';
  }
}

export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/settings';
    case 'SCHOOL_ADMIN':
    case 'SUB_ADMIN':
      return '/school-admin';
    case 'HR':
      return '/school-admin/hr';
    case 'ACADEMIC_COORDINATOR':
      return '/school-admin/academics';
    case 'EXAM_COORDINATOR':
      return '/school-admin/exams';
    case 'ACCOUNTS_STAFF':
      return '/school-admin/fees';
    case 'CLASS_TEACHER':
      return '/class-teacher';
    case 'SUBJECT_TEACHER':
      return '/subject-teacher';
    case 'STUDENT':
      return '/student';
    case 'PARENT':
      return '/parent';
    case 'VAN_DRIVER':
      return '/van-driver';
  }
}
