import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { AiSwitchInput, SchoolAiUsageView } from '@/shared/types/aiUsage';

export const schoolAiUsageService = {
  getUsage: () => apiRequest<SchoolAiUsageView>(API_ENDPOINTS.schoolAi.usage),

  setClassAi: (classId: string, input: AiSwitchInput) =>
    apiRequest<unknown>(API_ENDPOINTS.schoolAi.classSwitch(classId), { method: 'PUT', body: input }),
};
