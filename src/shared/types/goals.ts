export type GoalStatus = 'no_target' | 'no_marks' | 'in_progress' | 'achieved';

export interface SectionAccuracy {
  label: string;
  marksPerQuestion: number;
  accuracyPercentage: number;
  /** Points a test would gain if this section reached 80%. */
  liftPoints: number;
}

export interface SubjectGoalAnalysis {
  status: GoalStatus;
  targetPercentage: number | null;
  recentAveragePercentage: number | null;
  recentExamCount: number;
  gapPoints: number | null;
  milestonePercentage: number | null;
  suggestedNextTarget: number | null;
  sections: SectionAccuracy[];
  recoveryPlan: SectionAccuracy[];
  guidance: string[];
}

export interface SubjectGoalItem {
  subjectId: string;
  subjectName: string;
  targetPercentage: number | null;
  setAt: string | null;
  analysis: SubjectGoalAnalysis;
}

export interface GoalsView {
  academicYear: { id: string; name: string } | null;
  subjects: SubjectGoalItem[];
}

export interface SaveGoalResult {
  subject: SubjectGoalItem;
  hint: string | null;
}
