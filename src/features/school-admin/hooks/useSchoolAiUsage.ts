import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AiUsageRange } from '@/shared/types/aiUsage';
import { schoolAiUsageService } from '../services/schoolAiUsageService';

export function useSchoolAiUsage(range: AiUsageRange) {
  return useQuery({
    queryKey: ['school', 'ai', 'usage', range],
    queryFn: () => schoolAiUsageService.getUsage(range),
    placeholderData: keepPreviousData,
  });
}

export function useSchoolClassAiUsage(classId: string, range: AiUsageRange) {
  return useQuery({
    queryKey: ['school', 'ai', 'usage', range, 'class', classId],
    queryFn: () => schoolAiUsageService.getClassUsage(classId, range),
  });
}

export function useSetClassAi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ classId, enabled }: { classId: string; enabled: boolean }) =>
      schoolAiUsageService.setClassAi(classId, { enabled }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['school', 'ai', 'usage'] }),
  });
}

export function useSetDailyLimit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (limit: number) => schoolAiUsageService.setDailyLimit(limit),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['school', 'ai', 'usage'] }),
  });
}

export function useSetClassLimit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ classId, creditLimit }: { classId: string; creditLimit: number | null }) =>
      schoolAiUsageService.setClassLimit(classId, creditLimit),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['school', 'ai', 'usage'] }),
  });
}
