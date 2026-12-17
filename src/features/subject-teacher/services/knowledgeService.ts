import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { KnowledgeDocType, KnowledgeDocumentView, SubjectInsights } from '@/shared/types/aiDoubts';

export interface CreateKnowledgeInput {
  subjectId: string;
  classId: string | null;
  chapter: string;
  docType: KnowledgeDocType;
  title: string;
  bodyText: string;
}

export const knowledgeService = {
  listDocuments: (subjectId: string) =>
    apiRequest<KnowledgeDocumentView[]>(API_ENDPOINTS.teachers.knowledgeDocuments, { query: { subjectId } }),

  createDocument: (input: CreateKnowledgeInput) =>
    apiRequest<KnowledgeDocumentView>(API_ENDPOINTS.teachers.knowledgeDocuments, { method: 'POST', body: input }),

  uploadPdf(form: FormData) {
    return apiRequest<KnowledgeDocumentView>(API_ENDPOINTS.teachers.knowledgePdf, { method: 'POST', body: form });
  },

  publish: (documentId: string) =>
    apiRequest<KnowledgeDocumentView>(API_ENDPOINTS.teachers.knowledgePublish(documentId), { method: 'POST' }),

  archive: (documentId: string) =>
    apiRequest<KnowledgeDocumentView>(API_ENDPOINTS.teachers.knowledgeArchive(documentId), { method: 'POST' }),

  getInsights: (subjectId: string) =>
    apiRequest<SubjectInsights>(API_ENDPOINTS.teachers.knowledgeInsights, { query: { subjectId } }),
};
