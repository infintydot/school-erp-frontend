import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  AiSwitchInput,
  AiUsageRange,
  TeacherStudentAiUsage,
  TeacherSubjectAiUsage,
} from '@/shared/types/aiUsage';

export const studentAiUsageService = {
  getSubject: (subjectId: string, range: AiUsageRange, classId?: string) =>
    apiRequest<TeacherSubjectAiUsage>(API_ENDPOINTS.teacherAi.subject(subjectId), { query: { range, classId } }),

  getStudent: (subjectId: string, studentId: string, range: AiUsageRange) =>
    apiRequest<TeacherStudentAiUsage>(API_ENDPOINTS.teacherAi.student(subjectId, studentId), { query: { range } }),

  setStudentAi: (subjectId: string, studentId: string, input: AiSwitchInput) =>
    apiRequest<unknown>(API_ENDPOINTS.teacherAi.student(subjectId, studentId), { method: 'PUT', body: input }),
};
