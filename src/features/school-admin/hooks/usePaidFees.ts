import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';

export interface PaidFee {
  ledgerId: string;
  studentName: string;
  className?: string;
  title?: string;
  dueDate: string;
  amountPaidMinorUnits: number;
}

export function usePaidFees(enabled: boolean) {
  return useQuery({
    queryKey: ['school-admin', 'fees', 'paid'],
    queryFn: () => apiRequest<PaidFee[]>(API_ENDPOINTS.schoolAdmin.feeLedgers, { query: { status: 'paid' } }),
    enabled,
    staleTime: 0,
  });
}
