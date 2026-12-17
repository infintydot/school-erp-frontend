import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { schoolAiUsageService } from '../services/schoolAiUsageService';

export const schoolAiUsageKeys = {
  usage: ['school', 'ai', 'usage'] as const,
};

export function useSchoolAiUsage() {
  return useQuery({
    queryKey: schoolAiUsageKeys.usage,
    queryFn: () => schoolAiUsageService.getUsage(),
  });
}

export function useSetClassAi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ classId, enabled }: { classId: string; enabled: boolean }) =>
      schoolAiUsageService.setClassAi(classId, { enabled }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: schoolAiUsageKeys.usage });
    },
  });
}
