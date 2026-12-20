import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { ProgressResponse } from '@/shared/types/progress';

/** One student's marks, drafts included, for a class this teacher teaches. */
export function useStaffStudentProgress(studentId: string | null) {
  return useQuery({
    queryKey: ['class-teacher', 'student-progress', studentId ?? 'none'],
    queryFn: () => apiRequest<ProgressResponse>(API_ENDPOINTS.teachers.studentProgress(studentId!)),
    enabled: Boolean(studentId),
  });
}

export interface AttendanceSummary {
  totalDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  attendancePercentage: number;
}

/** The last 90 marked days of one student in a class this teacher teaches. */
export function useStaffStudentAttendance(studentId: string | null) {
  return useQuery({
    queryKey: ['class-teacher', 'student-attendance', studentId ?? 'none'],
    queryFn: () => apiRequest<AttendanceSummary>(API_ENDPOINTS.teachers.studentAttendance(studentId!)),
    enabled: Boolean(studentId),
  });
}
