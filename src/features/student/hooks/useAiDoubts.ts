import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { aiDoubtService } from '../services/aiDoubtService';

export const aiDoubtKeys = {
  history: (subjectId: string) => ['student', 'ai-doubts', 'history', subjectId] as const,
};

export function useAiDoubtHistory(subjectId: string | null) {
  return useQuery({
    queryKey: aiDoubtKeys.history(subjectId ?? 'none'),
    queryFn: () => aiDoubtService.getHistory(subjectId!),
    enabled: Boolean(subjectId),
  });
}

export function useAskAiDoubt(subjectId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { question: string; chapter?: string | null }) =>
      aiDoubtService.ask({ subjectId: subjectId!, ...input }),
    onSuccess: () => {
      if (subjectId) void queryClient.invalidateQueries({ queryKey: aiDoubtKeys.history(subjectId) });
    },
  });
}

export function useEscalateAiDoubt(subjectId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (messageId: string) => aiDoubtService.escalate(messageId),
    onSuccess: () => {
      if (subjectId) void queryClient.invalidateQueries({ queryKey: aiDoubtKeys.history(subjectId) });
    },
  });
}
