export interface StudentDashboardDTO {
  profile: {
    fullName: string;
    rollNumber: string;
    admissionNumber: string;
    className: string;
    classTeacherName: string;
  };
  staffDirectory: {
    name: string;
    subject: string;
    role: string;
  }[];
  timetable: {
    period: string;
    time: string;
    subject: string;
    teacher: string;
  }[];
}

export interface StudentHomeworkItem {
  id: string;
  subjectName: string;
  title: string;
  description: string;
  dueDate: string;
  status: 'pending' | 'overdue' | 'submitted';
}

export interface StudentExamProgressItem {
  id: string;
  examTitle: string;
  examType: string;
  subjectName: string;
  marksObtained: number;
  maxMarks: number;
  percentage: number;
  bucket: 'weak' | 'average' | 'high';
  examDate: string;
}

export interface StudentDoubtItem {
  id: string;
  subjectName: string;
  chapter?: string;
  question: string;
  status: 'pending' | 'resolved';
  teacherReply?: string | null;
  createdAt: string;
}

export interface StudentBadgeItem {
  id: string;
  name: string;
  description: string;
  earnedAt?: string;
  tier?: 'gold' | 'silver' | 'bronze';
}

export interface StudentLibraryResponse {
  borrowedBooks: {
    id: string;
    title: string;
    author: string;
    dueDate: string;
    isOverdue?: boolean;
  }[];
  catalog: {
    id: string;
    title: string;
    author: string;
    category: string;
    availableCopies: number;
  }[];
}

export interface AiSmartNoteItem {
  id: string;
  subjectName: string;
  chapterTitle: string;
  recentScore: number;
  tier: 'weak_recovery' | 'hots_advanced' | 'standard';
  keywords: string[];
  shortSummary: string;
  flowchartSteps: string[];
  hotsQuestions?: string[];
}
