import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { AttendanceSheet, AttendanceStatus, TeachingDay, TeachingRoster } from '@/shared/types/teaching';

const { teachers } = API_ENDPOINTS;
const dayKey = ['teacher', 'my-classes'] as const;
const sheetKey = ['teacher', 'attendance-sheet'] as const;

export function useTeachingDay() {
  return useQuery({ queryKey: dayKey, queryFn: () => apiRequest<TeachingDay>(teachers.myClasses) });
}

export function useTeachingRoster(classId: string, subjectId: string) {
  return useQuery({
    queryKey: ['teacher', 'roster', classId, subjectId],
    queryFn: () => apiRequest<TeachingRoster>(teachers.classRoster(classId, subjectId)),
  });
}

/** Without a date the server uses today in the school's timezone. */
export function useAttendanceSheet(classId: string, date: string | undefined) {
  return useQuery({
    queryKey: [...sheetKey, classId, date ?? 'today'],
    queryFn: () => apiRequest<AttendanceSheet>(teachers.attendanceSheet, { query: { classId, date } }),
  });
}

export function useMarkAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      classId: string;
      attendanceDate: string;
      entries: Array<{ studentId: string; status: AttendanceStatus }>;
    }) => apiRequest<unknown>(teachers.attendanceBulk, { method: 'POST', body: input }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: sheetKey }),
        queryClient.invalidateQueries({ queryKey: dayKey }),
      ]),
  });
}
