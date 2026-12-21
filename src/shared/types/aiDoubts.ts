export type DoubtBand = 'weak' | 'average' | 'high';

export type AnswerMode = 'teacher_notes' | 'syllabus_reference' | 'syllabus_fallback' | 'blocked' | 'support';

export type KnowledgeDocType = 'teacher_notes' | 'qa_bank' | 'marking_scheme' | 'syllabus_reference';

export const KNOWLEDGE_DOC_TYPE_LABELS: Record<KnowledgeDocType, string> = {
  teacher_notes: 'Teacher notes',
  qa_bank: 'Question & answer bank',
  marking_scheme: 'Marking scheme',
  syllabus_reference: 'Syllabus reference (school admin)',
};

export interface KnowledgeDocumentView {
  id: string;
  subjectId: string;
  classId: string | null;
  chapter: string;
  docType: KnowledgeDocType;
  title: string;
  status: 'draft' | 'published' | 'archived';
  chunkCount: number;
  sourceFileName: string | null;
  embeddingModel: string | null;
  publishedAt: string | null;
  createdAt: string;
  characterCount: number;
}

export interface SubjectInsights {
  windowDays: number;
  chapters: Array<{ chapter: string; questions: number; students: number; hasTeacherNotes: boolean }>;
  alerts: Array<{ chapter: string; students: number; message: string }>;
  pendingEscalations: number;
}

export interface ChatSource {
  documentId: string;
  title: string;
  chapter: string;
  docType: KnowledgeDocType;
}

export interface ChatMessageView {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  band: DoubtBand | null;
  mode: AnswerMode | null;
  modeLabel: string | null;
  chapter: string | null;
  sources: ChatSource[];
  escalatedTicketId: string | null;
  createdAt: string;
}

/** A student's questions since midnight, over all subjects. */
export interface DailyQuestions {
  limit: number;
  used: number;
  remaining: number;
}

export interface StudentAiToday extends DailyQuestions {
  consent: 'granted' | 'declined' | 'missing';
  /** The student confirmed that they are talking to an AI. */
  noticeAccepted: boolean;
}

export interface AskResult {
  messageId: string;
  answer: string;
  mode: AnswerMode;
  modeLabel: string;
  band: DoubtBand | null;
  chapter: string | null;
  sources: ChatSource[];
  offerPracticeQuiz: boolean;
  canEscalate: boolean;
}
