import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { AiSwitchInput, TeacherSubjectAiUsage } from '@/shared/types/aiUsage';

export const studentAiUsageService = {
  getSubjectStudents: (subjectId: string) =>
    apiRequest<TeacherSubjectAiUsage>(API_ENDPOINTS.teacherAi.subjectStudents(subjectId)),

  setStudentAi: (subjectId: string, studentId: string, input: AiSwitchInput) =>
    apiRequest<unknown>(API_ENDPOINTS.teacherAi.studentSwitch(subjectId, studentId), { method: 'PUT', body: input }),
};
