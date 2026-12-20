import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { schoolAdminKeys } from './useSchoolAdmin';

export interface CoverCandidate {
  staffId: string;
  name: string;
  teachesSubject: boolean;
  teachesClass: boolean;
  lessonsThatDay: number;
  coversThisMonth: number;
}

export interface CoverLesson {
  classId: string;
  className: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  subjectName: string;
  roomNumber: string | null;
  takesAttendance: boolean;
  /** `problem` says why the chosen teacher can no longer take the lesson. */
  cover: { staffId: string; name: string; problem: string | null } | null;
  /** Free teachers, best choice first. */
  candidates: CoverCandidate[];
}

export interface CoverBoard {
  date: string;
  today: string;
  teachers: Array<{ staffId: string; name: string; reason: 'leave' | 'absent' | 'half_day'; lessons: CoverLesson[] }>;
  needsCover: Array<{ date: string; count: number }>;
}

interface CoverTarget {
  date: string;
  classId: string;
  periodNumber: number;
}

const { covers } = API_ENDPOINTS.schoolAdmin.timetable;

/** Without a date the server uses today in the school's timezone. */
export function useCoverBoard(date: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [...schoolAdminKeys.covers, date ?? 'today'],
    queryFn: () => apiRequest<CoverBoard>(covers, { query: { date } }),
    placeholderData: keepPreviousData,
    enabled,
    // HR may approve leave or mark someone absent at any moment.
    staleTime: 0,
  });
}

function useCoverMutation<T>(mutationFn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // Also after a refusal, which often means someone else changed the covers.
    onSettled: () => queryClient.invalidateQueries({ queryKey: schoolAdminKeys.covers }),
  });
}

export const useAssignCover = () =>
  useCoverMutation((input: CoverTarget & { staffId: string }) => apiRequest(covers, { method: 'PUT', body: input }));

export const useRemoveCover = () =>
  useCoverMutation(({ date, classId, periodNumber }: CoverTarget) =>
    apiRequest(covers, { method: 'DELETE', query: { date, classId, periodNumber } }),
  );
