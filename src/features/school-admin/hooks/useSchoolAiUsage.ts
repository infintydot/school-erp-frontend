import { keepPreviousData, useQuery } from '@tanstack/react-query';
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
