export interface TeacherExamItem {
  id: string;
  title: string;
  examType: 'daily' | 'monthly' | 'quarterly' | 'half_yearly';
  classId: string;
  subjectId: string;
  maxMarks: number;
  examDate: string;
}

export interface BucketedStudent {
  studentId: string;
  studentName: string;
  rollNumber?: string;
  marksObtained: number;
  percentage?: number;
}

export interface ExamBucketingResponse {
  examId: string;
  averageMarks?: number;
  weak: BucketedStudent[];
  average: BucketedStudent[];
  high: BucketedStudent[];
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
