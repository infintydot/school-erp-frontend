import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { classTeacherService } from '../services/classTeacherService';
import type {
  BehaviorRatingInput,
  BulkAttendanceInput,
  ParentBroadcastInput,
  PtaResolutionInput,
} from '../schemas/classTeacherSchemas';

export const classTeacherKeys = {
  broadcasts: (classId?: string) => ['class-teacher', 'broadcasts', classId ?? 'all'] as const,
  behaviors: (studentId?: string) => ['class-teacher', 'behaviors', studentId ?? 'all'] as const,
  pta: ['class-teacher', 'pta'] as const,
};

export function useBroadcastHistory(classId: string | null) {
  return useQuery({
    queryKey: classTeacherKeys.broadcasts(classId ?? undefined),
    queryFn: () => classTeacherService.listBroadcastHistory(classId!),
    enabled: Boolean(classId),
  });
}

export function useBehaviorHistory(studentId: string | null, studentName?: string) {
  return useQuery({
    queryKey: classTeacherKeys.behaviors(studentId ?? undefined),
    queryFn: () => classTeacherService.listBehaviorHistory(studentId!, studentName),
    enabled: Boolean(studentId),
  });
}

export function useTeacherPtaList() {
  return useQuery({
    queryKey: classTeacherKeys.pta,
    queryFn: () => classTeacherService.listPtaRequests(),
  });
}

export function useMarkBulkAttendance() {
  return useMutation({
    mutationFn: (payload: BulkAttendanceInput) => classTeacherService.markBulkAttendance(payload),
  });
}

export function useSendBroadcast() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ParentBroadcastInput) => classTeacherService.sendBroadcast(payload),
    onSuccess: (_data, vars) =>
      void qc.invalidateQueries({ queryKey: classTeacherKeys.broadcasts(vars.classId) }),
  });
}

export function useDeleteBroadcast() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: string; classId?: string }) =>
      classTeacherService.deleteBroadcast(id),
    onSuccess: (_data, vars) =>
      void qc.invalidateQueries({ queryKey: classTeacherKeys.broadcasts(vars.classId) }),
  });
}

export function useSubmitBehavior() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, classId }: { payload: BehaviorRatingInput; classId: string }) =>
      classTeacherService.submitBehavior(payload, classId),
    onSuccess: (_data, vars) =>
      void qc.invalidateQueries({ queryKey: classTeacherKeys.behaviors(vars.payload.studentId) }),
  });
}

export function useDeleteBehavior() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: string; studentId?: string }) =>
      classTeacherService.deleteBehavior(id),
    onSuccess: (_data, vars) =>
      void qc.invalidateQueries({ queryKey: classTeacherKeys.behaviors(vars.studentId) }),
  });
}

export function useResolvePta() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: PtaResolutionInput }) =>
      classTeacherService.resolvePtaRequest(id, payload),
    onSuccess: () => void qc.invalidateQueries({ queryKey: classTeacherKeys.pta }),
  });
}
