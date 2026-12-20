import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { parentService } from '../services/parentService';
import type { BookPtaInput, ParentCheckoutInput } from '../schemas/parentSchemas';

export const parentKeys = {
  children: ['parent', 'children'] as const,
  overview: (id: string) => ['parent', 'overview', id] as const,
  fees: (id: string) => ['parent', 'fees', id] as const,
  activity: (id: string) => ['parent', 'activity', id] as const,
  notes: (id: string) => ['parent', 'notes', id] as const,
  bus: (id: string) => ['parent', 'bus', id] as const,
};

export function useParentChildren() {
  return useQuery({ queryKey: parentKeys.children, queryFn: () => parentService.listChildren() });
}

export function useChildOverview(studentId: string | null) {
  return useQuery({
    queryKey: parentKeys.overview(studentId ?? 'none'),
    queryFn: () => parentService.getChildOverview(studentId!),
    enabled: Boolean(studentId),
  });
}

export function useChildFees(studentId: string | null) {
  return useQuery({
    queryKey: parentKeys.fees(studentId ?? 'none'),
    queryFn: () => parentService.getChildFees(studentId!),
    enabled: Boolean(studentId),
  });
}

export function useChildBehaviorActivity(studentId: string | null) {
  return useQuery({
    queryKey: parentKeys.activity(studentId ?? 'none'),
    queryFn: () => parentService.getChildBehaviorActivity(studentId!),
    enabled: Boolean(studentId),
  });
}

export function useChildAttendance(studentId: string | null) {
  return useQuery({
    queryKey: ['parent', 'attendance', studentId ?? 'none'],
    queryFn: () => parentService.getChildAttendance(studentId!),
    enabled: Boolean(studentId),
  });
}

export function useChildTeacherNotes(studentId: string | null) {
  return useQuery({
    queryKey: parentKeys.notes(studentId ?? 'none'),
    queryFn: () => parentService.getChildTeacherNotes(studentId!),
    enabled: Boolean(studentId),
  });
}

export function useLiveBus(studentId: string | null) {
  return useQuery({
    queryKey: parentKeys.bus(studentId ?? 'none'),
    queryFn: () => parentService.getLiveBus(studentId!),
    enabled: Boolean(studentId),
    refetchInterval: 15_000,
  });
}

export function useParentCheckout(studentId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ParentCheckoutInput) => parentService.initiateCheckout(studentId!, payload),
    onSuccess: () => {
      if (studentId) {
        void qc.invalidateQueries({ queryKey: parentKeys.fees(studentId) });
        void qc.invalidateQueries({ queryKey: parentKeys.overview(studentId) });
      }
    },
  });
}

export function useBookPta(studentId: string | null) {
  return useMutation({
    mutationFn: (payload: BookPtaInput) => parentService.bookPta(studentId!, payload),
  });
}

/** Published results for the selected child, used by the performance charts. */
export function useChildProgress(studentId: string | null) {
  return useQuery({
    queryKey: ['parent', 'progress', studentId ?? 'none'],
    queryFn: () => parentService.getChildProgress(studentId!),
    enabled: Boolean(studentId),
  });
}

/** Goals for the selected child: each subject's target and recent average. */
export function useChildGoals(studentId: string | null) {
  return useQuery({
    queryKey: ['parent', 'goals', studentId ?? 'none'],
    queryFn: () => parentService.getChildGoals(studentId!),
    enabled: Boolean(studentId),
  });
}
