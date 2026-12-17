import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  AiQuestionPaperInput,
  CreateExamInput,
  ExamSectionInput,
  SaveMarksInput,
  SyllabusChapterInput,
} from '../schemas/subjectTeacherSchemas';
import type {
  ClassAnalytics,
  DoubtTicketItem,
  ExamMarksSheet,
  GeneratedQuestionPaper,
  SyllabusChapterItem,
  TeacherExamItem,
} from '../types/subjectTeacherTypes';
import type { ProgressResponse } from '@/shared/types/progress';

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

// TODO: wire backend endpoint when AI question paper generator is added to openapi.json
let mockQuestionBank: GeneratedQuestionPaper[] = [];

export const subjectTeacherService = {
  async createExam(
    payload: CreateExamInput & { sections: ExamSectionInput[] },
  ): Promise<TeacherExamItem> {
    const res = await apiRequest<TeacherExamItem>(API_ENDPOINTS.teachers.exams, {
      method: 'POST',
      body: payload,
    });
    return {
      id: res?.id ?? `exam-${Date.now()}`,
      title: res?.title ?? payload.title,
      examType: res?.examType ?? payload.examType,
      classId: res?.classId ?? payload.classId,
      subjectId: res?.subjectId ?? payload.subjectId,
      maxMarks: Number(res?.maxMarks ?? payload.maxMarks),
      examDate: res?.examDate ?? payload.examDate,
    };
  },

  async listCreatedExams(): Promise<TeacherExamItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.teachers.exams);
    return extractList<TeacherExamItem>(raw, ['exams', 'items']);
  },

  async deleteExam(examId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.examDetail(examId), {
      method: 'DELETE',
    });
  },

  async getClassAnalytics(classId: string, subjectId: string): Promise<ClassAnalytics> {
    const query = new URLSearchParams({ classId, subjectId }).toString();
    return apiRequest<ClassAnalytics>(`${API_ENDPOINTS.teachers.classAnalytics}?${query}`);
  },

  async getStudentProgress(studentId: string): Promise<ProgressResponse> {
    return apiRequest<ProgressResponse>(API_ENDPOINTS.teachers.studentProgress(studentId));
  },

  async getMarksSheet(examId: string): Promise<ExamMarksSheet> {
    return apiRequest<ExamMarksSheet>(API_ENDPOINTS.teachers.examMarks(examId));
  },

  async saveMarks({ examId, ...body }: SaveMarksInput): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.examMarksBulk(examId), {
      method: 'PUT',
      body,
    });
  },

  async setExamSections(
    examId: string,
    body: { sections: ExamSectionInput[]; clearMarks: boolean },
  ): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.examSections(examId), { method: 'PUT', body });
  },

  async publishMarks(examId: string, allowMissing: boolean): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.examMarksPublish(examId), {
      method: 'POST',
      body: { allowMissing },
    });
  },

  async unpublishMarks(examId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.examMarksPublish(examId), {
      method: 'DELETE',
    });
  },

  async listDoubts(): Promise<DoubtTicketItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.teachers.doubts);
    const list = extractList<Record<string, unknown>>(raw, ['doubts', 'tickets', 'items']);
    return list.map((d) => ({
      id: String(d.id ?? ''),
      studentName: String(d.studentName ?? 'Student'),
      subjectName: String(d.subjectName ?? 'Subject'),
      chapter: typeof d.chapterTopic === 'string' ? d.chapterTopic : typeof d.chapter === 'string' ? d.chapter : undefined,
      question: String(d.question ?? ''),
      status: d.status === 'resolved' ? 'resolved' : 'pending',
      teacherReply:
        typeof d.answer === 'string'
          ? d.answer
          : typeof d.teacherReply === 'string'
            ? d.teacherReply
            : null,
      createdAt: String(d.createdAt ?? new Date().toISOString()),
    }));
  },

  async resolveDoubt(id: string, reply: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.doubtResolve(id), {
      method: 'PATCH',
      body: { answer: reply },
    });
  },

  async listSyllabus(classId: string, subjectId: string): Promise<SyllabusChapterItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.teachers.syllabus, {
      query: { classId, subjectId },
    });
    const list = extractList<Record<string, unknown>>(raw, ['topics', 'chapters', 'syllabus', 'items']);
    return list.map((item) => ({
      id: String(item.id ?? ''),
      classId: String(item.classId ?? classId),
      subjectId: String(item.subjectId ?? subjectId),
      subjectName: typeof item.subjectName === 'string' ? item.subjectName : undefined,
      chapterNumber: Number(item.chapterNumber ?? 1),
      title: String(item.title ?? ''),
      targetDate: typeof item.targetDate === 'string' ? item.targetDate : '',
      status:
        item.status === 'completed' || item.status === 'in_progress' ? item.status : 'pending',
    }));
  },

  async addSyllabusChapter(payload: SyllabusChapterInput): Promise<SyllabusChapterItem> {
    return apiRequest<SyllabusChapterItem>(API_ENDPOINTS.teachers.syllabus, {
      method: 'POST',
      body: payload,
    });
  },

  async toggleSyllabusStatus(
    id: string,
    status: SyllabusChapterItem['status'],
  ): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.syllabusDetail(id), {
      method: 'PATCH',
      body: { status },
    });
  },

  async deleteSyllabusChapter(id: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.syllabusDetail(id), {
      method: 'DELETE',
    });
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
