import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { AiSwitchInput, ClassTeacherAiClass } from '@/shared/types/aiUsage';

export const classAiService = {
  listMyClasses: () => apiRequest<ClassTeacherAiClass[]>(API_ENDPOINTS.teacherAi.myClasses),

  setStudentAi: (subjectId: string, studentId: string, input: AiSwitchInput) =>
    apiRequest<unknown>(API_ENDPOINTS.teacherAi.student(subjectId, studentId), { method: 'PUT', body: input }),
};
