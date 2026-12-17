export interface AiPlanView {
  creditAllowance: number;
  creditsUsed: number;
  creditsRemaining: number;
  percentUsed: number;
  contractStart: string;
  contractEnd: string;
  status: 'active' | 'suspended';
  expired: boolean;
}

export interface SchoolUsageClass {
  classId: string;
  className: string;
  aiEnabled: boolean;
  questions: number;
  askingStudents: number;
  credits: number;
  topTopics: string[];
}

/** School admin view. Credits are shown; costs and prices are never sent to the school. */
export interface SchoolAiUsageView {
  since: string;
  plan: AiPlanView | null;
  totals: { questions: number; credits: number; askingStudents: number };
  classes: SchoolUsageClass[];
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
  since: string;
  students: TeacherStudentUsage[];
}

export interface AiModelRate {
  model: string;
  kind: 'chat' | 'embedding';
  creditsPerThousandInput: number;
  creditsPerThousandOutput: number;
  pricePerMillionInputInr: number;
  pricePerMillionOutputInr: number;
}

export interface OwnerSchoolAiUsage {
  tenantId: string;
  slug: string;
  name: string;
  status: string;
  plan:
    | (AiPlanView & {
        priceAmountInr: number;
        taxPercent: number;
        priceIncludesTax: boolean;
        netInr: number;
        taxInr: number;
        totalInr: number;
      })
    | null;
  costToDateInr: number;
  requestsToDate: number;
  marginToDateInr: number | null;
}

/** Platform owner view: rates, and every school with its plan, cost to date and margin. */
export interface OwnerAiUsageOverview {
  rates: AiModelRate[];
  schools: OwnerSchoolAiUsage[];
}

export type AiRateInput = Omit<AiModelRate, 'model'>;

export interface AiSchoolPlanInput {
  creditAllowance: number;
  contractStart: string;
  contractEnd: string;
  priceAmountInr: number;
  taxPercent: number;
  priceIncludesTax: boolean;
  status: 'active' | 'suspended';
}

export interface AiSwitchInput {
  enabled: boolean;
  reason?: string | null;
}
