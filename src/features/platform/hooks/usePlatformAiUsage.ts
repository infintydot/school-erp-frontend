import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AiRateInput, AiSchoolPlanInput } from '@/shared/types/aiUsage';
import { platformAiUsageService } from '../services/platformAiUsageService';

export const platformAiUsageKeys = {
  overview: ['platform', 'ai', 'usage', 'overview'] as const,
};

export function useOwnerAiOverview() {
  return useQuery({
    queryKey: platformAiUsageKeys.overview,
    queryFn: () => platformAiUsageService.getOverview(),
  });
}

export function useSavePlatformRate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ model, input }: { model: string; input: AiRateInput }) =>
      platformAiUsageService.saveRate(model, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: platformAiUsageKeys.overview });
    },
  });
}

export function useSavePlatformPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ tenantId, input }: { tenantId: string; input: AiSchoolPlanInput }) =>
      platformAiUsageService.savePlan(tenantId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: platformAiUsageKeys.overview });
    },
  });
}
