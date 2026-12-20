import type { ProgressSection } from '@/shared/types/progress';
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
    /** 1 = Monday .. 7 = Sunday, 0 when unknown. */
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }[];
}

export interface StudentExamProgressItem {
  id: string;
  examTitle: string;
  examType: string;
  subjectName: string;
  marksObtained: number;
  maxMarks: number;
  percentage: number;
  isAbsent: boolean;
  examDate: string;
  subjectId: string;
  bucket: string;
  sections: ProgressSection[];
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
  recentScore: number | null;
  tier: 'weak_recovery' | 'hots_advanced' | 'standard';
  keywords: string[];
  shortSummary: string;
  flowchartSteps: string[];
  hotsQuestions?: string[];
}
