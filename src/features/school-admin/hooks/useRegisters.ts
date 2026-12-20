import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';

export interface ClassRegister {
  classId: string;
  gradeName: string;
  section: string;
  marked: boolean;
  /** Includes students who came late. */
  present: number;
  absent: number;
  taker: { name: string; phone: string | null; subjectName: string } | null;
  away: Array<{ studentId: string; fullName: string; status: string }>;
}

export const registerName = (r: ClassRegister) => `${r.gradeName}-${r.section}`;

/** Attendance today for every class. Refreshes itself, because teachers mark it during the morning. */
export function useRegisters(enabled: boolean) {
  return useQuery({
    queryKey: ['school-admin', 'registers'],
    queryFn: () => apiRequest<{ date: string; classes: ClassRegister[] }>(API_ENDPOINTS.schoolAdmin.registers),
    enabled,
    staleTime: 0,
    refetchInterval: 60_000,
  });
}
