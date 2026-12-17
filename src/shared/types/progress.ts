export interface ProgressSection {
  sectionId: string;
  label: string;
  marksObtained: number;
  maxMarks: number;
  percentage: number;
}

/** One exam result, as returned by the student, parent and staff progress endpoints. */
export interface ProgressExam {
  examId: string;
  title: string;
  examType: string;
  examDate: string;
  subjectId: string;
  subjectName: string;
  marksObtained: number;
  maxMarks: number;
  percentage: number;
  bucket: string;
  isAbsent: boolean;
  /** Staff views only: the marks are not published yet. Families never receive drafts. */
  isDraft: boolean;
  sections: ProgressSection[];
}

export interface ProgressResponse {
  overallAveragePercentage: number;
  subjectTrends: Array<{
    subjectId: string;
    subjectName: string;
    examsCount: number;
    averagePercentage: number;
    latestPercentage: number;
    latestBucket: string;
  }>;
  recentExams: ProgressExam[];
}
