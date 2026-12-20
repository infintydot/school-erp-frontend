import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { classAiService } from '../services/classAiService';

const classAiKey = ['class-teacher', 'ai-help'] as const;

export function useClassAi() {
  return useQuery({ queryKey: classAiKey, queryFn: () => classAiService.listMyClasses() });
}

export function useSetStudentAi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ subjectId, studentId, enabled }: { subjectId: string; studentId: string; enabled: boolean }) =>
      classAiService.setStudentAi(subjectId, studentId, { enabled }),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: classAiKey }),
        // The same teacher may also see this status on the subject teacher page.
        queryClient.invalidateQueries({ queryKey: ['teacher', 'ai', 'usage'] }),
      ]),
  });
}
