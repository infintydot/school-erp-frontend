import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';

export type ConsentStatus = 'granted' | 'declined' | 'missing';

export interface ConsentView {
  status: ConsentStatus;
  source: 'parent' | 'school' | null;
  guardianName: string | null;
  recordedAt: string | null;
}

export interface ConsentClass {
  classId: string;
  className: string;
  students: number;
  granted: number;
}

export interface ConsentStudent extends ConsentView {
  studentId: string;
  fullName: string;
  rollNumber: string | null;
  parentName: string;
}

export interface SafetyFlag {
  id: string;
  /** An alert is about a child. A report is about an answer. */
  kind: 'alert' | 'report';
  category: string;
  studentName: string;
  className: string | null;
  subjectName: string | null;
  parentName: string;
  parentPhone: string;
  question: string;
  answer: string | null;
  studentNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
}

export const REPORT_REASONS = [
  { value: 'wrong', label: 'It is wrong' },
  { value: 'unsuitable', label: 'It is not right for students' },
  { value: 'upsetting', label: 'It upset me' },
  { value: 'other', label: 'Something else' },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]['value'];

const api = API_ENDPOINTS.aiSafety;
const keys = {
  flags: ['ai-safety', 'flags'] as const,
  consents: ['ai-safety', 'consents'] as const,
  child: (studentId: string) => ['ai-safety', 'child', studentId] as const,
};

/** Alerts are urgent, so an open page looks for new ones by itself. */
export function useSafetyFlags(show: 'open' | 'all') {
  return useQuery({
    queryKey: [...keys.flags, show],
    queryFn: () => apiRequest<SafetyFlag[]>(api.flags, { query: { show } }),
    refetchInterval: 60_000,
  });
}

export function useReviewFlag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => apiRequest<unknown>(api.review(id), { method: 'PUT', body: { note } }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.flags }),
  });
}

export function useConsentClasses() {
  return useQuery({ queryKey: keys.consents, queryFn: () => apiRequest<ConsentClass[]>(api.consents) });
}

export function useConsentStudents(classId: string | null) {
  return useQuery({
    queryKey: [...keys.consents, classId],
    queryFn: () => apiRequest<ConsentStudent[]>(api.consentClass(classId!)),
    enabled: Boolean(classId),
  });
}

export function useRecordConsent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { studentIds: string[]; granted: boolean }) => apiRequest<unknown>(api.consents, { method: 'PUT', body: input }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.consents }),
  });
}

export function useChildConsent(studentId: string | null) {
  return useQuery({
    queryKey: keys.child(studentId ?? 'none'),
    queryFn: () => apiRequest<ConsentView>(api.child(studentId!)),
    enabled: Boolean(studentId),
  });
}

export function useSetChildConsent(studentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (granted: boolean) => apiRequest<unknown>(api.child(studentId), { method: 'PUT', body: { granted } }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.child(studentId) }),
  });
}

export function useAcceptAiNotice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiRequest<unknown>(api.notice, { method: 'POST' }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['student', 'ai-doubts', 'today'] }),
  });
}

export function useReportAnswer() {
  return useMutation({
    mutationFn: (input: { messageId: string; reason: ReportReason; note: string | null }) =>
      apiRequest<unknown>(api.reports, { method: 'POST', body: input }),
  });
}
