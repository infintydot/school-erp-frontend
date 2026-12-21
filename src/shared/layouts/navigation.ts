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
  House,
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
  UserRoundCheck,
  Users,
  Wallet,
  type LucideIcon,
  ShieldCheck,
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
    { label: 'Today', group: 'Overview', to: '/school-admin', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'Timetables', group: 'Academics', to: '/school-admin/academics', icon: GraduationCap },
    { label: 'Cover teachers', shortLabel: 'Covers', group: 'Academics', to: '/school-admin/covers', icon: UserRoundCheck },
    { label: 'Exam timetable', group: 'Academics', to: '/school-admin/exams', icon: ClipboardList },
    { label: 'AI help usage', group: 'Academics', to: '/school-admin/ai-usage', icon: Gauge },
    { label: 'AI safety', group: 'Academics', to: '/school-admin/ai-safety', icon: ShieldCheck },
    { label: 'Homework', group: 'Academics', to: '/subject-teacher/homework', icon: FileText },
    { label: 'Students & staff', group: 'People', to: '/school-admin/directory', icon: Users, mobilePrimary: true },
    { label: 'HR & payroll', group: 'People', to: '/school-admin/hr', icon: UserCheck },
    { label: 'Fees & reminders', group: 'Finance', to: '/school-admin/fees', icon: Receipt, requiresFeeAccess: true, mobilePrimary: true },
    { label: 'Expenses', group: 'Finance', to: '/school-admin/expenses', icon: Wallet },
    { label: 'Inventory', group: 'Finance', to: '/school-admin/inventory', icon: Package },
    { label: 'Transport', group: 'Campus', to: '/school-admin/transport', icon: Bus, feature: 'bus_tracking' },
    { label: 'Announcements', group: 'Campus', to: '/school-admin/announcements', icon: Megaphone, mobilePrimary: true },
    { label: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  SUB_ADMIN: [
    { label: 'Today', group: 'Overview', to: '/school-admin', icon: LayoutDashboard, mobilePrimary: true },
    {
      label: 'Timetables',
      group: 'Academics',
      to: '/school-admin/academics',
      icon: GraduationCap,
      subAdminDepartments: ['academics'],
    },
    {
      label: 'Cover teachers',
      shortLabel: 'Covers',
      group: 'Academics',
      to: '/school-admin/covers',
      icon: UserRoundCheck,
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
      label: 'Exam timetable',
      group: 'Academics',
      to: '/school-admin/exams',
      icon: ClipboardList,
      subAdminDepartments: ['exams'],
    },
    {
      label: 'Students & staff',
      group: 'People',
      to: '/school-admin/directory',
      icon: Users,
      subAdminDepartments: ['directory', 'teachers', 'transport', 'hr'],
      mobilePrimary: true,
    },
    {
      label: 'HR & payroll',
      group: 'People',
      to: '/school-admin/hr',
      icon: UserCheck,
      subAdminDepartments: ['hr'],
    },
    {
      label: 'Fees & reminders',
      group: 'Finance',
      to: '/school-admin/fees',
      icon: Receipt,
      requiresFeeAccess: true,
      subAdminDepartments: ['accounts'],
      mobilePrimary: true,
    },
    {
      label: 'Expenses',
      group: 'Finance',
      to: '/school-admin/expenses',
      icon: Wallet,
      subAdminDepartments: ['expenses', 'accounts'],
    },
    {
      label: 'Inventory',
      group: 'Finance',
      to: '/school-admin/inventory',
      icon: Package,
      subAdminDepartments: ['expenses', 'accounts'],
    },
    {
      label: 'Transport',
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
    { label: 'My leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  HR: [
    { label: 'HR, attendance & payroll', group: 'People', to: '/school-admin/hr', icon: UserCheck, mobilePrimary: true },
    { label: 'Staff directory', group: 'People', to: '/school-admin/directory', icon: Users, mobilePrimary: true },
    { label: 'My leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  ACADEMIC_COORDINATOR: [
    { label: 'Timetables', group: 'Academics', to: '/school-admin/academics', icon: GraduationCap, mobilePrimary: true },
    { label: 'Cover teachers', shortLabel: 'Covers', group: 'Academics', to: '/school-admin/covers', icon: UserRoundCheck },
    { label: 'Exam timetable', group: 'Academics', to: '/school-admin/exams', icon: ClipboardList },
    { label: 'Syllabus', group: 'Academics', to: '/subject-teacher/syllabus', icon: BookOpen, mobilePrimary: true },
    { label: 'Homework', group: 'Academics', to: '/subject-teacher/homework', icon: FileText, mobilePrimary: true },
    { label: 'My leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  EXAM_COORDINATOR: [
    { label: 'School exam timetable', group: 'Examinations', to: '/school-admin/exams', icon: ClipboardList, mobilePrimary: true },
    { label: 'Marks', group: 'Examinations', to: '/subject-teacher/marks', icon: TrendingUp, mobilePrimary: true },
    { label: 'My leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  ACCOUNTS_STAFF: [
    { label: 'Fees & reminders', group: 'Finance', to: '/school-admin/fees', icon: Receipt, requiresFeeAccess: true, mobilePrimary: true },
    { label: 'Expenses', group: 'Finance', to: '/school-admin/expenses', icon: Wallet, mobilePrimary: true },
    { label: 'Inventory', group: 'Finance', to: '/school-admin/inventory', icon: Package, mobilePrimary: true },
    { label: 'My leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  CLASS_TEACHER: [
    { label: 'My class', shortLabel: 'Home', group: 'Classroom', to: '/class-teacher', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'Class timetable', shortLabel: 'Timetable', group: 'Classroom', to: '/class-teacher/timetable', icon: CalendarClock },
    { label: 'Daily attendance', shortLabel: 'Attend', group: 'Classroom', to: '/class-teacher/attendance', icon: ClipboardCheck, mobilePrimary: true },
    { label: 'Marks entry', shortLabel: 'Marks', group: 'Classroom', to: '/subject-teacher/marks', icon: TrendingUp },
    { label: 'Messages to parents', shortLabel: 'Messages', group: 'Engagement', to: '/class-teacher/broadcasts', icon: MessageSquare },
    { label: 'Conduct ratings', shortLabel: 'Conduct', group: 'Engagement', to: '/class-teacher/behavior', icon: Star },
    { label: 'Student AI help', shortLabel: 'AI help', group: 'Engagement', to: '/class-teacher/ai-help', icon: Gauge },
    { label: 'Parent meetings', shortLabel: 'Meetings', group: 'Engagement', to: '/class-teacher/pta', icon: CalendarCheck2, mobilePrimary: true },
    { label: 'My leaves', shortLabel: 'Leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', shortLabel: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  SUPER_ADMIN: [],
  SUBJECT_TEACHER: [
    { label: 'My classes', shortLabel: 'Classes', group: 'Instruction', to: '/subject-teacher', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'Exams', shortLabel: 'Exams', group: 'Instruction', to: '/subject-teacher/exams', icon: FileSpreadsheet },
    { label: 'Homework', shortLabel: 'Homework', group: 'Instruction', to: '/subject-teacher/homework', icon: FileText, mobilePrimary: true },
    { label: 'Marks', shortLabel: 'Marks', group: 'Instruction', to: '/subject-teacher/marks', icon: TrendingUp, mobilePrimary: true },
    { label: 'Question papers', shortLabel: 'Papers', group: 'Instruction', to: '/subject-teacher/ai-paper', icon: Sparkles, feature: 'ai_question_paper' },
    { label: 'Student doubts', shortLabel: 'Doubts', group: 'Support', to: '/subject-teacher/doubts', icon: HelpCircle, mobilePrimary: true },
    { label: 'Syllabus', shortLabel: 'Syllabus', group: 'Support', to: '/subject-teacher/syllabus', icon: BookOpen, mobilePrimary: true },
    { label: 'Notes & doubt insights', shortLabel: 'Notes', group: 'Support', to: '/subject-teacher/knowledge', icon: BookOpenCheck, mobilePrimary: true },
    { label: 'Student AI usage', shortLabel: 'AI Usage', group: 'Support', to: '/subject-teacher/ai-usage', icon: Gauge },
    { label: 'My leaves', shortLabel: 'Leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', shortLabel: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  STUDENT: [
    { label: 'Home', shortLabel: 'Home', group: 'Learning', to: '/student', icon: House, mobilePrimary: true },
    { label: 'Homework', shortLabel: 'Tasks', group: 'Learning', to: '/student/homework', icon: FileText, mobilePrimary: true },
    { label: 'Marks & progress', shortLabel: 'Marks', group: 'Learning', to: '/student/progress', icon: TrendingUp },
    { label: 'My goals', shortLabel: 'Goals', group: 'Learning', to: '/student/goals', icon: Target },
    { label: 'AI notes', shortLabel: 'AI notes', group: 'Study tools', to: '/student/ai-notes', icon: Sparkles, feature: 'ai_smart_notes', mobilePrimary: true },
    { label: 'Ask doubts', shortLabel: 'Doubts', group: 'Study tools', to: '/student/doubts', icon: HelpCircle, mobilePrimary: true },
    { label: 'AI helper', shortLabel: 'AI helper', group: 'Study tools', to: '/student/ai-doubts', icon: MessageSquare, mobilePrimary: true },
    { label: 'Badges & library', shortLabel: 'Library', group: 'Study tools', to: '/student/library', icon: Award },
    { label: 'Settings', shortLabel: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  PARENT: [
    { label: 'Student overview', shortLabel: 'Overview', group: 'Family portal', to: '/parent', icon: House, mobilePrimary: true },
    { label: 'Fees & receipts', shortLabel: 'Fees', group: 'Family portal', to: '/parent/fees', icon: Wallet, requiresFeeAccess: true, mobilePrimary: true },
    { label: 'Attendance & conduct', shortLabel: 'Activity', group: 'Family portal', to: '/parent/activity', icon: Activity, mobilePrimary: true },
    { label: 'Notes & meetings', shortLabel: 'Meetings', group: 'Communication', to: '/parent/pta', icon: Bell },
    { label: 'AI helper', shortLabel: 'AI helper', group: 'Family portal', to: '/parent/ai-helper', icon: ShieldCheck },
    { label: 'Live bus', shortLabel: 'Bus', group: 'Campus', to: '/parent/bus', icon: Bus, feature: 'bus_tracking', mobilePrimary: true },
    { label: 'Settings', shortLabel: 'Settings', group: 'Account', to: '/settings', icon: Settings },
  ],
  VAN_DRIVER: [
    { label: 'My route', shortLabel: 'Route', group: 'Transport', to: '/van-driver', icon: Bus, mobilePrimary: true },
    { label: 'Notices', group: 'Transport', to: '/van-driver/notices', icon: Megaphone, mobilePrimary: true },
    { label: 'My leaves', shortLabel: 'Leaves', group: 'Account', to: '/staff/leaves', icon: CalendarDays },
    { label: 'Settings', shortLabel: 'Settings', group: 'Account', to: '/settings', icon: Settings },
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
    label: 'AI notes for students',
    description: 'Short revision notes',
    icon: Sparkles,
  },
  ai_question_paper: {
    label: 'Question papers',
    description: 'Teachers write and print question papers',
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
