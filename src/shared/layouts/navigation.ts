import {
  Activity,
  Award,
  Bell,
  BookOpen,
  BookOpenCheck,
  Bus,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Package,
  Receipt,
  Settings,
  Gauge,
  Sparkles,
  Star,
  ToggleRight,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import {
  DEPARTMENT_PERMISSION_EQUIVALENTS,
  FEE_BLOCKED_ROLES,
  type DepartmentKey,
  type TenantFeatureKey,
  type UserRole,
} from '@/shared/types/auth';

export interface NavItem {
  label: string;
  shortLabel?: string;
  to: string;
  icon: LucideIcon;
  group?: string;
  feature?: TenantFeatureKey;
  requiresFeeAccess?: boolean;
  /** For SUB_ADMIN, item is shown only if user holds at least one of these department keys */
  subAdminDepartments?: DepartmentKey[];
  mobilePrimary?: boolean;
}

export const ROLE_NAV_MAP: Record<UserRole, NavItem[]> = {
  SCHOOL_ADMIN: [
    { label: 'Dashboard', group: 'Overview', to: '/school-admin', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'Academics & Timetables', group: 'Academics', to: '/school-admin/academics', icon: GraduationCap },
    { label: 'Exam Timetable', group: 'Academics', to: '/school-admin/exams', icon: ClipboardList },
    { label: 'AI Help Usage', group: 'Academics', to: '/school-admin/ai-usage', icon: Gauge },
    { label: 'Homework', group: 'Academics', to: '/subject-teacher/homework', icon: FileText },
    { label: 'Students, Staff & Roles', group: 'People & HR', to: '/school-admin/directory', icon: Users, mobilePrimary: true },
    { label: 'HR & Payroll', group: 'People & HR', to: '/school-admin/hr', icon: UserCheck },
    { label: 'Fees & Reminders', group: 'Finance & Ops', to: '/school-admin/fees', icon: Receipt, requiresFeeAccess: true, mobilePrimary: true },
    { label: 'Expenses', group: 'Finance & Ops', to: '/school-admin/expenses', icon: Wallet },
    { label: 'Inventory', group: 'Finance & Ops', to: '/school-admin/inventory', icon: Package },
    { label: 'Transport & Van Drivers', group: 'Campus', to: '/school-admin/transport', icon: Bus, feature: 'bus_tracking' },
    { label: 'Announcements', group: 'Campus', to: '/school-admin/announcements', icon: Megaphone, mobilePrimary: true },
    { label: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  SUB_ADMIN: [
    { label: 'Dashboard', group: 'Overview', to: '/school-admin', icon: LayoutDashboard, mobilePrimary: true },
    {
      label: 'Academics & Timetables',
      group: 'Academics',
      to: '/school-admin/academics',
      icon: GraduationCap,
      subAdminDepartments: ['academics'],
    },
    {
      label: 'Homework',
      group: 'Academics',
      to: '/subject-teacher/homework',
      icon: FileText,
      subAdminDepartments: ['academics'],
    },
    {
      label: 'Exam Timetable',
      group: 'Academics',
      to: '/school-admin/exams',
      icon: ClipboardList,
      subAdminDepartments: ['exams'],
    },
    {
      label: 'Students & Staff',
      group: 'People & HR',
      to: '/school-admin/directory',
      icon: Users,
      subAdminDepartments: ['directory', 'teachers', 'transport', 'hr'],
      mobilePrimary: true,
    },
    {
      label: 'HR & Payroll',
      group: 'People & HR',
      to: '/school-admin/hr',
      icon: UserCheck,
      subAdminDepartments: ['hr'],
    },
    {
      label: 'Fees & Reminders',
      group: 'Finance & Ops',
      to: '/school-admin/fees',
      icon: Receipt,
      requiresFeeAccess: true,
      subAdminDepartments: ['accounts'],
      mobilePrimary: true,
    },
    {
      label: 'Expenses',
      group: 'Finance & Ops',
      to: '/school-admin/expenses',
      icon: Wallet,
      subAdminDepartments: ['expenses', 'accounts'],
    },
    {
      label: 'Inventory',
      group: 'Finance & Ops',
      to: '/school-admin/inventory',
      icon: Package,
      subAdminDepartments: ['expenses', 'accounts'],
    },
    {
      label: 'Transport & Van Drivers',
      group: 'Campus',
      to: '/school-admin/transport',
      icon: Bus,
      feature: 'bus_tracking',
      subAdminDepartments: ['transport'],
    },
    {
      label: 'Announcements',
      group: 'Campus',
      to: '/school-admin/announcements',
      icon: Megaphone,
      subAdminDepartments: ['announcements'],
      mobilePrimary: true,
    },
    { label: 'My Leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  HR: [
    { label: 'HR, Attendance & Payroll', group: 'People & HR', to: '/school-admin/hr', icon: UserCheck, mobilePrimary: true },
    { label: 'Staff Directory', group: 'People & HR', to: '/school-admin/directory', icon: Users, mobilePrimary: true },
    { label: 'My Leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  ACADEMIC_COORDINATOR: [
    { label: 'Academics & Timetables', group: 'Academics', to: '/school-admin/academics', icon: GraduationCap, mobilePrimary: true },
    { label: 'Exam Timetable', group: 'Academics', to: '/school-admin/exams', icon: ClipboardList },
    { label: 'Syllabus Tracker', group: 'Academics', to: '/subject-teacher/syllabus', icon: BookOpen, mobilePrimary: true },
    { label: 'Homework', group: 'Academics', to: '/subject-teacher/homework', icon: FileText, mobilePrimary: true },
    { label: 'My Leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  EXAM_COORDINATOR: [
    { label: 'School Exam Timetable', group: 'Examinations', to: '/school-admin/exams', icon: ClipboardList, mobilePrimary: true },
    { label: 'Marks & Bucketing', group: 'Examinations', to: '/subject-teacher/marks', icon: TrendingUp, mobilePrimary: true },
    { label: 'My Leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  ACCOUNTS_STAFF: [
    { label: 'Fees & Reminders', group: 'Finance & Ops', to: '/school-admin/fees', icon: Receipt, requiresFeeAccess: true, mobilePrimary: true },
    { label: 'Expenses', group: 'Finance & Ops', to: '/school-admin/expenses', icon: Wallet, mobilePrimary: true },
    { label: 'Inventory', group: 'Finance & Ops', to: '/school-admin/inventory', icon: Package, mobilePrimary: true },
    { label: 'My Leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  CLASS_TEACHER: [
    { label: 'Class Hub & Roster', shortLabel: 'Home', group: 'Classroom', to: '/class-teacher', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'Class Timetable', shortLabel: 'Timetable', group: 'Classroom', to: '/class-teacher/timetable', icon: CalendarClock },
    { label: 'Daily Attendance', shortLabel: 'Attend', group: 'Classroom', to: '/class-teacher/attendance', icon: ClipboardCheck, mobilePrimary: true },
    { label: 'Marks Entry', shortLabel: 'Marks', group: 'Classroom', to: '/subject-teacher/marks', icon: TrendingUp },
    { label: 'Parent Broadcasts', shortLabel: 'Notes', group: 'Engagement', to: '/class-teacher/broadcasts', icon: MessageSquare },
    { label: 'Behavior Ratings', shortLabel: 'Behavior', group: 'Engagement', to: '/class-teacher/behavior', icon: Star },
    { label: 'PTA Scheduler', shortLabel: 'PTA', group: 'Engagement', to: '/class-teacher/pta', icon: CalendarCheck2, mobilePrimary: true },
    { label: 'My Leaves', shortLabel: 'Leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', shortLabel: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  SUPER_ADMIN: [
    { label: 'AI Settings', shortLabel: 'AI', group: 'Platform', to: '/platform/ai', icon: Sparkles, mobilePrimary: true },
    { label: 'AI Usage & Plans', shortLabel: 'AI Usage', group: 'Platform', to: '/platform/ai-usage', icon: Gauge },
  ],
  SUBJECT_TEACHER: [
    { label: 'Classes & Exams', shortLabel: 'Exams', group: 'Instruction', to: '/subject-teacher', icon: FileSpreadsheet, mobilePrimary: true },
    { label: 'Homework', shortLabel: 'Homework', group: 'Instruction', to: '/subject-teacher/homework', icon: FileText, mobilePrimary: true },
    { label: 'Marks & Bucketing', shortLabel: 'Marks', group: 'Instruction', to: '/subject-teacher/marks', icon: TrendingUp, mobilePrimary: true },
    { label: 'Question Paper Studio', shortLabel: 'AI Paper', group: 'Instruction', to: '/subject-teacher/ai-paper', icon: Sparkles, feature: 'ai_question_paper' },
    { label: 'Student Doubts', shortLabel: 'Doubts', group: 'Support', to: '/subject-teacher/doubts', icon: HelpCircle, mobilePrimary: true },
    { label: 'Syllabus Tracker', shortLabel: 'Syllabus', group: 'Support', to: '/subject-teacher/syllabus', icon: BookOpen, mobilePrimary: true },
    { label: 'Notes & Doubt Insights', shortLabel: 'Notes', group: 'Support', to: '/subject-teacher/knowledge', icon: BookOpenCheck, mobilePrimary: true },
    { label: 'Student AI Usage', shortLabel: 'AI Usage', group: 'Support', to: '/subject-teacher/ai-usage', icon: Gauge },
    { label: 'My Leaves', shortLabel: 'Leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', shortLabel: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  STUDENT: [
    { label: 'Dashboard', shortLabel: 'Home', group: 'Learning', to: '/student', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'Homework Feed', shortLabel: 'Tasks', group: 'Learning', to: '/student/homework', icon: FileText, mobilePrimary: true },
    { label: 'Marks & Progress', shortLabel: 'Marks', group: 'Learning', to: '/student/progress', icon: TrendingUp },
    { label: 'My Goals', shortLabel: 'Goals', group: 'Learning', to: '/student/goals', icon: Target },
    { label: 'AI Smart Notes', shortLabel: 'AI Notes', group: 'Study Tools', to: '/student/ai-notes', icon: Sparkles, feature: 'ai_smart_notes', mobilePrimary: true },
    { label: 'Ask Doubts', shortLabel: 'Doubts', group: 'Study Tools', to: '/student/doubts', icon: HelpCircle, mobilePrimary: true },
    { label: 'AI Doubt Helper', shortLabel: 'AI Help', group: 'Study Tools', to: '/student/ai-doubts', icon: MessageSquare, mobilePrimary: true },
    { label: 'Badges & Library', shortLabel: 'Library', group: 'Study Tools', to: '/student/library', icon: Award },
    { label: 'Settings', shortLabel: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  PARENT: [
    { label: 'Student Overview', shortLabel: 'Overview', group: 'Family Portal', to: '/parent', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'Fees & Receipts', shortLabel: 'Fees', group: 'Family Portal', to: '/parent/fees', icon: Wallet, requiresFeeAccess: true, mobilePrimary: true },
    { label: 'Attendance & Conduct', shortLabel: 'Activity', group: 'Family Portal', to: '/parent/activity', icon: Activity, mobilePrimary: true },
    { label: 'Notes & PTA', shortLabel: 'PTA', group: 'Communication', to: '/parent/pta', icon: Bell },
    { label: 'Live Bus Tracking', shortLabel: 'Bus GPS', group: 'Campus', to: '/parent/bus', icon: Bus, feature: 'bus_tracking', mobilePrimary: true },
    { label: 'Settings', shortLabel: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  VAN_DRIVER: [
    { label: 'My Route & Manifest', shortLabel: 'Route', group: 'Transport', to: '/van-driver', icon: Bus, mobilePrimary: true },
    { label: 'My Leaves', shortLabel: 'Leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', shortLabel: 'Settings', group: 'Account', to: '/settings', icon: Settings, mobilePrimary: true },
  ],
};

export function getNavItemsForRole(
  role: UserRole,
  hasFeature: (feature: TenantFeatureKey) => boolean,
  departmentPermissions: readonly string[] = [],
): NavItem[] {
  const raw = ROLE_NAV_MAP[role] ?? [];
  return raw.filter((item) => {
    if (item.requiresFeeAccess && FEE_BLOCKED_ROLES.has(role)) {
      return false;
    }
    if (item.feature && !hasFeature(item.feature)) {
      return false;
    }
    if (role === 'SUB_ADMIN' && item.subAdminDepartments && item.subAdminDepartments.length > 0) {
      return item.subAdminDepartments.some(
        (d) =>
          departmentPermissions.includes(d) ||
          (DEPARTMENT_PERMISSION_EQUIVALENTS[d] ?? []).some((perm) =>
            departmentPermissions.includes(perm),
          ),
      );
    }
    return true;
  });
}

export const TENANT_FEATURE_LABELS: Record<TenantFeatureKey, { label: string; description: string; icon: LucideIcon }> = {
  ai_smart_notes: {
    label: 'AI Smart Notes',
    description: 'Adaptive concept summaries and exam prep notes for students',
    icon: Sparkles,
  },
  ai_question_paper: {
    label: 'Question Paper Generator',
    description: 'Automated test generation and reusable teacher question banks',
    icon: FileText,
  },
  ivr_calls: {
    label: 'Automated Voice Reminders',
    description: 'Scheduled voice alerts for pending school fee balances',
    icon: Bell,
  },
  whatsapp_alerts: {
    label: 'WhatsApp Alerts',
    description: 'Instant parent notifications with payment links and updates',
    icon: MessageSquare,
  },
  bus_tracking: {
    label: 'Live Transport Tracking',
    description: 'Route monitoring, trip status updates, and pickup manifests',
    icon: Bus,
  },
  digital_library: {
    label: 'Digital Library Catalog',
    description: 'Browse school books and track issued return dates',
    icon: BookOpen,
  },
  gamification: {
    label: 'Student Achievement Badges',
    description: 'Recognition badges for attendance and homework consistency',
    icon: ToggleRight,
  },
};
