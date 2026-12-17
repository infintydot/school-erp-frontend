import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { AiUsageRange, SchoolAiUsageView, SchoolClassAiUsageView } from '@/shared/types/aiUsage';

export const schoolAiUsageService = {
  getUsage: (range: AiUsageRange) =>
    apiRequest<SchoolAiUsageView>(API_ENDPOINTS.schoolAi.usage, { query: { range } }),

  getClassUsage: (classId: string, range: AiUsageRange) =>
    apiRequest<SchoolClassAiUsageView>(API_ENDPOINTS.schoolAi.classUsage(classId), { query: { range } }),
};
