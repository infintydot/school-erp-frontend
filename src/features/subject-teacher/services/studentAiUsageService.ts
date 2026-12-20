import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  AiUsageRange,
  TeacherStudentAiUsage,
  TeacherSubjectAiUsage,
} from '@/shared/types/aiUsage';

export const studentAiUsageService = {
  getSubject: (subjectId: string, range: AiUsageRange, classId?: string) =>
    apiRequest<TeacherSubjectAiUsage>(API_ENDPOINTS.teacherAi.subject(subjectId), { query: { range, classId } }),

  getStudent: (subjectId: string, studentId: string, range: AiUsageRange) =>
    apiRequest<TeacherStudentAiUsage>(API_ENDPOINTS.teacherAi.student(subjectId, studentId), { query: { range } }),
};
