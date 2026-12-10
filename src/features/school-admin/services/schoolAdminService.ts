import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { ApiError } from '@/api/errors';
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
import type {
  AcademicYearItem,
  AnnouncementItem,
  AssignTeacherMappingPayload,
  ClassSectionItem,
  DigitalReceiptDTO,
  ExpenseItem,
  FeeDefaulterItem,
  FeeOverviewSummary,
  FeeStructureItem,
  HrLeaveItem,
  InventoryItem,
  PayrollRecord,
  SchoolDashboardSummary,
  StaffDocumentRef,
  StaffMemberItem,
  StudentDirectoryItem,
  SubjectItem,
  TeacherAssignmentItem,
  TransportRouteItem,
} from '../types/schoolAdminTypes';

function extractList<T>(raw: unknown, keys: string[]): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const rec = raw as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(rec[key])) return rec[key] as T[];
    }
  }
  return [];
}

// TODO: wire backend endpoint when IVR/WhatsApp reminder dispatch log API is exposed in openapi.json
const mockReminderStatusByLedger = new Map<
  string,
  { ivrStatus: FeeDefaulterItem['ivrStatus']; whatsappStatus: FeeDefaulterItem['whatsappStatus'] }
>();

const mockStaffKycByEmail = new Map<
  string,
  {
    teachingSubject?: string;
    assignedClassTeacherClassId?: string;
    assignedClassTeacherLabel?: string;
    subjectClassIds?: string[];
    subjectClassLabels?: string[];
    aadhaarMasked?: string;
    panMasked?: string;
    documents?: StaffDocumentRef[];
  }
>();

const mockStudentKycByAdm = new Map<
  string,
  {
    dateOfBirth?: string;
    gender?: string;
    aadhaarMasked?: string;
    address?: string;
    documentsChecklist?: string[];
  }
>();

function maskAadhaar(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 12) return undefined;
  return `XXXX-XXXX-${digits.slice(8)}`;
}

function maskPan(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const upper = raw.trim().toUpperCase();
  if (upper.length !== 10) return undefined;
  return `${upper.slice(0, 5)}****${upper.slice(9)}`;
}

export const schoolAdminService = {
  async getDashboard(): Promise<SchoolDashboardSummary> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.dashboard);
    const studentsObj = (
      raw.students && typeof raw.students === 'object' ? raw.students : {}
    ) as Record<string, unknown>;
    const staffObj = (
      raw.staff && typeof raw.staff === 'object' ? raw.staff : {}
    ) as Record<string, unknown>;
    const classesObj = (
      raw.classes && typeof raw.classes === 'object' ? raw.classes : {}
    ) as Record<string, unknown>;
    const att = (raw.attendanceToday ?? raw.attendance ?? {}) as Record<string, unknown>;
    const fin = (raw.financeSummary ?? raw.finance ?? {}) as Record<string, unknown>;
    return {
      totalStudents: Number(studentsObj.total ?? raw.totalStudents ?? 0),
      totalStaff: Number(staffObj.total ?? raw.totalStaff ?? 0),
      totalClasses: Number(classesObj.total ?? raw.totalClasses ?? 0),
      attendanceToday: {
        present: Number(att.present ?? 0),
        absent: Number(att.absent ?? 0),
        markedPercentage: Number(att.markedPercentage ?? 0),
      },
      financeSummary: {
        totalCollectedMinor: Number(
          fin.totalCollectedMinorUnits ?? fin.totalCollectedMinor ?? raw.totalCollectedMinor ?? 0,
        ),
        pendingDuesMinor: Number(
          fin.pendingDuesMinorUnits ?? fin.pendingDuesMinor ?? raw.pendingDuesMinor ?? 0,
        ),
      },
    };
  },

  async listYears(): Promise<AcademicYearItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.years);
    return extractList<AcademicYearItem>(raw, ['years', 'academicYears', 'items']);
  },

  async createYear(payload: CreateAcademicYearInput): Promise<AcademicYearItem> {
    return apiRequest<AcademicYearItem>(API_ENDPOINTS.schoolAdmin.years, {
      method: 'POST',
      body: payload,
    });
  },

  async listClasses(): Promise<ClassSectionItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.classes);
    return extractList<ClassSectionItem>(raw, ['classes', 'items']);
  },

  async createClass(payload: CreateClassInput): Promise<ClassSectionItem> {
    return apiRequest<ClassSectionItem>(API_ENDPOINTS.schoolAdmin.classes, {
      method: 'POST',
      body: payload,
    });
  },

  async listSubjects(): Promise<SubjectItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.subjects);
    return extractList<SubjectItem>(raw, ['subjects', 'items']);
  },

  async createSubject(payload: CreateSubjectInput): Promise<SubjectItem> {
    return apiRequest<SubjectItem>(API_ENDPOINTS.schoolAdmin.subjects, {
      method: 'POST',
      body: payload,
    });
  },

  async listStaff(): Promise<StaffMemberItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.staff);
    const list = extractList<StaffMemberItem>(raw, ['staff', 'items']);
    return list.map((s) => {
      const kyc = mockStaffKycByEmail.get(s.email.toLowerCase());
      return kyc ? { ...s, ...kyc } : s;
    });
  },

  async createStaff(
    payload: CreateStaffInput & {
      documents?: StaffDocumentRef[];
      subjectClassIds?: string[];
      subjectClassLabels?: string[];
      assignedClassTeacherLabel?: string;
    },
  ): Promise<StaffMemberItem> {
    const secondaryRoles =
      payload.primaryRole === 'CLASS_TEACHER' && payload.secondarySubjectTeacher
        ? ['SUBJECT_TEACHER']
        : [];
    const coreBody = {
      employeeCode: payload.employeeCode,
      fullName: payload.fullName,
      email: payload.email,
      designation: payload.designation,
      primaryRole: payload.primaryRole,
      secondaryRoles,
    };
    const customPassword = payload.password?.trim();
    const requestBody = customPassword
      ? { ...coreBody, initialPassword: customPassword }
      : coreBody;

    let raw: Record<string, unknown>;
    try {
      raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.staff, {
        method: 'POST',
        body: requestBody,
      });
    } catch (err) {
      // Only retry on 400 validation error when optional initialPassword was rejected; never retry 500s on POST
      if (customPassword && err instanceof ApiError && err.status === 400) {
        raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.staff, {
          method: 'POST',
          body: coreBody,
        });
      } else {
        throw err;
      }
    }

    const staffObj = (
      raw.staff && typeof raw.staff === 'object' ? raw.staff : raw
    ) as StaffMemberItem;
    const creds = (raw.credential ?? raw.credentials ?? raw) as Record<string, unknown>;
    const tempPass =
      (typeof creds.temporaryPassword === 'string' && creds.temporaryPassword) ||
      (typeof creds.initialPassword === 'string' && creds.initialPassword) ||
      (typeof creds.password === 'string' && creds.password) ||
      customPassword ||
      undefined;

    const kycMeta = {
      teachingSubject: payload.teachingSubject?.trim() || undefined,
      assignedClassTeacherClassId: payload.assignedClassTeacherClassId || undefined,
      assignedClassTeacherLabel: payload.assignedClassTeacherLabel || undefined,
      subjectClassIds: payload.subjectClassIds,
      subjectClassLabels: payload.subjectClassLabels,
      aadhaarMasked: maskAadhaar(payload.aadhaarNumber),
      panMasked: maskPan(payload.panNumber),
      documents: payload.documents,
    };
    mockStaffKycByEmail.set(payload.email.toLowerCase(), kycMeta);
    return { ...staffObj, ...kycMeta, temporaryPassword: tempPass };
  },

  async listStudents(): Promise<StudentDirectoryItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.students);
    const list = extractList<StudentDirectoryItem>(raw, ['students', 'items']);
    return list.map((s) => {
      const kyc = mockStudentKycByAdm.get(s.admissionNumber);
      return kyc ? { ...s, ...kyc } : s;
    });
  },

  async admitStudent(
    payload: AdmitStudentInput & { documentsChecklist?: string[] },
  ): Promise<StudentDirectoryItem> {
    const coreBody: Record<string, unknown> = {
      admissionNumber: payload.admissionNumber,
      rollNumber: payload.rollNumber,
      fullName: payload.fullName,
      bloodGroup: payload.bloodGroup,
      classId: payload.classId || undefined,
      parentName: payload.parentName,
      parentPhone: payload.parentPhone,
      parentEmail: payload.parentEmail,
      createParentLogin: payload.createParentLogin,
    };
    const extendedBody: Record<string, unknown> = { ...coreBody };
    let hasExtraFields = false;

    if (payload.dateOfBirth) {
      extendedBody.dateOfBirth = payload.dateOfBirth;
      hasExtraFields = true;
    }
    if (payload.gender) {
      extendedBody.gender = payload.gender;
      hasExtraFields = true;
    }
    if (payload.aadhaarNumber?.trim()) {
      extendedBody.aadhaarNumber = payload.aadhaarNumber.replace(/\D/g, '');
      hasExtraFields = true;
    }
    if (payload.address?.trim()) {
      extendedBody.address = payload.address.trim();
      hasExtraFields = true;
    }
    if (payload.studentEmail?.trim()) {
      extendedBody.studentEmail = payload.studentEmail.trim();
      hasExtraFields = true;
    }
    if (payload.createStudentLogin) {
      extendedBody.createStudentLogin = true;
      hasExtraFields = true;
    }
    if (payload.studentPassword?.trim()) {
      extendedBody.studentPassword = payload.studentPassword.trim();
      hasExtraFields = true;
    }
    if (payload.parentPassword?.trim()) {
      extendedBody.parentPassword = payload.parentPassword.trim();
      hasExtraFields = true;
    }

    let raw: Record<string, unknown>;
    try {
      raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.students, {
        method: 'POST',
        body: extendedBody,
      });
    } catch (err) {
      if (hasExtraFields && err instanceof ApiError && err.status === 400) {
        raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.students, {
          method: 'POST',
          body: coreBody,
        });
      } else {
        throw err;
      }
    }
    const studentObj = (
      raw.student && typeof raw.student === 'object' ? raw.student : raw
    ) as StudentDirectoryItem;

    let studentCred: Record<string, unknown> = {};
    let parentCred: Record<string, unknown> = {};
    if (Array.isArray(raw.credentials)) {
      for (const item of raw.credentials) {
        if (item && typeof item === 'object') {
          const rec = item as Record<string, unknown>;
          if (rec.role === 'STUDENT') studentCred = rec;
          if (rec.role === 'PARENT') parentCred = rec;
        }
      }
    } else {
      const creds = (raw.credentials ?? raw.logins ?? raw) as Record<string, unknown>;
      parentCred = (creds.parent ?? {}) as Record<string, unknown>;
      studentCred = (creds.student ?? {}) as Record<string, unknown>;
    }

    const parentPasswordVal =
      (typeof parentCred.temporaryPassword === 'string' && parentCred.temporaryPassword) ||
      (typeof parentCred.password === 'string' && parentCred.password) ||
      (payload.parentPassword?.trim() ? payload.parentPassword.trim() : undefined);

    const studentPasswordVal =
      (typeof studentCred.temporaryPassword === 'string' && studentCred.temporaryPassword) ||
      (typeof studentCred.password === 'string' && studentCred.password) ||
      (payload.studentPassword?.trim() ? payload.studentPassword.trim() : undefined);

    const generatedCredentials =
      payload.createParentLogin ||
      payload.createStudentLogin ||
      parentPasswordVal ||
      studentPasswordVal
        ? {
            studentEmail:
              typeof studentCred.email === 'string'
                ? studentCred.email
                : payload.studentEmail?.trim() || undefined,
            studentPassword: studentPasswordVal,
            parentEmail:
              typeof parentCred.email === 'string' ? parentCred.email : payload.parentEmail,
            parentPassword: parentPasswordVal,
          }
        : undefined;

    const kycMeta = {
      dateOfBirth: payload.dateOfBirth || undefined,
      gender: payload.gender,
      aadhaarMasked: maskAadhaar(payload.aadhaarNumber),
      address: payload.address?.trim() || undefined,
      documentsChecklist: payload.documentsChecklist,
    };
    mockStudentKycByAdm.set(payload.admissionNumber, kycMeta);
    return { ...studentObj, ...kycMeta, generatedCredentials };
  },

  async listAnnouncements(): Promise<AnnouncementItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.announcements);
    const rows = extractList<Record<string, unknown>>(raw, ['announcements', 'items']);
    return rows.map((row) => ({
      id: String(row.id ?? ''),
      title: String(row.title ?? ''),
      body: String(row.body ?? ''),
      category: String(row.category ?? 'general'),
      targetAudience: (row.targetAudience as AnnouncementItem['targetAudience']) ?? 'all',
      createdAt: String(row.publishedAt ?? row.createdAt ?? new Date().toISOString()),
    }));
  },

  async createAnnouncement(payload: CreateAnnouncementInput): Promise<AnnouncementItem> {
    const row = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.announcements, {
      method: 'POST',
      body: payload,
    });
    return {
      id: String(row.id ?? ''),
      title: String(row.title ?? payload.title),
      body: String(row.body ?? payload.body),
      category: String(row.category ?? payload.category),
      targetAudience: (row.targetAudience as AnnouncementItem['targetAudience']) ?? payload.targetAudience,
      createdAt: String(row.publishedAt ?? row.createdAt ?? new Date().toISOString()),
    };
  },

  async getFeesOverview(): Promise<FeeOverviewSummary> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.feesOverview);
    return {
      totalCollectedMinor: Number(
        raw.totalCollectedMinorUnits ?? raw.totalCollectedMinor ?? raw.collectedMinorUnits ?? 0,
      ),
      totalBilledMinor: Number(
        raw.totalBilledMinorUnits ?? raw.totalBilledMinor ?? raw.billedMinorUnits ?? 0,
      ),
      pendingDuesMinor: Number(
        raw.totalPendingMinorUnits ?? raw.pendingDuesMinor ?? raw.pendingMinorUnits ?? 0,
      ),
      defaulterCount: Number(raw.defaulterCount ?? 0),
    };
  },

  async listFeeStructures(): Promise<FeeStructureItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.feeStructures);
    return extractList<FeeStructureItem>(raw, ['structures', 'feeStructures', 'items']);
  },

  async createFeeStructure(payload: CreateFeeStructureInput): Promise<FeeStructureItem> {
    return apiRequest<FeeStructureItem>(API_ENDPOINTS.schoolAdmin.feeStructures, {
      method: 'POST',
      body: payload,
    });
  },

  async assignFeeLedger(payload: AssignFeeLedgerInput): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.assignFeeLedger, {
      method: 'POST',
      body: {
        feeStructureId: payload.feeStructureId,
        classId: payload.classId || undefined,
        studentId: payload.studentId || undefined,
      },
    });
  },

  async listFeeDefaulters(): Promise<FeeDefaulterItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.feeDefaulters);
    const list = extractList<Record<string, unknown>>(raw, ['defaulters', 'items']);
    return list.map((d) => {
      const ledgerId = String(d.ledgerId ?? d.id ?? '');
      const override = mockReminderStatusByLedger.get(ledgerId);
      return {
        ledgerId,
        studentId: String(d.studentId ?? ''),
        studentName: String(d.studentName ?? 'Student'),
        admissionNumber: typeof d.admissionNumber === 'string' ? d.admissionNumber : undefined,
        className: typeof d.className === 'string' ? d.className : undefined,
        parentName: typeof d.parentName === 'string' ? d.parentName : undefined,
        parentPhone: typeof d.parentPhone === 'string' ? d.parentPhone : undefined,
        dueAmountMinorUnits: Number(
          d.balanceMinorUnits ?? d.dueAmountMinorUnits ?? d.amountDueMinorUnits ?? 0,
        ),
        dueDate: String(d.dueDate ?? ''),
        ...(override ?? {}),
      };
    });
  },

  async recordOfflinePayment(payload: OfflinePaymentValues): Promise<DigitalReceiptDTO> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.offlinePayment, {
      method: 'POST',
      body: payload,
    });
    const receiptNumber = String(raw.receiptNumber ?? '');
    if (receiptNumber) {
      try {
        return await schoolAdminService.getReceipt(receiptNumber);
      } catch {
        // Fallback to payment row if receipt lookup fails
      }
    }
    return {
      receiptNumber,
      studentName: String(raw.studentName ?? 'Student'),
      amountMinorUnits: Number(raw.amountPaidMinorUnits ?? raw.amountMinorUnits ?? payload.amountMinorUnits),
      paymentMethod: String(raw.paymentMethod ?? payload.paymentMethod),
      paidAt: String(raw.paidAt ?? new Date().toISOString()),
      categoryName: typeof raw.feeTitle === 'string' ? raw.feeTitle : undefined,
    };
  },

  async getReceipt(receiptNumber: string): Promise<DigitalReceiptDTO> {
    const raw = await apiRequest<Record<string, unknown>>(
      API_ENDPOINTS.schoolAdmin.receipt(receiptNumber),
    );
    return {
      receiptNumber: String(raw.receiptNumber ?? receiptNumber),
      studentName: String(raw.studentName ?? 'Student'),
      amountMinorUnits: Number(raw.amountPaidMinorUnits ?? raw.amountMinorUnits ?? 0),
      paymentMethod: String(raw.paymentMethod ?? 'cash'),
      paidAt: String(raw.paidAt ?? new Date().toISOString()),
      categoryName:
        typeof raw.feeTitle === 'string'
          ? raw.feeTitle
          : typeof raw.categoryName === 'string'
            ? raw.categoryName
            : typeof raw.category === 'string'
              ? raw.category
              : undefined,
    };
  },

  // TODO: wire backend endpoint (e.g. POST /api/v1/fees/reminders/dispatch)
  async dispatchDueReminder(
    ledgerId: string,
    channel: 'ivr' | 'whatsapp' | 'both',
  ): Promise<void> {
    const prev = mockReminderStatusByLedger.get(ledgerId) ?? {
      ivrStatus: 'not_sent',
      whatsappStatus: 'not_sent',
    };
    mockReminderStatusByLedger.set(ledgerId, {
      ivrStatus: channel === 'ivr' || channel === 'both' ? 'queued' : prev.ivrStatus,
      whatsappStatus:
        channel === 'whatsapp' || channel === 'both' ? 'delivered' : prev.whatsappStatus,
    });
    return Promise.resolve();
  },

  async listLeaves(): Promise<HrLeaveItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrLeaves);
    return extractList<HrLeaveItem>(raw, ['leaves', 'items']);
  },

  async applyLeave(payload: HrLeaveInput): Promise<HrLeaveItem> {
    const startMs = Date.parse(payload.startDate);
    const endMs = Date.parse(payload.endDate);
    const daysCount =
      Number.isFinite(startMs) && Number.isFinite(endMs) && endMs >= startMs
        ? Math.min(60, Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1))
        : 1;

    return apiRequest<HrLeaveItem>(API_ENDPOINTS.schoolAdmin.hrLeaves, {
      method: 'POST',
      body: {
        staffId: payload.staffId,
        leaveType: payload.leaveType,
        startDate: payload.startDate,
        endDate: payload.endDate,
        daysCount,
        reason: payload.reason,
      },
    });
  },

  async updateLeaveStatus(leaveId: string, status: 'approved' | 'rejected'): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrLeaveReview(leaveId), {
      method: 'PATCH',
      body: { status },
    });
  },

  async generatePayroll(payload: GeneratePayrollInput): Promise<PayrollRecord> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.generatePayroll, {
      method: 'POST',
      body: payload,
    });
    return {
      id: String(raw.id ?? ''),
      staffId: String(raw.staffId ?? payload.staffId),
      staffName: typeof raw.staffName === 'string' ? raw.staffName : undefined,
      payMonth: String(raw.payMonth ?? payload.payMonth),
      grossMinorUnits: Number(raw.grossMinorUnits ?? payload.grossMinorUnits),
      lopDeductionMinor: Number(raw.lopDeductionMinorUnits ?? raw.lopDeductionMinor ?? 0),
      pfDeductionMinor: Number(raw.pfDeductionMinorUnits ?? raw.pfDeductionMinor ?? 0),
      netPayMinorUnits: Number(raw.netMinorUnits ?? raw.netPayMinorUnits ?? 0),
      generatedAt: String(raw.createdAt ?? raw.generatedAt ?? new Date().toISOString()),
    };
  },

  async listPayrollHistory(): Promise<PayrollRecord[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrPayroll);
    const rows = extractList<Record<string, unknown>>(raw, ['runs', 'payroll', 'items']);
    return rows.map((row) => ({
      id: String(row.id ?? ''),
      staffId: String(row.staffId ?? ''),
      staffName: typeof row.staffName === 'string' ? row.staffName : undefined,
      payMonth: String(row.payMonth ?? ''),
      grossMinorUnits: Number(row.grossMinorUnits ?? 0),
      lopDeductionMinor: Number(row.lopDeductionMinorUnits ?? row.lopDeductionMinor ?? 0),
      pfDeductionMinor: Number(row.pfDeductionMinorUnits ?? row.pfDeductionMinor ?? 0),
      netPayMinorUnits: Number(row.netMinorUnits ?? row.netPayMinorUnits ?? 0),
      generatedAt: String(row.createdAt ?? row.generatedAt ?? new Date().toISOString()),
    }));
  },

  async listExpenses(): Promise<ExpenseItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.expenses);
    const rows = extractList<Record<string, unknown>>(raw, ['expenses', 'items']);
    return rows.map((row) => ({
      id: String(row.id ?? ''),
      title: String(row.description ?? row.title ?? ''),
      category: String(row.category ?? 'other'),
      amountMinorUnits: Number(row.amountMinorUnits ?? 0),
      incurredOn: String(row.expenseDate ?? row.incurredOn ?? ''),
      notes: typeof row.vendorName === 'string' ? row.vendorName : undefined,
    }));
  },

  async createExpense(payload: CreateExpenseInput): Promise<ExpenseItem> {
    const row = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.expenses, {
      method: 'POST',
      body: {
        category: payload.category,
        description: payload.title,
        amountMinorUnits: payload.amountMinorUnits,
        expenseDate: payload.incurredOn,
        vendorName: payload.notes?.trim() || undefined,
      },
    });
    return {
      id: String(row.id ?? ''),
      title: String(row.description ?? payload.title),
      category: String(row.category ?? payload.category),
      amountMinorUnits: Number(row.amountMinorUnits ?? payload.amountMinorUnits),
      incurredOn: String(row.expenseDate ?? payload.incurredOn),
      notes: typeof row.vendorName === 'string' ? row.vendorName : payload.notes,
    };
  },

  async listInventory(): Promise<InventoryItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.inventory);
    const rows = extractList<Record<string, unknown>>(raw, ['inventory', 'items']);
    return rows.map((row) => ({
      id: String(row.id ?? ''),
      sku: String(row.sku ?? ''),
      name: String(row.name ?? ''),
      category: String(row.category ?? ''),
      quantity: Number(row.quantityInStock ?? row.quantity ?? 0),
      reorderLevel: Number(row.reorderLevel ?? 0),
      unitPriceMinorUnits: Number(row.unitCostMinorUnits ?? row.unitPriceMinorUnits ?? 0),
    }));
  },

  async createInventoryItem(payload: CreateInventoryInput): Promise<InventoryItem> {
    const row = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.inventory, {
      method: 'POST',
      body: {
        sku: payload.sku,
        name: payload.name,
        category: payload.category,
        quantityInStock: payload.quantity,
        reorderLevel: payload.reorderLevel,
        unitCostMinorUnits: payload.unitPriceMinorUnits,
      },
    });
    return {
      id: String(row.id ?? ''),
      sku: String(row.sku ?? payload.sku),
      name: String(row.name ?? payload.name),
      category: String(row.category ?? payload.category),
      quantity: Number(row.quantityInStock ?? payload.quantity),
      reorderLevel: Number(row.reorderLevel ?? payload.reorderLevel),
      unitPriceMinorUnits: Number(row.unitCostMinorUnits ?? payload.unitPriceMinorUnits),
    };
  },

  async listTransportRoutes(): Promise<TransportRouteItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.transportRoutes);
    const rows = extractList<Record<string, unknown>>(raw, ['routes', 'items']);
    return rows.map((row) => {
      const rawStops = Array.isArray(row.stops) ? row.stops : [];
      const stops = rawStops
        .map((s) => {
          if (typeof s === 'string') return s;
          if (s && typeof s === 'object' && 'name' in s) {
            return String((s as { name: unknown }).name);
          }
          return '';
        })
        .filter(Boolean);

      return {
        id: String(row.id ?? ''),
        routeCode: typeof row.routeCode === 'string' ? row.routeCode : undefined,
        routeName: String(row.routeName ?? ''),
        busNumber: String(row.vehicleNumber ?? row.busNumber ?? ''),
        driverName: String(row.driverName ?? ''),
        driverPhone: String(row.driverPhone ?? ''),
        stops,
      };
    });
  },

  async createTransportRoute(payload: CreateRouteInput): Promise<TransportRouteItem> {
    const stopNames = payload.stopsText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);
    const stops = stopNames.map((name, idx) => ({
      name,
      seq: idx + 1,
      lat: 13.0067,
      lng: 80.2573,
      etaMinutes: (idx + 1) * 10,
    }));

    const row = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.transportRoutes, {
      method: 'POST',
      body: {
        routeCode: payload.routeCode.trim().toUpperCase(),
        routeName: payload.routeName,
        vehicleNumber: payload.busNumber.trim().toUpperCase(),
        driverName: payload.driverName,
        driverPhone: payload.driverPhone,
        stops,
      },
    });
    return {
      id: String(row.id ?? ''),
      routeCode: String(row.routeCode ?? payload.routeCode),
      routeName: String(row.routeName ?? payload.routeName),
      busNumber: String(row.vehicleNumber ?? payload.busNumber),
      driverName: String(row.driverName ?? payload.driverName),
      driverPhone: String(row.driverPhone ?? payload.driverPhone),
      stops: stopNames,
    };
  },

  async sendBusGps(payload: GpsPingInput): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.transportGps(payload.routeId), {
      method: 'POST',
      body: {
        latitude: payload.latitude,
        longitude: payload.longitude,
        speedKmh: payload.speedKmh,
        heading: payload.heading,
      },
    });
  },

  async listTeacherMappings(): Promise<TeacherAssignmentItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.assignments);
    return extractList<TeacherAssignmentItem>(raw, ['assignments', 'items']);
  },

  async addTeacherMapping(payload: AssignTeacherMappingPayload): Promise<void> {
    if (payload.roleType === 'CLASS_TEACHER') {
      await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.classTeacher(payload.classId), {
        method: 'PATCH',
        body: { classTeacherStaffId: payload.staffId },
      });
      return;
    }
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.assignments, {
      method: 'POST',
      body: {
        academicYearId: payload.academicYearId,
        classId: payload.classId,
        subjectId: payload.subjectId,
        staffId: payload.staffId,
      },
    });
  },
};
