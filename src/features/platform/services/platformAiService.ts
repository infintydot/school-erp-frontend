import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { AiConnectionTest, AiModelList, AiSettingsView, UpdateAiSettingsInput } from '@/shared/types/aiDoubts';

export const platformAiService = {
  getSettings: () => apiRequest<AiSettingsView>(API_ENDPOINTS.superAdmin.aiSettings),

  updateSettings: (input: UpdateAiSettingsInput) =>
    apiRequest<AiSettingsView>(API_ENDPOINTS.superAdmin.aiSettings, { method: 'PUT', body: input }),

  listModels: () => apiRequest<AiModelList>(API_ENDPOINTS.superAdmin.aiModels),

  testConnection: () => apiRequest<AiConnectionTest>(API_ENDPOINTS.superAdmin.aiTest, { method: 'POST' }),
};
