export type AiUsageRange = '7d' | '30d' | '90d' | 'contract';

export interface AiUsageWindow {
  from: string;
  to: string;
  bucket: 'day' | 'month';
}

export interface AiPlanView {
  /** The package the platform owner gave this school. Null for a plan with its own numbers. */
  packageName: string | null;
  creditAllowance: number;
  creditsUsed: number;
  creditsRemaining: number;
  percentUsed: number;
  contractStart: string;
  contractEnd: string;
  status: 'active' | 'suspended';
  expired: boolean;
}

export interface AiTrendPoint {
  date: string;
  questions: number;
  credits: number;
}

export interface AiSubjectUsage {
  subjectId: string;
  subjectName: string;
  questions: number;
  credits: number;
}

export interface AiTopicUsage {
  topic: string;
  subjectName: string;
  questions: number;
  students: number;
}

export interface SchoolUsageClass {
  classId: string;
  className: string;
  aiEnabled: boolean;
  questions: number;
  askingStudents: number;
  credits: number;
  /** This class's part of the yearly allowance, from the contract start. Null without a plan. */
  allowancePercent: number | null;
  /** Credits this class may use in a contract year. Null when it only shares the school's credits. */
  creditLimit: number | null;
  /** Credits used since the contract started, whatever period is shown. */
  contractCredits: number;
  topTopics: string[];
}

/** School admin view. Credits are shown; costs and prices are never sent to the school. */
export interface SchoolAiUsageView {
  window: AiUsageWindow;
  plan: AiPlanView | null;
  forecast: { averagePerDay: number; runsOutOn: string | null } | null;
  /** Questions each student may ask in a day, over all subjects. */
  dailyQuestionLimit: number;
  totals: { questions: number; credits: number; askingStudents: number; unassignedCredits: number };
  trend: AiTrendPoint[];
  classes: SchoolUsageClass[];
  subjects: AiSubjectUsage[];
  topics: AiTopicUsage[];
}

export interface SchoolClassAiUsageView {
  classId: string;
  className: string;
  window: AiUsageWindow;
  totals: { questions: number; credits: number; askingStudents: number; students: number };
  trend: AiTrendPoint[];
  subjects: AiSubjectUsage[];
  topics: AiTopicUsage[];
}

/** Subject teacher view. Questions and topics only, no credits or costs. */
export interface TeacherStudentUsage {
  studentId: string;
  fullName: string;
  rollNumber: string | null;
  className: string;
  questions: number;
  lastAskedAt: string | null;
  topTopics: string[];
  studentAiEnabled: boolean;
  classAiEnabled: boolean;
}

export interface TeacherSubjectAiUsage {
  subjectName: string;
  window: AiUsageWindow;
  /** Every class the teacher teaches this subject in, also while one class is chosen. */
  classes: Array<{ classId: string; className: string }>;
  totals: { questions: number; askingStudents: number; students: number };
  trend: Array<{ date: string; questions: number }>;
  topics: AiTopicUsage[];
  students: TeacherStudentUsage[];
}

export interface TeacherStudentAiUsage {
  studentId: string;
  fullName: string;
  className: string;
  window: AiUsageWindow;
  questions: number;
  trend: Array<{ date: string; questions: number }>;
  topics: AiTopicUsage[];
}

/** Class teacher view: the AI switches for the students of their own class. */
export interface ClassTeacherAiClass {
  classId: string;
  className: string;
  /** The school admin's switch for the whole class. */
  aiEnabled: boolean;
  subjects: Array<{ subjectId: string; subjectName: string }>;
  students: Array<{
    studentId: string;
    fullName: string;
    rollNumber: string | null;
    pausedSubjectIds: string[];
  }>;
}

export interface AiSwitchInput {
  enabled: boolean;
  reason?: string | null;
}
