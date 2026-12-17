import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { AiModelRate, AiRateInput, AiSchoolPlanInput, OwnerAiUsageOverview } from '@/shared/types/aiUsage';

export const platformAiUsageService = {
  getOverview: () => apiRequest<OwnerAiUsageOverview>(API_ENDPOINTS.superAdmin.aiUsageOverview),

  saveRate: (model: string, input: AiRateInput) =>
    apiRequest<AiModelRate[]>(API_ENDPOINTS.superAdmin.aiUsageRate(model), { method: 'PUT', body: input }),

  savePlan: (tenantId: string, input: AiSchoolPlanInput) =>
    apiRequest<unknown>(API_ENDPOINTS.superAdmin.aiUsagePlan(tenantId), { method: 'PUT', body: input }),
};
