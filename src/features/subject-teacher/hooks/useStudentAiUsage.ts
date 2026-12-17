import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AiUsageRange } from '@/shared/types/aiUsage';
import { studentAiUsageService } from '../services/studentAiUsageService';

const subjectKey = (subjectId: string) => ['teacher', 'ai', 'usage', subjectId] as const;

export function useSubjectAiUsage(subjectId: string, range: AiUsageRange, classId?: string) {
  return useQuery({
    queryKey: [...subjectKey(subjectId), range, classId ?? 'all'],
    queryFn: () => studentAiUsageService.getSubject(subjectId, range, classId),
    enabled: subjectId !== '',
    // Keep the numbers on screen while a filter loads, but never show another subject's students.
    placeholderData: (previous, query) => (query?.queryKey[3] === subjectId ? previous : undefined),
  });
}

export function useStudentAiUsage(subjectId: string, studentId: string, range: AiUsageRange) {
  return useQuery({
    queryKey: [...subjectKey(subjectId), range, 'student', studentId],
    queryFn: () => studentAiUsageService.getStudent(subjectId, studentId, range),
  });
}

export function useSetStudentAi(subjectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ studentId, enabled }: { studentId: string; enabled: boolean }) =>
      studentAiUsageService.setStudentAi(subjectId, studentId, { enabled }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: subjectKey(subjectId) }),
  });
}
