import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { PostDoubtInput } from '../schemas/studentSchemas';
import type {
  AiSmartNoteItem,
  StudentBadgeItem,
  StudentDashboardDTO,
  StudentDoubtItem,
  StudentExamProgressItem,
  StudentHomeworkItem,
  StudentLibraryResponse,
} from '../types/studentTypes';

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

// TODO: wire backend endpoint when POST /api/v1/student/homework/:id/submit is added
const mockSubmittedHomeworkIds = new Set<string>();

export const studentService = {
  async getDashboard(): Promise<StudentDashboardDTO> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.student.dashboard);
    const prof = (raw.profile ?? raw.student ?? raw) as Record<string, unknown>;
    return {
      profile: {
        fullName: String(prof.fullName ?? prof.name ?? 'Student'),
        rollNumber: String(prof.rollNumber ?? '—'),
        admissionNumber: String(prof.admissionNumber ?? '—'),
        className: String(prof.className ?? '—'),
        classTeacherName: String(prof.classTeacherName ?? 'Class Teacher'),
      },
      staffDirectory: Array.isArray(raw.staffDirectory)
        ? (raw.staffDirectory as StudentDashboardDTO['staffDirectory'])
        : [],
      timetable: Array.isArray(raw.timetable)
        ? (raw.timetable as StudentDashboardDTO['timetable'])
        : [],
    };
  },

  async listHomework(): Promise<StudentHomeworkItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.student.homework);
    const list = extractList<StudentHomeworkItem>(raw, ['homework', 'items']);
    return list.map((hw) => ({
      ...hw,
      status: mockSubmittedHomeworkIds.has(hw.id) ? 'submitted' : hw.status,
    }));
  },

  // TODO: wire backend endpoint (e.g. POST /api/v1/student/homework/:id/submit)
  async markHomeworkSubmitted(id: string): Promise<void> {
    mockSubmittedHomeworkIds.add(id);
    return Promise.resolve();
  },

  async getProgress(): Promise<StudentExamProgressItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.student.progress);
    return extractList<StudentExamProgressItem>(raw, ['marks', 'exams', 'progress', 'items']);
  },

  async listDoubts(): Promise<StudentDoubtItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.student.doubts);
    return extractList<StudentDoubtItem>(raw, ['doubts', 'items']);
  },

  async postDoubt(payload: PostDoubtInput): Promise<StudentDoubtItem> {
    return apiRequest<StudentDoubtItem>(API_ENDPOINTS.student.doubts, {
      method: 'POST',
      body: payload,
    });
  },

  async listBadges(): Promise<StudentBadgeItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.student.badges);
    return extractList<StudentBadgeItem>(raw, ['badges', 'items']);
  },

  async getLibrary(): Promise<StudentLibraryResponse> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.student.library);
    return {
      borrowedBooks: Array.isArray(raw.borrowedBooks)
        ? (raw.borrowedBooks as StudentLibraryResponse['borrowedBooks'])
        : [],
      catalog: Array.isArray(raw.catalog)
        ? (raw.catalog as StudentLibraryResponse['catalog'])
        : [],
    };
  },

  async getAiNotes(): Promise<AiSmartNoteItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.student.aiNotes);
    return extractList<AiSmartNoteItem>(raw, ['notes', 'aiNotes', 'items']);
  },
};
