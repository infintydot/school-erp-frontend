import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { AskResult, ChatMessageView, StudentAiToday } from '@/shared/types/aiDoubts';

export const aiDoubtService = {
  getHistory: (subjectId: string) =>
    apiRequest<ChatMessageView[]>(API_ENDPOINTS.student.aiHistory, { query: { subjectId } }),

  getToday: () => apiRequest<StudentAiToday>(API_ENDPOINTS.student.aiToday),

  ask: (input: { subjectId: string; question: string; chapter?: string | null }) =>
    apiRequest<AskResult>(API_ENDPOINTS.student.aiMessages, { method: 'POST', body: input }),

  escalate: (messageId: string) =>
    apiRequest<{ ticketId: string; status: 'pending' }>(API_ENDPOINTS.student.aiEscalate(messageId), {
      method: 'POST',
    }),
};
