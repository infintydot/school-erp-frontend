import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { schoolAdminService } from '../services/schoolAdminService';
import type {
  AdmitStudentInput,
  EditStudentInput,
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
import type {
  AssignTeacherMappingPayload,
  PendingStaffUpload,
  StaffAttendanceItem,
  StaffDocumentStatus,
  StaffDocumentType,
} from '../types/schoolAdminTypes';

export const schoolAdminKeys = {
  dashboard: ['school-admin', 'dashboard'] as const,
  years: ['school-admin', 'years'] as const,
  classes: ['school-admin', 'classes'] as const,
  subjects: ['school-admin', 'subjects'] as const,
  timetables: ['school-admin', 'timetable'] as const,
  timetableSetup: ['school-admin', 'timetable-setup'] as const,
  covers: ['school-admin', 'covers'] as const,
  timetableDraft: ['school-admin', 'timetable', 'draft'] as const,
  timetable: (classId: string) => ['school-admin', 'timetable', 'class', classId] as const,
  schoolExams: ['school-admin', 'exams'] as const,
  staff: ['school-admin', 'staff'] as const,
  staffRoles: (staffId: string) => ['school-admin', 'staff', staffId, 'roles'] as const,
  staffDocuments: (staffId: string) => ['school-admin', 'staff', staffId, 'documents'] as const,
  students: ['school-admin', 'students'] as const,
  announcements: ['school-admin', 'announcements'] as const,
  feesOverview: ['school-admin', 'fees', 'overview'] as const,
  feeStructures: ['school-admin', 'fees', 'structures'] as const,
  feeDefaulters: ['school-admin', 'fees', 'defaulters'] as const,
  feeReminders: ['school-admin', 'fees', 'reminders'] as const,
  leaves: ['school-admin', 'hr', 'leaves'] as const,
  leaveBalances: ['school-admin', 'hr', 'leave-balances'] as const,
  myLeaves: ['staff', 'hr', 'my-leaves'] as const,
  myLeaveBalance: ['staff', 'hr', 'my-leave-balance'] as const,
  staffAttendance: (key: string) => ['school-admin', 'hr', 'attendance', key] as const,
  salaryStructures: ['school-admin', 'hr', 'salary-structures'] as const,
  holidays: ['school-admin', 'hr', 'holidays'] as const,
  payrollHistory: ['school-admin', 'hr', 'payroll-history'] as const,
  expenses: ['school-admin', 'expenses'] as const,
  expenseCategories: ['school-admin', 'expenses', 'categories'] as const,
  inventory: ['school-admin', 'inventory'] as const,
  inventorySummary: ['school-admin', 'inventory', 'summary'] as const,
  inventoryCategories: ['school-admin', 'inventory', 'categories'] as const,
  routes: ['school-admin', 'transport', 'routes'] as const,
  busAssignments: ['school-admin', 'transport', 'assignments'] as const,
  driverRoutes: ['school-admin', 'transport', 'driver-routes'] as const,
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
export function useSchoolExams(filters?: { classId?: string; examType?: string }) {
  return useQuery({
    queryKey: [...schoolAdminKeys.schoolExams, filters?.classId ?? 'all', filters?.examType ?? 'all'],
    queryFn: () => schoolAdminService.listSchoolExams(filters),
  });
}
export function useStaffList(enabled = true) {
  return useQuery({
    queryKey: schoolAdminKeys.staff,
    queryFn: () => schoolAdminService.listStaff(),
    enabled,
  });
}
export function useStaffDocuments(staffId: string | null) {
  return useQuery({
    queryKey: schoolAdminKeys.staffDocuments(staffId ?? 'none'),
    queryFn: () => schoolAdminService.listStaffDocuments(staffId!),
    enabled: Boolean(staffId),
  });
}
export function useStudentsList() {
  return useQuery({ queryKey: schoolAdminKeys.students, queryFn: () => schoolAdminService.listStudents() });
}
/** One page of students. The search runs on the server, over the whole school. */
export function useStudentsPage(query: { page: number; limit: number; search: string; classId: string }, enabled = true) {
  return useQuery({
    queryKey: [...schoolAdminKeys.students, 'page', query],
    queryFn: () => schoolAdminService.listStudentsPage(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}
export function useAnnouncements() {
  return useQuery({ queryKey: schoolAdminKeys.announcements, queryFn: () => schoolAdminService.listAnnouncements() });
}
export function useFeesOverview(enabled = true) {
  return useQuery({
    queryKey: schoolAdminKeys.feesOverview,
    queryFn: () => schoolAdminService.getFeesOverview(),
    enabled,
  });
}
export function useFeeStructures(enabled = true) {
  return useQuery({
    queryKey: schoolAdminKeys.feeStructures,
    queryFn: () => schoolAdminService.listFeeStructures(),
    enabled,
  });
}
export function useFeeDefaulters(enabled = true) {
  return useQuery({
    queryKey: schoolAdminKeys.feeDefaulters,
    queryFn: () => schoolAdminService.listFeeDefaulters(),
    enabled,
  });
}
export function useFeeReminders() {
  return useQuery({ queryKey: schoolAdminKeys.feeReminders, queryFn: () => schoolAdminService.listFeeReminders() });
}
export function useHrLeaves(enabled = true) {
  return useQuery({ queryKey: schoolAdminKeys.leaves, queryFn: () => schoolAdminService.listLeaves(), enabled });
}
export function useHrLeaveBalances() {
  return useQuery({ queryKey: schoolAdminKeys.leaveBalances, queryFn: () => schoolAdminService.listLeaveBalances() });
}
export function useStaffAttendance(filters?: { date?: string; month?: string }) {
  const key = `${filters?.date ?? ''}|${filters?.month ?? ''}`;
  return useQuery({
    queryKey: schoolAdminKeys.staffAttendance(key),
    queryFn: () => schoolAdminService.listStaffAttendance(filters),
  });
}
export function useSalaryStructures() {
  return useQuery({
    queryKey: schoolAdminKeys.salaryStructures,
    queryFn: () => schoolAdminService.listSalaryStructures(),
  });
}
export function useHolidays() {
  return useQuery({ queryKey: schoolAdminKeys.holidays, queryFn: () => schoolAdminService.listHolidays() });
}
export function usePayrollHistory() {
  return useQuery({ queryKey: schoolAdminKeys.payrollHistory, queryFn: () => schoolAdminService.listPayrollHistory() });
}
export function useExpensesData(filters?: { category?: string; month?: string }) {
  return useQuery({
    queryKey: [...schoolAdminKeys.expenses, filters?.category ?? 'all', filters?.month ?? 'all'],
    queryFn: () => schoolAdminService.listExpensesData(filters),
  });
}
export function useExpensesList() {
  return useQuery({ queryKey: schoolAdminKeys.expenses, queryFn: () => schoolAdminService.listExpenses() });
}
export function useExpenseCategories() {
  return useQuery({
    queryKey: schoolAdminKeys.expenseCategories,
    queryFn: () => schoolAdminService.listExpenseCategories(),
  });
}
export function useInventorySummary(filters?: { category?: string; month?: string }) {
  return useQuery({
    queryKey: [...schoolAdminKeys.inventorySummary, filters?.category ?? 'all', filters?.month ?? 'all'],
    queryFn: () => schoolAdminService.listInventorySummary(filters),
  });
}
export function useInventoryList() {
  return useQuery({ queryKey: schoolAdminKeys.inventory, queryFn: () => schoolAdminService.listInventory() });
}
export function useInventoryCategories() {
  return useQuery({
    queryKey: schoolAdminKeys.inventoryCategories,
    queryFn: () => schoolAdminService.listInventoryCategories(),
  });
}
export function useTransportRoutes() {
  return useQuery({ queryKey: schoolAdminKeys.routes, queryFn: () => schoolAdminService.listTransportRoutes() });
}
export function useBusAssignments(routeId?: string) {
  return useQuery({
    queryKey: [...schoolAdminKeys.busAssignments, routeId ?? 'all'],
    queryFn: () => schoolAdminService.listStudentBusAssignments(routeId),
  });
}
export function useMyDriverRoutes() {
  return useQuery({
    queryKey: schoolAdminKeys.driverRoutes,
    queryFn: () => schoolAdminService.getMyDriverRoutes(),
  });
}
export function useTeacherMappings() {
  return useQuery({ queryKey: schoolAdminKeys.mappings, queryFn: () => schoolAdminService.listTeacherMappings() });
}

// --- Mutations ---

export function useCreateAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateAcademicYearInput) => schoolAdminService.createYear(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.years }),
  });
}
export function useDeleteAcademicYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (yearId: string) => schoolAdminService.deleteYear(yearId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.years });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.classes });
    },
  });
}

export function useCreateClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateClassInput) => schoolAdminService.createClass(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.classes }),
  });
}
export function useDeleteClass() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (classId: string) => schoolAdminService.deleteClass(classId),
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
export function useDeleteSubject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (subjectId: string) => schoolAdminService.deleteSubject(subjectId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.subjects }),
  });
}

export function useCreateSchoolExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: Parameters<typeof schoolAdminService.createSchoolExam>[0]) =>
      schoolAdminService.createSchoolExam(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.schoolExams });
      // The marks page keeps its own list of the same exams.
      void qc.invalidateQueries({ queryKey: ['subject-teacher', 'exams'] });
    },
  });
}

export function useUpdateSchoolExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { examId: string; changes: Parameters<typeof schoolAdminService.updateSchoolExam>[1] }) =>
      schoolAdminService.updateSchoolExam(p.examId, p.changes),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.schoolExams });
      void qc.invalidateQueries({ queryKey: ['subject-teacher', 'exams'] });
    },
  });
}

export function useDeleteSchoolExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (examId: string) => schoolAdminService.deleteSchoolExam(examId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.schoolExams }),
  });
}

export function useCreateStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      p: CreateStaffInput & {
        pendingUploads?: PendingStaffUpload[];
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

export function useUploadStaffDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      staffId,
      file,
      documentType,
      title,
      documentNumberMasked,
      remarks,
    }: {
      staffId: string;
      file: File;
      documentType: StaffDocumentType;
      title?: string;
      documentNumberMasked?: string;
      remarks?: string;
    }) =>
      schoolAdminService.uploadStaffDocument(staffId, {
        file,
        documentType,
        title,
        documentNumberMasked,
        remarks,
      }),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staffDocuments(vars.staffId) });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staff });
    },
  });
}

export function useVerifyStaffDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      staffId,
      documentId,
      verificationStatus,
      remarks,
    }: {
      staffId: string;
      documentId: string;
      verificationStatus: StaffDocumentStatus;
      remarks?: string | null;
    }) =>
      schoolAdminService.verifyStaffDocument(staffId, documentId, {
        verificationStatus,
        remarks,
      }),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staffDocuments(vars.staffId) });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staff });
    },
  });
}

export function useDeleteStaffDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ staffId, documentId }: { staffId: string; documentId: string }) =>
      schoolAdminService.deleteStaffDocument(staffId, documentId),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staffDocuments(vars.staffId) });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staff });
    },
  });
}

export function useUpdateStaffPermissions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      staffId,
      departmentPermissions,
      department,
      isActive,
    }: {
      staffId: string;
      departmentPermissions: string[];
      department?: string | null;
      isActive?: boolean;
    }) =>
      schoolAdminService.updateStaffPermissions(staffId, {
        departmentPermissions,
        department,
        isActive,
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.staff }),
  });
}

export function useDeleteStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (staffId: string) => schoolAdminService.deleteStaff(staffId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staff });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.dashboard });
    },
  });
}

export function useAdmitStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: AdmitStudentInput) => schoolAdminService.admitStudent(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.students });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.dashboard });
    },
  });
}

export function useUpdateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: { studentId: string; changes: Partial<EditStudentInput> }) =>
      schoolAdminService.updateStudent(p.studentId, p.changes),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.students });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.dashboard });
    },
  });
}

export function useDeleteStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (studentId: string) => schoolAdminService.deleteStudent(studentId),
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
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.announcements });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.dashboard });
    },
  });
}

export function useDeleteAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (announcementId: string) => schoolAdminService.deleteAnnouncement(announcementId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.announcements });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.dashboard });
    },
  });
}

export function useCreateFeeStructure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateFeeStructureInput) => schoolAdminService.createFeeStructure(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.feeStructures }),
  });
}

export function useDeleteFeeStructure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (structureId: string) => schoolAdminService.deleteFeeStructure(structureId),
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

export function useDeleteFeeLedger() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ledgerId: string) => schoolAdminService.deleteFeeLedger(ledgerId),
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
    mutationFn: (p: {
      ledgerIds?: string[];
      bulkAllOverdue?: boolean;
      channels: Array<'sms' | 'whatsapp' | 'ivr_call' | 'call'>;
      message?: string;
    }) => schoolAdminService.dispatchDueReminders(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.feeDefaulters });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.feeReminders });
    },
  });
}

export function useRecordStaffAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: {
      staffId: string;
      attendanceDate: string;
      checkInTime?: string | null;
      checkOutTime?: string | null;
      status: StaffAttendanceItem['status'];
      remarks?: string | null;
    }) => schoolAdminService.recordStaffAttendance(p),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: ['school-admin', 'hr', 'attendance'] }),
  });
}

export function useDeleteStaffAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (attendanceId: string) => schoolAdminService.deleteStaffAttendance(attendanceId),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: ['school-admin', 'hr', 'attendance'] }),
  });
}

export function useApplyLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: HrLeaveInput) => schoolAdminService.applyLeave(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.leaves });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.leaveBalances });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.myLeaves });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.myLeaveBalance });
    },
  });
}

export function useMyLeaves(enabled = true) {
  return useQuery({
    queryKey: schoolAdminKeys.myLeaves,
    queryFn: () => schoolAdminService.listMyLeaves(),
    enabled,
  });
}

export function useMyLeaveBalance(year?: number, enabled = true) {
  return useQuery({
    queryKey: [...schoolAdminKeys.myLeaveBalance, year ?? 'current'],
    queryFn: () => schoolAdminService.getMyLeaveBalance(year),
    enabled,
  });
}

export function useUpdateLeaveStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ leaveId, status }: { leaveId: string; status: 'approved' | 'rejected' }) =>
      schoolAdminService.updateLeaveStatus(leaveId, status),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.leaves });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.leaveBalances });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.myLeaves });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.myLeaveBalance });
    },
  });
}

export function useDeleteLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (leaveId: string) => schoolAdminService.deleteLeave(leaveId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.leaves });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.leaveBalances });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.myLeaves });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.myLeaveBalance });
    },
  });
}

export function useUpsertSalaryStructure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      staffId,
      payload,
    }: {
      staffId: string;
      payload: {
        basicRupees: number;
        hraRupees: number;
        allowancesRupees: number;
        pfPercentage: number;
        esiPercentage: number;
        taxRupees: number;
        bankAccountNumber?: string;
        bankIfsc?: string;
        panNumber?: string;
      };
    }) => schoolAdminService.upsertSalaryStructure(staffId, payload),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.salaryStructures }),
  });
}

export function useCreateHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: {
      name: string;
      holidayDate: string;
      holidayType: 'public' | 'school' | 'optional';
      description?: string;
    }) => schoolAdminService.createHoliday(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.holidays }),
  });
}

export function useDeleteHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (holidayId: string) => schoolAdminService.deleteHoliday(holidayId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.holidays }),
  });
}

export function useGeneratePayroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: GeneratePayrollInput) => schoolAdminService.generatePayroll(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.payrollHistory }),
  });
}

export function useMarkPayrollPaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payrollId: string) => schoolAdminService.markPayrollPaid(payrollId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.payrollHistory }),
  });
}

export function useDeletePayrollRun() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payrollId: string) => schoolAdminService.deletePayrollRun(payrollId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.payrollHistory }),
  });
}

export function useCreateExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateExpenseInput) => schoolAdminService.createExpense(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.expenses });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.expenseCategories });
    },
  });
}

export function useAddExpenseCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => schoolAdminService.addExpenseCategory(name),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.expenseCategories });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.expenses });
    },
  });
}

export function useDeleteExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (expenseId: string) => schoolAdminService.deleteExpense(expenseId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.expenses }),
  });
}

export function useCreateInventoryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateInventoryInput) => schoolAdminService.createInventoryItem(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.inventory });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.inventorySummary });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.inventoryCategories });
    },
  });
}

export function useAddInventoryCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => schoolAdminService.addInventoryCategory(name),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.inventoryCategories });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.inventorySummary });
    },
  });
}

export function useAdjustInventoryStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, delta }: { itemId: string; delta: number }) =>
      schoolAdminService.adjustInventoryStock(itemId, delta),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.inventory });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.inventorySummary });
    },
  });
}

export function useDeleteInventoryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) => schoolAdminService.deleteInventoryItem(itemId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.inventory });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.inventorySummary });
    },
  });
}

export function useCreateTransportRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateRouteInput) => schoolAdminService.createTransportRoute(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.routes }),
  });
}

export function useDeleteTransportRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (routeId: string) => schoolAdminService.deleteTransportRoute(routeId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.routes });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.busAssignments });
    },
  });
}

export function useAssignStudentBus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: {
      studentId: string;
      routeId: string;
      pickupStopName: string;
      dropStopName: string;
    }) => schoolAdminService.assignStudentBus(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.busAssignments }),
  });
}

export function useDeleteStudentBusAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assignmentId: string) => schoolAdminService.deleteStudentBusAssignment(assignmentId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: schoolAdminKeys.busAssignments }),
  });
}

export function useSendBusGps() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: GpsPingInput) => schoolAdminService.sendBusGps(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.routes });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.driverRoutes });
    },
  });
}

export function useUpdateRouteTripStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      routeId,
      tripStatus,
    }: {
      routeId: string;
      tripStatus: 'idle' | 'pickup_started' | 'at_school' | 'drop_started' | 'completed';
    }) => schoolAdminService.updateRouteTripStatus(routeId, tripStatus),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.routes });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.driverRoutes });
    },
  });
}

export function useAddTeacherMapping() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: AssignTeacherMappingPayload) => schoolAdminService.addTeacherMapping(p),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.mappings });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.classes });
      // Teacher roles follow the mapping.
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staff });
      // A new subject teacher takes over the lessons in the timetable.
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.timetables });
    },
  });
}

export function useRemoveClassTeacher() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (classId: string) => schoolAdminService.removeClassTeacher(classId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.classes });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staff });
    },
  });
}

export function useDeleteTeacherMapping() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (assignmentId: string) => schoolAdminService.deleteTeacherMapping(assignmentId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.mappings });
      void qc.invalidateQueries({ queryKey: schoolAdminKeys.staff });
    },
  });
}
