import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { classTeacherService } from '../services/classTeacherService';
import type {
  BehaviorRatingInput,
  BulkAttendanceInput,
  ParentBroadcastInput,
  PtaResolutionInput,
} from '../schemas/classTeacherSchemas';

export const classTeacherKeys = {
  broadcasts: ['class-teacher', 'broadcasts'] as const,
  behaviors: ['class-teacher', 'behaviors'] as const,
  pta: ['class-teacher', 'pta'] as const,
};

export function useBroadcastHistory() {
  return useQuery({
    queryKey: classTeacherKeys.broadcasts,
    queryFn: () => classTeacherService.listBroadcastHistory(),
  });
}

export function useBehaviorHistory() {
  return useQuery({
    queryKey: classTeacherKeys.behaviors,
    queryFn: () => classTeacherService.listBehaviorHistory(),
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
    onSuccess: () => void qc.invalidateQueries({ queryKey: classTeacherKeys.broadcasts }),
  });
}

export function useSubmitBehavior() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, studentName }: { payload: BehaviorRatingInput; studentName: string }) =>
      classTeacherService.submitBehavior(payload, studentName),
    onSuccess: () => void qc.invalidateQueries({ queryKey: classTeacherKeys.behaviors }),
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
