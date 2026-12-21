import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { AiSwitchInput, AiUsageRange, SchoolAiUsageView, SchoolClassAiUsageView } from '@/shared/types/aiUsage';

export const schoolAiUsageService = {
  getUsage: (range: AiUsageRange) =>
    apiRequest<SchoolAiUsageView>(API_ENDPOINTS.schoolAi.usage, { query: { range } }),

  getClassUsage: (classId: string, range: AiUsageRange) =>
    apiRequest<SchoolClassAiUsageView>(API_ENDPOINTS.schoolAi.class(classId), { query: { range } }),

  setClassAi: (classId: string, input: AiSwitchInput) =>
    apiRequest<unknown>(API_ENDPOINTS.schoolAi.class(classId), { method: 'PUT', body: input }),

  setDailyLimit: (limit: number) =>
    apiRequest<unknown>(API_ENDPOINTS.schoolAi.dailyLimit, { method: 'PUT', body: { limit } }),

  setClassLimit: (classId: string, creditLimit: number | null) =>
    apiRequest<unknown>(API_ENDPOINTS.schoolAi.classLimit(classId), { method: 'PUT', body: { creditLimit } }),
};
