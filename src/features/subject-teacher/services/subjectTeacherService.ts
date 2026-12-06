import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  AiQuestionPaperInput,
  BulkMarksInput,
  CreateExamInput,
  SyllabusChapterInput,
} from '../schemas/subjectTeacherSchemas';
import type {
  DoubtTicketItem,
  ExamBucketingResponse,
  GeneratedQuestionPaper,
  SyllabusChapterItem,
  TeacherExamItem,
} from '../types/subjectTeacherTypes';

function extractList<T>(raw: unknown, keys: string[]): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const rec = raw as Record<string, unknown>;
    for (const k of keys) {
      if (Array.isArray(rec[k])) return rec[k] as T[];
    }
  }
  return [];
}

// TODO: wire backend endpoints for GET exams, PATCH doubts/:id, PATCH syllabus/:id, and AI question paper generator
let mockCreatedExams: TeacherExamItem[] = [];
const mockDoubtResolutions = new Map<string, { status: 'resolved'; teacherReply: string }>();
const mockSyllabusStatus = new Map<string, SyllabusChapterItem['status']>();
let mockQuestionBank: GeneratedQuestionPaper[] = [];

export const subjectTeacherService = {
  async createExam(payload: CreateExamInput): Promise<TeacherExamItem> {
    const res = await apiRequest<TeacherExamItem>(API_ENDPOINTS.teachers.exams, {
      method: 'POST',
      body: payload,
    });
    const item: TeacherExamItem = {
      id: res?.id ?? `exam-${Date.now()}`,
      title: payload.title,
      examType: payload.examType,
      classId: payload.classId,
      subjectId: payload.subjectId,
      maxMarks: payload.maxMarks,
      examDate: payload.examDate,
    };
    mockCreatedExams = [item, ...mockCreatedExams];
    return item;
  },

  // TODO: wire backend endpoint (e.g. GET /api/v1/teachers/exams)
  async listCreatedExams(): Promise<TeacherExamItem[]> {
    return Promise.resolve([...mockCreatedExams]);
  },

  async saveBulkMarks(payload: BulkMarksInput): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.examMarksBulk(payload.examId), {
      method: 'PUT',
      body: { entries: payload.entries },
    });
  },

  async getExamBucketing(examId: string): Promise<ExamBucketingResponse> {
    const raw = await apiRequest<Record<string, unknown>>(
      API_ENDPOINTS.teachers.examBucketing(examId),
    );
    const buckets = (raw.buckets ?? raw) as Record<string, unknown>;
    return {
      examId,
      averageMarks: raw.averageMarks !== undefined ? Number(raw.averageMarks) : undefined,
      weak: Array.isArray(buckets.weak) ? (buckets.weak as ExamBucketingResponse['weak']) : [],
      average: Array.isArray(buckets.average)
        ? (buckets.average as ExamBucketingResponse['average'])
        : [],
      high: Array.isArray(buckets.high) ? (buckets.high as ExamBucketingResponse['high']) : [],
    };
  },

  async listDoubts(): Promise<DoubtTicketItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.teachers.doubts);
    const list = extractList<DoubtTicketItem>(raw, ['doubts', 'tickets', 'items']);
    return list.map((d) => {
      const ov = mockDoubtResolutions.get(d.id);
      return ov ? { ...d, status: ov.status, teacherReply: ov.teacherReply } : d;
    });
  },

  // TODO: wire backend endpoint (e.g. PATCH /api/v1/teachers/doubts/:id)
  async resolveDoubt(id: string, reply: string): Promise<void> {
    mockDoubtResolutions.set(id, { status: 'resolved', teacherReply: reply });
    return Promise.resolve();
  },

  async listSyllabus(): Promise<SyllabusChapterItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.teachers.syllabus);
    const list = extractList<SyllabusChapterItem>(raw, ['chapters', 'syllabus', 'items']);
    return list.map((item) => ({
      ...item,
      status: mockSyllabusStatus.get(item.id) ?? item.status ?? 'pending',
    }));
  },

  async addSyllabusChapter(payload: SyllabusChapterInput): Promise<SyllabusChapterItem> {
    return apiRequest<SyllabusChapterItem>(API_ENDPOINTS.teachers.syllabus, {
      method: 'POST',
      body: payload,
    });
  },

  // TODO: wire backend endpoint (e.g. PATCH /api/v1/teachers/syllabus/:id)
  async toggleSyllabusStatus(
    id: string,
    status: SyllabusChapterItem['status'],
  ): Promise<void> {
    mockSyllabusStatus.set(id, status);
    return Promise.resolve();
  },

  // TODO: wire backend endpoint (e.g. POST /api/v1/teachers/question-papers/generate)
  async generateQuestionPaper(input: AiQuestionPaperInput): Promise<GeneratedQuestionPaper> {
    const paper: GeneratedQuestionPaper = {
      id: `qp-${Date.now()}`,
      title: `${input.subjectName} — Grade ${input.gradeLabel} (${input.difficulty.toUpperCase()})`,
      subjectName: input.subjectName,
      gradeLabel: input.gradeLabel,
      difficulty: input.difficulty,
      totalMarks: input.totalMarks,
      chapters: input.chapters,
      createdAt: new Date().toISOString(),
      sections: [
        {
          heading: 'Section A — Concept Check & Keywords (2 Marks Each)',
          questions: [
            {
              qNo: 1,
              text: `Define the core principles covered in ${input.chapters} with one labeled example.`,
              marks: 2,
            },
            {
              qNo: 2,
              text: `Identify two key formulas or rules from ${input.chapters} and state their units/conditions.`,
              marks: 2,
            },
          ],
        },
        {
          heading: 'Section B — Application & Analytical Problems (5 Marks Each)',
          questions: [
            {
              qNo: 3,
              text: `Apply the concepts of ${input.chapters} to solve a multi-step real-world classroom scenario.`,
              marks: 5,
            },
            {
              qNo: 4,
              text:
                input.difficulty === 'hots' || input.difficulty === 'hard'
                  ? `HOTS Challenge: Compare two alternative solution paths for ${input.chapters} and justify efficiency.`
                  : `Explain step-by-step derivation and flowchart summary for ${input.chapters}.`,
              marks: 5,
            },
          ],
        },
      ],
    };
    mockQuestionBank = [paper, ...mockQuestionBank];
    return Promise.resolve(paper);
  },

  // TODO: wire backend endpoint (e.g. GET /api/v1/teachers/question-bank)
  async listQuestionBank(): Promise<GeneratedQuestionPaper[]> {
    return Promise.resolve([...mockQuestionBank]);
  },
};
