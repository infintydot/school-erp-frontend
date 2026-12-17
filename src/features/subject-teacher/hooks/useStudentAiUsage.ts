import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { studentAiUsageService } from '../services/studentAiUsageService';

export const studentAiUsageKeys = {
  subject: (subjectId: string) => ['teacher', 'ai', 'students', subjectId] as const,
};

export function useSubjectAiUsage(subjectId: string | null) {
  return useQuery({
    queryKey: studentAiUsageKeys.subject(subjectId ?? 'none'),
    queryFn: () => studentAiUsageService.getSubjectStudents(subjectId!),
    enabled: Boolean(subjectId),
  });
}

export function useSetStudentAi(subjectId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ studentId, enabled }: { studentId: string; enabled: boolean }) =>
      studentAiUsageService.setStudentAi(subjectId!, studentId, { enabled }),
    onSuccess: () => {
      if (subjectId) void queryClient.invalidateQueries({ queryKey: studentAiUsageKeys.subject(subjectId) });
    },
  });
}
