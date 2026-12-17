export interface TeacherExamItem {
  id: string;
  title: string;
  examType: 'daily' | 'monthly' | 'quarterly' | 'half_yearly' | 'annual';
  classId: string;
  subjectId: string;
  maxMarks: number;
  examDate: string;
  /** null = draft, not visible to students and parents. */
  marksPublishedAt?: string | null;
}

export interface ExamSection {
  id: string;
  label: string;
  marksPerQuestion: number;
  questionCount: number;
  maxMarks: number;
}

export interface MarksSheetStudent {
  studentId: string;
  fullName: string;
  rollNumber: string | null;
  mark: {
    marksObtained: number;
    isAbsent: boolean;
    remarks: string | null;
    sectionMarks: { sectionId: string; marksObtained: number }[];
  } | null;
}

export interface ExamMarksSheet {
  exam: {
    id: string;
    title: string;
    examDate: string;
    maxMarks: number;
    className: string;
    subjectName: string;
    marksPublishedAt: string | null;
  };
  canEdit: boolean;
  sections: ExamSection[];
  students: MarksSheetStudent[];
}

export interface DoubtTicketItem {
  id: string;
  studentName: string;
  subjectName: string;
  chapter?: string;
  question: string;
  status: 'pending' | 'resolved';
  teacherReply?: string | null;
  createdAt: string;
}

export interface SyllabusChapterItem {
  id: string;
  classId?: string;
  subjectId?: string;
  subjectName?: string;
  chapterNumber: number;
  title: string;
  targetDate?: string;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface GeneratedQuestionPaper {
  id: string;
  title: string;
  subjectName: string;
  gradeLabel: string;
  difficulty: string;
  totalMarks: number;
  chapters: string;
  sections: {
    heading: string;
    questions: { qNo: number; text: string; marks: number }[];
  }[];
  createdAt: string;
}

export interface ClassAnalyticsSection {
  sectionId: string;
  label: string;
  averagePercentage: number | null;
  studentCount: number;
}

export interface ClassAnalyticsExam {
  examId: string;
  title: string;
  examType: string;
  examDate: string;
  maxMarks: number;
  isDraft: boolean;
  enteredCount: number;
  absentCount: number;
  averagePercentage: number | null;
  buckets: { weak: number; average: number; good: number; high: number };
  sections: ClassAnalyticsSection[];
}

export interface ClassAnalytics {
  classId: string;
  subjectId: string;
  exams: ClassAnalyticsExam[];
}
