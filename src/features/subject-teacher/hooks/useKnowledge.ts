import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { knowledgeService, type CreateKnowledgeInput } from '../services/knowledgeService';

export const knowledgeKeys = {
  documents: (subjectId: string) => ['teacher', 'knowledge', 'documents', subjectId] as const,
  insights: (subjectId: string) => ['teacher', 'knowledge', 'insights', subjectId] as const,
};

export function useKnowledgeDocuments(subjectId: string | null) {
  return useQuery({
    queryKey: knowledgeKeys.documents(subjectId ?? 'none'),
    queryFn: () => knowledgeService.listDocuments(subjectId!),
    enabled: Boolean(subjectId),
  });
}

export function useKnowledgeInsights(subjectId: string | null) {
  return useQuery({
    queryKey: knowledgeKeys.insights(subjectId ?? 'none'),
    queryFn: () => knowledgeService.getInsights(subjectId!),
    enabled: Boolean(subjectId),
  });
}

function useInvalidateKnowledge(subjectId: string | null) {
  const queryClient = useQueryClient();
  return () => {
    if (!subjectId) return;
    void queryClient.invalidateQueries({ queryKey: knowledgeKeys.documents(subjectId) });
    void queryClient.invalidateQueries({ queryKey: knowledgeKeys.insights(subjectId) });
  };
}

export function useCreateKnowledge(subjectId: string | null) {
  const invalidate = useInvalidateKnowledge(subjectId);
  return useMutation({
    mutationFn: (input: CreateKnowledgeInput) => knowledgeService.createDocument(input),
    onSuccess: invalidate,
  });
}

export function useUploadKnowledgePdf(subjectId: string | null) {
  const invalidate = useInvalidateKnowledge(subjectId);
  return useMutation({
    mutationFn: (form: FormData) => knowledgeService.uploadPdf(form),
    onSuccess: invalidate,
  });
}

export function usePublishKnowledge(subjectId: string | null) {
  const invalidate = useInvalidateKnowledge(subjectId);
  return useMutation({
    mutationFn: (documentId: string) => knowledgeService.publish(documentId),
    onSuccess: invalidate,
  });
}

export function useArchiveKnowledge(subjectId: string | null) {
  const invalidate = useInvalidateKnowledge(subjectId);
  return useMutation({
    mutationFn: (documentId: string) => knowledgeService.archive(documentId),
    onSuccess: invalidate,
  });
}
