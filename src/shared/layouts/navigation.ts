import {
  Activity,
  Award,
  Bell,
  BookOpen,
  Building2,
  Bus,
  CalendarCheck2,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Package,
  Receipt,
  ShieldCheck,
  Sparkles,
  Star,
  ToggleRight,
  TrendingUp,
  UserCheck,
  UserCircle2,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import {
  FEE_BLOCKED_ROLES,
  type TenantFeatureKey,
  type UserRole,
} from '@/shared/types/auth';

export interface NavItem {
  label: string;
  shortLabel?: string;
  to: string;
  icon: LucideIcon;
  feature?: TenantFeatureKey;
  requiresFeeAccess?: boolean;
  mobilePrimary?: boolean;
}

const ROLE_NAV_MAP: Record<UserRole, NavItem[]> = {
  SUPER_ADMIN: [
    { label: 'Platform Overview', to: '/super-admin', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'Schools & Onboarding', to: '/super-admin/tenants', icon: Building2, mobilePrimary: true },
    { label: 'Subscriptions & Billing', to: '/super-admin/subscriptions', icon: CreditCard, mobilePrimary: true },
    { label: 'Audit & Security', to: '/super-admin/audit', icon: ShieldCheck, mobilePrimary: true },
    { label: 'Owner Profile', to: '/profile', icon: UserCircle2 },
  ],
  SCHOOL_ADMIN: [
    { label: 'Master Dashboard', to: '/school-admin', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'Academics & Classes', to: '/school-admin/academics', icon: GraduationCap },
    { label: 'Students & Staff', to: '/school-admin/directory', icon: Users, mobilePrimary: true },
    { label: 'Fees & Reminders', to: '/school-admin/fees', icon: Receipt, requiresFeeAccess: true, mobilePrimary: true },
    { label: 'HR & Payroll', to: '/school-admin/hr', icon: UserCheck },
    { label: 'Expenses & Inventory', to: '/school-admin/operations', icon: Package },
    { label: 'Transport & GPS', to: '/school-admin/transport', icon: Bus, feature: 'bus_tracking' },
    { label: 'Announcements', to: '/school-admin/announcements', icon: Megaphone, mobilePrimary: true },
    { label: 'Admin Profile', to: '/profile', icon: UserCircle2 },
  ],
  CLASS_TEACHER: [
    { label: 'Class Overview', shortLabel: 'Home', to: '/class-teacher', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'My Class', shortLabel: 'My Class', to: '/class-teacher/my-class', icon: GraduationCap, mobilePrimary: true },
    { label: '30s Attendance', shortLabel: 'Attend', to: '/class-teacher/attendance', icon: ClipboardCheck, mobilePrimary: true },
    { label: 'Parent Broadcasts', shortLabel: 'Notes', to: '/class-teacher/broadcasts', icon: MessageSquare },
    { label: '5-Star Behavior', shortLabel: 'Behavior', to: '/class-teacher/behavior', icon: Star },
    { label: 'PTA Scheduler', shortLabel: 'PTA', to: '/class-teacher/pta', icon: CalendarCheck2, mobilePrimary: true },
    { label: 'Teacher Profile', shortLabel: 'Profile', to: '/profile', icon: UserCircle2 },
  ],
  SUBJECT_TEACHER: [
    { label: 'Classes & Exams', shortLabel: 'Exams', to: '/subject-teacher', icon: FileSpreadsheet, mobilePrimary: true },
    { label: 'Marks & Buckets', shortLabel: 'Marks', to: '/subject-teacher/marks', icon: TrendingUp, mobilePrimary: true },
    { label: 'AI Question Paper', shortLabel: 'AI Paper', to: '/subject-teacher/ai-paper', icon: Sparkles, feature: 'ai_question_paper' },
    { label: 'Doubt Queue', shortLabel: 'Doubts', to: '/subject-teacher/doubts', icon: HelpCircle, mobilePrimary: true },
    { label: 'Syllabus Tracker', shortLabel: 'Syllabus', to: '/subject-teacher/syllabus', icon: BookOpen, mobilePrimary: true },
    { label: 'Teacher Profile', shortLabel: 'Profile', to: '/profile', icon: UserCircle2 },
  ],
  STUDENT: [
    { label: 'My Dashboard', shortLabel: 'Home', to: '/student', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'Homework Feed', shortLabel: 'Tasks', to: '/student/homework', icon: FileText, mobilePrimary: true },
    { label: 'Marks & Progress', shortLabel: 'Marks', to: '/student/progress', icon: TrendingUp },
    { label: '★ AI Smart Notes', shortLabel: 'AI Notes', to: '/student/ai-notes', icon: Sparkles, feature: 'ai_smart_notes', mobilePrimary: true },
    { label: 'Ask Doubts', shortLabel: 'Doubts', to: '/student/doubts', icon: HelpCircle, mobilePrimary: true },
    { label: 'Badges & Library', shortLabel: 'Library', to: '/student/library', icon: Award },
    { label: 'My Profile', shortLabel: 'Profile', to: '/profile', icon: UserCircle2 },
  ],
  PARENT: [
    { label: 'Child Snapshot', shortLabel: 'Overview', to: '/parent', icon: LayoutDashboard, mobilePrimary: true },
    { label: 'Fees & Receipts', shortLabel: 'Fees', to: '/parent/fees', icon: Wallet, requiresFeeAccess: true, mobilePrimary: true },
    { label: 'Attendance & Stars', shortLabel: 'Activity', to: '/parent/activity', icon: Activity, mobilePrimary: true },
    { label: 'Notes & PTA', shortLabel: 'PTA', to: '/parent/pta', icon: Bell },
    { label: 'Live Bus Map', shortLabel: 'Bus GPS', to: '/parent/bus', icon: Bus, feature: 'bus_tracking', mobilePrimary: true },
    { label: 'My Profile', shortLabel: 'Profile', to: '/profile', icon: UserCircle2 },
  ],
};

export function getNavItemsForRole(
  role: UserRole,
  hasFeature: (feature: TenantFeatureKey) => boolean,
): NavItem[] {
  const raw = ROLE_NAV_MAP[role] ?? [];
  return raw.filter((item) => {
    if (item.requiresFeeAccess && FEE_BLOCKED_ROLES.has(role)) {
      return false;
    }
    if (item.feature && !hasFeature(item.feature)) {
      return false;
    }
    return true;
  });
}

export const TENANT_FEATURE_LABELS: Record<TenantFeatureKey, { label: string; description: string; icon: LucideIcon }> = {
  ai_smart_notes: {
    label: 'AI Smart Notes',
    description: 'Adaptive keyword flowcharts (<40) and HOTS prep (90+) for students',
    icon: Sparkles,
  },
  ai_question_paper: {
    label: 'AI Question Paper Generator',
    description: 'Automated test generation & reusable teacher question banks',
    icon: FileText,
  },
  ivr_calls: {
    label: 'Auto IVR Voice Calls',
    description: 'Automated recorded voice reminders for overdue student fees',
    icon: Bell,
  },
  whatsapp_alerts: {
    label: 'WhatsApp Fee & Attendance Alerts',
    description: 'Instant parent alerts with direct UPI payment links',
    icon: MessageSquare,
  },
  bus_tracking: {
    label: 'Live GPS Bus Tracking',
    description: 'Real-time route monitoring, pickup ETA & driver contact',
    icon: Bus,
  },
  digital_library: {
    label: 'Digital Library Catalog',
    description: 'Browse school books and track student borrowed return dates',
    icon: BookOpen,
  },
  gamification: {
    label: 'Student Gamification Badges',
    description: 'Punctual & Homework Star achievement system',
    icon: ToggleRight,
  },
};
