import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { platformAiService } from '../services/platformAiService';
import type { UpdateAiSettingsInput } from '@/shared/types/aiDoubts';

export const platformAiKeys = {
  settings: ['platform', 'ai', 'settings'] as const,
  models: ['platform', 'ai', 'models'] as const,
};

export function usePlatformAiSettings() {
  return useQuery({ queryKey: platformAiKeys.settings, queryFn: () => platformAiService.getSettings() });
}

export function useAiModels(enabled: boolean) {
  return useQuery({
    queryKey: platformAiKeys.models,
    queryFn: () => platformAiService.listModels(),
    enabled,
    staleTime: 60_000,
  });
}

export function useUpdatePlatformAi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateAiSettingsInput) => platformAiService.updateSettings(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: platformAiKeys.settings });
      void queryClient.invalidateQueries({ queryKey: platformAiKeys.models });
    },
  });
}

export function useTestPlatformAi() {
  return useMutation({ mutationFn: () => platformAiService.testConnection() });
}
