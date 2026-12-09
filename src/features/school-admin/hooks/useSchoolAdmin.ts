import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { schoolAdminService } from '../services/schoolAdminService';
import type {
  AdmitStudentInput,
  AssignFeeLedgerInput,
  CreateAcademicYearInput,
  CreateAnnouncementInput,
  CreateClassInput,
  CreateExpenseInput,
  CreateFeeStructureInput,
  CreateInventoryInput,
  CreateRouteInput,
  CreateStaffInput,
  CreateSubjectInput,
  GeneratePayrollInput,
  GpsPingInput,
  HrLeaveInput,
  OfflinePaymentValues,
} from '../schemas/schoolAdminSchemas';
import type { AssignTeacherMappingPayload, StaffDocumentRef } from '../types/schoolAdminTypes';

export const schoolAdminKeys = {
  dashboard: ['school-admin', 'dashboard'] as const,
  years: ['school-admin', 'years'] as const,
  classes: ['school-admin', 'classes'] as const,
  subjects: ['school-admin', 'subjects'] as const,
  staff: ['school-admin', 'staff'] as const,
  students: ['school-admin', 'students'] as const,
  announcements: ['school-admin', 'announcements'] as const,
  feesOverview: ['school-admin', 'fees', 'overview'] as const,
  feeStructures: ['school-admin', 'fees', 'structures'] as const,
  feeDefaulters: ['school-admin', 'fees', 'defaulters'] as const,
  leaves: ['school-admin', 'hr', 'leaves'] as const,
  payrollHistory: ['school-admin', 'hr', 'payroll-history'] as const,
  expenses: ['school-admin', 'expenses'] as const,
  inventory: ['school-admin', 'inventory'] as const,
  routes: ['school-admin', 'transport', 'routes'] as const,
  mappings: ['school-admin', 'mappings'] as const,
};

export function useSchoolDashboard() {
  return useQuery({ queryKey: schoolAdminKeys.dashboard, queryFn: () => schoolAdminService.getDashboard() });
}
export function useAcademicYears() {
  return useQuery({ queryKey: schoolAdminKeys.years, queryFn: () => schoolAdminService.listYears() });
}
export function useClasses() {
  return useQuery({ queryKey: schoolAdminKeys.classes, queryFn: () => schoolAdminService.listClasses() });
}
export function useSubjects() {
  return useQuery({ queryKey: schoolAdminKeys.subjects, queryFn: () => schoolAdminService.listSubjects() });
}
export function useStaffList() {
  return useQuery({ queryKey: schoolAdminKeys.staff, queryFn: () => schoolAdminService.listStaff() });
}
export function useStudentsList() {
  return useQuery({ queryKey: schoolAdminKeys.students, queryFn: () => schoolAdminService.listStudents() });
}
export function useAnnouncements() {
  return useQuery({ queryKey: schoolAdminKeys.announcements, queryFn: () => schoolAdminService.listAnnouncements() });
}
export function useFeesOverview() {
  return useQuery({ queryKey: schoolAdminKeys.feesOverview, queryFn: () => schoolAdminService.getFeesOverview() });
}
export function useFeeStructures() {
  return useQuery({ queryKey: schoolAdminKeys.feeStructures, queryFn: () => schoolAdminService.listFeeStructures() });
}
export function useFeeDefaulters() {
  return useQuery({ queryKey: schoolAdminKeys.feeDefaulters, queryFn: () => schoolAdminService.listFeeDefaulters() });
}
export function useHrLeaves() {
  return useQuery({ queryKey: schoolAdminKeys.leaves, queryFn: () => schoolAdminService.listLeaves() });
}
export function usePayrollHistory() {
  return useQuery({ queryKey: schoolAdminKeys.payrollHistory, queryFn: () => schoolAdminService.listPayrollHistory() });
}
export function useExpensesList() {
  return useQuery({ queryKey: schoolAdminKeys.expenses, queryFn: () => schoolAdminService.listExpenses() });
}
export function useInventoryList() {
  return useQuery({ queryKey: schoolAdminKeys.inventory, queryFn: () => schoolAdminService.listInventory() });
}
export function useTransportRoutes() {
  return useQuery({ queryKey: schoolAdminKeys.routes, queryFn: () => schoolAdminService.listTransportRoutes() });
}
export function useTeacherMappings() {
  return useQuery({ queryKey: schoolAdminKeys.mappings, queryFn: () => schoolAdminService.listTeacherMappings() });
}

export function useCreateAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateAcademicYearInput) => schoolAdminService.createYear(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.years }),
  });
}

export function useCreateClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateClassInput) => schoolAdminService.createClass(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.classes }),
  });
}

export function useCreateSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateSubjectInput) => schoolAdminService.createSubject(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.subjects }),
  });
}

export function useCreateStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      p: CreateStaffInput & {
        documents?: StaffDocumentRef[];
        subjectClassIds?: string[];
        subjectClassLabels?: string[];
        assignedClassTeacherLabel?: string;
      },
    ) => schoolAdminService.createStaff(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staff });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.dashboard });
    },
  });
}

export function useAdmitStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: AdmitStudentInput & { documentsChecklist?: string[] }) =>
      schoolAdminService.admitStudent(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.students });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.dashboard });
    },
  });
}

export function useCreateAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateAnnouncementInput) => schoolAdminService.createAnnouncement(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.announcements }),
  });
}

export function useCreateFeeStructure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateFeeStructureInput) => schoolAdminService.createFeeStructure(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.feeStructures }),
  });
}

export function useAssignFeeLedger() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: AssignFeeLedgerInput) => schoolAdminService.assignFeeLedger(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.feesOverview });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.feeDefaulters });
    },
  });
}

export function useRecordOfflinePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: OfflinePaymentValues) => schoolAdminService.recordOfflinePayment(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.feesOverview });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.feeDefaulters });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.dashboard });
    },
  });
}

export function useDispatchDueReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ ledgerId, channel }: { ledgerId: string; channel: 'ivr' | 'whatsapp' | 'both' }) =>
      schoolAdminService.dispatchDueReminder(ledgerId, channel),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.feeDefaulters }),
  });
}

export function useApplyLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: HrLeaveInput) => schoolAdminService.applyLeave(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.leaves }),
  });
}

export function useUpdateLeaveStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ leaveId, status }: { leaveId: string; status: 'approved' | 'rejected' }) =>
      schoolAdminService.updateLeaveStatus(leaveId, status),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.leaves }),
  });
}

export function useGeneratePayroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: GeneratePayrollInput) => schoolAdminService.generatePayroll(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.payrollHistory }),
  });
}

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateExpenseInput) => schoolAdminService.createExpense(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.expenses }),
  });
}

export function useCreateInventoryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateInventoryInput) => schoolAdminService.createInventoryItem(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.inventory }),
  });
}

export function useCreateTransportRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateRouteInput) => schoolAdminService.createTransportRoute(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.routes }),
  });
}

export function useSendBusGps() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: GpsPingInput) => schoolAdminService.sendBusGps(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.routes }),
  });
}

export function useAddTeacherMapping() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: AssignTeacherMappingPayload) => schoolAdminService.addTeacherMapping(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.mappings });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.classes });
    },
  });
}
