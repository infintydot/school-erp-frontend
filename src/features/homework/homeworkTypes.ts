export type SubmissionStatus = 'submitted' | 'late' | 'reviewed' | 'returned';

export interface HomeworkFile {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export interface HomeworkAttempt {
  attemptNumber: number;
  status: SubmissionStatus;
  isLate: boolean;
  submissionText: string | null;
  attachmentUrl: string | null;
  submittedAt: string;
  teacherFeedback: string | null;
  reviewedAt: string | null;
  files: HomeworkFile[];
}

export interface HomeworkSubmission extends HomeworkAttempt {
  id: string;
  homeworkId: string;
  marksObtained: number | null;
  previousAttempts: HomeworkAttempt[];
}

export interface StudentHomeworkItem {
  id: string;
  subjectName: string;
  title: string;
  description: string;
  attachmentUrl: string | null;
  dueDate: string;
  maxMarks: number | null;
  submissionStatus: 'pending' | SubmissionStatus;
  isOverdue: boolean;
  isLate: boolean;
  submittedAt: string | null;
  marksObtained: number | null;
  teacherFeedback: string | null;
}

export interface StudentHomeworkFeed {
  pendingCount: number;
  overdueCount: number;
  items: StudentHomeworkItem[];
}

export interface HomeworkTarget {
  classId: string;
  gradeName: string;
  section: string;
  subjectId: string;
  subjectName: string;
}

export interface HomeworkSummary extends HomeworkTarget {
  id: string;
  title: string;
  description: string;
  attachmentUrl: string | null;
  dueDate: string;
  maxMarks: number | null;
  createdAt: string;
}

export interface TeacherHomeworkItem extends HomeworkSummary {
  classSize: number;
  submittedCount: number;
  toReviewCount: number;
  reviewedCount: number;
  returnedCount: number;
}

export interface TeacherHomeworkPageResult {
  items: TeacherHomeworkItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface HomeworkRosterRow {
  studentId: string;
  fullName: string;
  rollNumber: string | null;
  submissionId: string | null;
  status: 'missing' | SubmissionStatus;
  isLate: boolean;
  attemptNumber: number | null;
  submittedAt: string | null;
  marksObtained: number | null;
}

export interface TeacherHomeworkDetail {
  homework: HomeworkSummary;
  isPastDue: boolean;
  canReview: boolean;
  students: HomeworkRosterRow[];
}

export interface CreateHomeworkInput {
  classId: string;
  subjectId: string;
  title: string;
  description: string;
  dueDate: string;
  maxMarks: number | null;
}

export interface SubmitHomeworkInput {
  homeworkId: string;
  submissionText: string;
  files: File[];
  keepFileIds: string[];
  baseAttemptNumber: number;
}

export interface ReviewSubmissionInput {
  submissionId: string;
  decision: 'reviewed' | 'returned';
  attemptNumber: number;
  marksObtained: number | null;
  feedback: string;
}

/** Which side is looking at a file: each has its own access-checked endpoint. */
export type HomeworkAudience = 'student' | 'teacher';
