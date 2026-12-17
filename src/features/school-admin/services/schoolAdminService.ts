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
  DriverRouteItem,
  ExpenseItem,
  ExpensesResponse,
  FeeDefaulterItem,
  FeeOverviewSummary,
  FeeReminderLogItem,
  FeeStructureItem,
  HrLeaveItem,
  InventoryItem,
  InventorySummaryResponse,
  PayrollRecord,
  PendingStaffUpload,
  PresignedDocumentUrlResponse,
  SchoolDashboardSummary,
  SchoolExamItem,
  SchoolHolidayItem,
  StaffAttendanceItem,
  StaffDocumentItem,
  StaffDocumentStatus,
  StaffDocumentType,
  StaffLeaveBalanceItem,
  StaffMemberItem,
  StaffSalaryStructureItem,
  StudentBusAssignmentItem,
  StudentDirectoryItem,
  SubjectItem,
  TeacherAssignmentItem,
  TimetableSlotItem,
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

function mapExpenseRow(row: Record<string, unknown>): ExpenseItem {
  return {
    id: String(row.id ?? ''),
    title: String(row.description ?? row.title ?? ''),
    category: String(row.category ?? 'Other'),
    amountMinorUnits: Number(row.amountMinorUnits ?? 0),
    incurredOn: String(row.expenseDate ?? row.incurredOn ?? ''),
    vendorName: typeof row.vendorName === 'string' ? row.vendorName : undefined,
    invoiceRef: typeof row.invoiceRef === 'string' ? row.invoiceRef : undefined,
    notes: typeof row.vendorName === 'string' ? row.vendorName : undefined,
  };
}

function mapInventoryRow(row: Record<string, unknown>): InventoryItem {
  const quantity = Number(row.quantityInStock ?? row.quantity ?? 0);
  const reorderLevel = Number(row.reorderLevel ?? 0);
  return {
    id: String(row.id ?? ''),
    sku: String(row.sku ?? ''),
    name: String(row.name ?? ''),
    category: String(row.category ?? 'Other'),
    quantity,
    reorderLevel,
    unitPriceMinorUnits: Number(row.unitCostMinorUnits ?? row.unitPriceMinorUnits ?? 0),
    purchaseDate:
      typeof row.purchaseDate === 'string'
        ? row.purchaseDate
        : typeof row.createdAt === 'string'
          ? row.createdAt.slice(0, 10)
          : null,
    isLowStock: Boolean(row.isLowStock ?? quantity <= reorderLevel),
    createdAt: typeof row.createdAt === 'string' ? row.createdAt : undefined,
  };
}

function mapRouteRow(row: Record<string, unknown>): TransportRouteItem {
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
    driverStaffId: typeof row.driverStaffId === 'string' ? row.driverStaffId : null,
    tripStatus: typeof row.tripStatus === 'string' ? row.tripStatus : 'idle',
    stops,
  };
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

  // --- Academic Years, Classes, Subjects, Timetables ---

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

  async deleteYear(yearId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.yearDetail(yearId), { method: 'DELETE' });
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

  async deleteClass(classId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.classDetail(classId), { method: 'DELETE' });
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

  async deleteSubject(subjectId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.subjectDetail(subjectId), {
      method: 'DELETE',
    });
  },

  async getClassTimetable(classId: string): Promise<TimetableSlotItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.classTimetable(classId));
    return extractList<TimetableSlotItem>(raw, ['slots', 'items']);
  },

  async replaceClassTimetable(
    classId: string,
    slots: Array<{
      subjectId: string;
      staffId: string;
      dayOfWeek: number;
      periodNumber: number;
      startTime: string;
      endTime: string;
      roomNumber?: string | null;
    }>,
  ): Promise<TimetableSlotItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.classTimetable(classId), {
      method: 'PUT',
      body: { slots },
    });
    return extractList<TimetableSlotItem>(raw, ['slots', 'items']);
  },

  async deleteTimetableSlot(classId: string, slotId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.classTimetableSlot(classId, slotId), {
      method: 'DELETE',
    });
  },

  // --- School-Wide Exam Timetable ---

  async listSchoolExams(filters?: {
    classId?: string;
    subjectId?: string;
    examType?: string;
  }): Promise<SchoolExamItem[]> {
    const params = new URLSearchParams();
    if (filters?.classId) params.set('classId', filters.classId);
    if (filters?.subjectId) params.set('subjectId', filters.subjectId);
    if (filters?.examType) params.set('examType', filters.examType);
    const qs = params.toString();
    const raw = await apiRequest<unknown>(
      `${API_ENDPOINTS.teachers.examsTimetable}${qs ? `?${qs}` : ''}`,
    );
    return extractList<SchoolExamItem>(raw, ['exams', 'items']);
  },

  async createSchoolExam(payload: {
    academicYearId: string;
    classId: string;
    subjectId: string;
    title: string;
    examType: SchoolExamItem['examType'];
    examDate: string;
    startTime?: string | null;
    endTime?: string | null;
    roomNumber?: string | null;
    invigilatorStaffId?: string | null;
    instructions?: string | null;
    maxMarks: number;
    sections: { label: string; marksPerQuestion: number; questionCount: number }[];
    chapterTopic?: string | null;
  }): Promise<SchoolExamItem> {
    return apiRequest<SchoolExamItem>(API_ENDPOINTS.teachers.exams, {
      method: 'POST',
      body: payload,
    });
  },

  async deleteSchoolExam(examId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.examDetail(examId), { method: 'DELETE' });
  },

  // --- Staff & Sub-Admin Permissions ---

  async listStaff(): Promise<StaffMemberItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.staff);
    const list = extractList<StaffMemberItem>(raw, ['staff', 'items']);
    return list.map((s) => ({
      ...s,
      departmentPermissions: Array.isArray(s.departmentPermissions)
        ? s.departmentPermissions
        : [],
      secondaryRoles: Array.isArray(s.secondaryRoles) ? s.secondaryRoles : [],
      documents: Array.isArray(s.documents) ? s.documents : [],
    }));
  },

  async createStaff(
    payload: CreateStaffInput & {
      pendingUploads?: PendingStaffUpload[];
      subjectClassIds?: string[];
      subjectClassLabels?: string[];
      assignedClassTeacherLabel?: string;
    },
  ): Promise<StaffMemberItem> {
    const secondaryRoles =
      payload.primaryRole === 'CLASS_TEACHER' && payload.secondarySubjectTeacher
        ? ['SUBJECT_TEACHER']
        : [];
    const aadhaarClean = payload.aadhaarNumber?.replace(/[\s-]+/g, '').trim();
    const panClean = payload.panNumber?.trim().toUpperCase();
    const coreBody: Record<string, unknown> = {
      employeeCode: payload.employeeCode,
      fullName: payload.fullName,
      email: payload.email,
      ...(payload.phone?.trim() ? { phone: payload.phone.trim() } : {}),
      designation: payload.designation,
      ...(payload.department?.trim() ? { department: payload.department.trim() } : {}),
      primaryRole: payload.primaryRole,
      secondaryRoles,
      departmentPermissions:
        payload.primaryRole === 'SUB_ADMIN' ? payload.departmentPermissions : [],
      ...(aadhaarClean ? { aadhaarNumber: aadhaarClean } : {}),
      ...(panClean ? { panNumber: panClean } : {}),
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

    const uploadedDocs: StaffDocumentItem[] = [];
    const uploadWarnings: string[] = [];
    if (staffObj.id && payload.pendingUploads && payload.pendingUploads.length > 0) {
      for (const item of payload.pendingUploads) {
        try {
          const uploaded = await this.uploadStaffDocument(staffObj.id, {
            file: item.file,
            documentType: item.documentType,
            title: item.title,
            documentNumberMasked:
              item.documentType === 'aadhaar'
                ? staffObj.aadhaarMasked ?? maskAadhaar(aadhaarClean)
                : item.documentType === 'pan'
                  ? staffObj.panMasked ?? undefined
                  : undefined,
          });
          uploadedDocs.push(uploaded);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Upload failed';
          uploadWarnings.push(`${item.file.name}: ${msg}`);
        }
      }
    }

    return {
      ...staffObj,
      departmentPermissions: Array.isArray(staffObj.departmentPermissions)
        ? staffObj.departmentPermissions
        : payload.departmentPermissions,
      teachingSubject: payload.teachingSubject?.trim() || undefined,
      assignedClassTeacherClassId: payload.assignedClassTeacherClassId || undefined,
      assignedClassTeacherLabel: payload.assignedClassTeacherLabel || undefined,
      subjectClassIds: payload.subjectClassIds,
      subjectClassLabels: payload.subjectClassLabels,
      documents: uploadedDocs,
      documentsCount: uploadedDocs.length,
      ...(uploadWarnings.length > 0 ? { uploadWarnings } : {}),
      temporaryPassword: tempPass,
    };
  },

  async listStaffDocuments(staffId: string): Promise<StaffDocumentItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.staffDocuments(staffId));
    return extractList<StaffDocumentItem>(raw, ['documents', 'items']);
  },

  async uploadStaffDocument(
    staffId: string,
    payload: {
      file: File;
      documentType: StaffDocumentType;
      title?: string;
      documentNumberMasked?: string;
      remarks?: string;
    },
  ): Promise<StaffDocumentItem> {
    const formData = new FormData();
    formData.append('file', payload.file);
    formData.append('documentType', payload.documentType);
    if (payload.title?.trim()) formData.append('title', payload.title.trim());
    if (payload.documentNumberMasked?.trim()) {
      formData.append('documentNumberMasked', payload.documentNumberMasked.trim());
    }
    if (payload.remarks?.trim()) formData.append('remarks', payload.remarks.trim());

    return apiRequest<StaffDocumentItem>(API_ENDPOINTS.schoolAdmin.staffDocuments(staffId), {
      method: 'POST',
      body: formData,
    });
  },

  async getStaffDocumentUrl(
    staffId: string,
    documentId: string,
    disposition: 'inline' | 'attachment' = 'inline',
  ): Promise<PresignedDocumentUrlResponse> {
    return apiRequest<PresignedDocumentUrlResponse>(
      API_ENDPOINTS.schoolAdmin.staffDocumentUrl(staffId, documentId),
      { query: { disposition } },
    );
  },

  async verifyStaffDocument(
    staffId: string,
    documentId: string,
    payload: { verificationStatus: StaffDocumentStatus; remarks?: string | null },
  ): Promise<StaffDocumentItem> {
    return apiRequest<StaffDocumentItem>(
      API_ENDPOINTS.schoolAdmin.staffDocumentDetail(staffId, documentId),
      {
        method: 'PATCH',
        body: payload,
      },
    );
  },

  async deleteStaffDocument(staffId: string, documentId: string): Promise<void> {
    await apiRequest<unknown>(
      API_ENDPOINTS.schoolAdmin.staffDocumentDetail(staffId, documentId),
      { method: 'DELETE' },
    );
  },

  async updateStaffPermissions(
    staffId: string,
    payload: { departmentPermissions: string[]; department?: string | null; isActive?: boolean },
  ): Promise<StaffMemberItem> {
    return apiRequest<StaffMemberItem>(API_ENDPOINTS.schoolAdmin.staffPermissions(staffId), {
      method: 'PATCH',
      body: payload,
    });
  },

  async deleteStaff(staffId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.staffDetail(staffId), {
      method: 'DELETE',
    });
  },

  // --- Students ---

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

  async deleteStudent(studentId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.studentDetail(studentId), {
      method: 'DELETE',
    });
  },

  // --- Announcements ---

  async listAnnouncements(): Promise<AnnouncementItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.announcements);
    const rows = extractList<Record<string, unknown>>(raw, ['announcements', 'items']);
    return rows.map((row) => ({
      id: String(row.id ?? ''),
      title: String(row.title ?? ''),
      body: String(row.body ?? ''),
      category: String(row.category ?? 'general'),
      targetAudience: (row.targetAudience as AnnouncementItem['targetAudience']) ?? 'all',
      targetClassId: typeof row.targetClassId === 'string' ? row.targetClassId : null,
      expiresAt: typeof row.expiresAt === 'string' ? row.expiresAt : null,
      createdAt: String(row.publishedAt ?? row.createdAt ?? new Date().toISOString()),
    }));
  },

  async createAnnouncement(payload: CreateAnnouncementInput): Promise<AnnouncementItem> {
    const body: Record<string, unknown> = {
      title: payload.title,
      body: payload.body,
      category: payload.category,
      targetAudience: payload.targetAudience,
      ...(payload.targetClassId ? { targetClassId: payload.targetClassId } : {}),
      ...(payload.expiresAt ? { expiresAt: new Date(payload.expiresAt).toISOString() } : {}),
    };
    const row = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.announcements, {
      method: 'POST',
      body,
    });
    return {
      id: String(row.id ?? ''),
      title: String(row.title ?? payload.title),
      body: String(row.body ?? payload.body),
      category: String(row.category ?? payload.category),
      targetAudience:
        (row.targetAudience as AnnouncementItem['targetAudience']) ?? payload.targetAudience,
      targetClassId: typeof row.targetClassId === 'string' ? row.targetClassId : null,
      expiresAt: typeof row.expiresAt === 'string' ? row.expiresAt : null,
      createdAt: String(row.publishedAt ?? row.createdAt ?? new Date().toISOString()),
    };
  },

  async deleteAnnouncement(announcementId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.announcementDetail(announcementId), {
      method: 'DELETE',
    });
  },

  // --- Fees, Dues & Parent Reminder Dispatch ---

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
      body: {
        academicYearId: payload.academicYearId,
        category: payload.category,
        name: payload.name,
        amountMinorUnits: Math.round(payload.amountRupees * 100),
        dueDate: payload.dueDate,
      },
    });
  },

  async deleteFeeStructure(structureId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.feeStructureDetail(structureId), {
      method: 'DELETE',
    });
  },

  async assignFeeLedger(payload: AssignFeeLedgerInput): Promise<{ assignedCount?: number }> {
    return apiRequest<{ assignedCount?: number }>(API_ENDPOINTS.schoolAdmin.assignFeeLedger, {
      method: 'POST',
      body: {
        feeStructureId: payload.feeStructureId,
        classId: payload.classId || undefined,
        studentId: payload.studentId || undefined,
      },
    });
  },

  async deleteFeeLedger(ledgerId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.feeLedgerDetail(ledgerId), {
      method: 'DELETE',
    });
  },

  async listFeeDefaulters(): Promise<FeeDefaulterItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.feeDefaulters);
    const list = extractList<Record<string, unknown>>(raw, ['defaulters', 'items']);
    return list.map((d) => ({
      ledgerId: String(d.ledgerId ?? d.id ?? ''),
      studentId: String(d.studentId ?? ''),
      studentName: String(d.studentName ?? 'Student'),
      admissionNumber: typeof d.admissionNumber === 'string' ? d.admissionNumber : undefined,
      className: typeof d.className === 'string' ? d.className : undefined,
      parentName: typeof d.parentName === 'string' ? d.parentName : undefined,
      parentPhone: typeof d.parentPhone === 'string' ? d.parentPhone : undefined,
      title: typeof d.title === 'string' ? d.title : undefined,
      category: typeof d.category === 'string' ? d.category : undefined,
      dueAmountMinorUnits: Number(
        d.balanceMinorUnits ?? d.dueAmountMinorUnits ?? d.amountDueMinorUnits ?? 0,
      ),
      amountDueMinorUnits: Number(d.amountDueMinorUnits ?? 0),
      amountPaidMinorUnits: Number(d.amountPaidMinorUnits ?? 0),
      status: typeof d.status === 'string' ? d.status : undefined,
      dueDate: String(d.dueDate ?? ''),
      reminderCount: Number(d.reminderCount ?? 0),
      lastReminderChannel: typeof d.lastReminderChannel === 'string' ? d.lastReminderChannel : null,
      lastReminderAt: typeof d.lastReminderAt === 'string' ? d.lastReminderAt : null,
    }));
  },

  async dispatchDueReminders(payload: {
    ledgerIds?: string[];
    bulkAllOverdue?: boolean;
    channels: Array<'sms' | 'whatsapp' | 'ivr_call' | 'call'>;
    message?: string;
  }): Promise<{ dispatchedCount: number; logs: FeeReminderLogItem[] }> {
    return apiRequest<{ dispatchedCount: number; logs: FeeReminderLogItem[] }>(
      API_ENDPOINTS.schoolAdmin.feeRemindersDispatch,
      {
        method: 'POST',
        body: payload,
      },
    );
  },

  async listFeeReminders(): Promise<FeeReminderLogItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.feeReminders);
    return extractList<FeeReminderLogItem>(raw, ['logs', 'reminders', 'items']);
  },

  async recordOfflinePayment(payload: OfflinePaymentValues): Promise<DigitalReceiptDTO> {
    const amountMinorUnits = Math.round(payload.amountRupees * 100);
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.offlinePayment, {
      method: 'POST',
      body: {
        ledgerId: payload.ledgerId,
        amountMinorUnits,
        paymentMethod: payload.paymentMethod,
      },
    });
    const receiptNumber = String(raw.receiptNumber ?? '');
    if (receiptNumber) {
      try {
        return await schoolAdminService.getReceipt(receiptNumber);
      } catch {
        // Fallback to payment row
      }
    }
    return {
      receiptNumber,
      studentName: String(raw.studentName ?? 'Student'),
      amountMinorUnits: Number(raw.amountPaidMinorUnits ?? raw.amountMinorUnits ?? amountMinorUnits),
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

  // --- HR: Staff Attendance (In/Out), Leaves, Balances, Salary Structures, Holidays, Payroll ---

  async listStaffAttendance(filters?: { date?: string; month?: string }): Promise<StaffAttendanceItem[]> {
    const params = new URLSearchParams();
    if (filters?.date) params.set('date', filters.date);
    if (filters?.month) params.set('month', filters.month);
    const qs = params.toString();
    const raw = await apiRequest<unknown>(
      `${API_ENDPOINTS.schoolAdmin.hrAttendance}${qs ? `?${qs}` : ''}`,
    );
    return extractList<StaffAttendanceItem>(raw, ['attendance', 'items']);
  },

  async recordStaffAttendance(payload: {
    staffId: string;
    attendanceDate: string;
    checkInTime?: string | null;
    checkOutTime?: string | null;
    status: StaffAttendanceItem['status'];
    remarks?: string | null;
  }): Promise<unknown> {
    return apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrAttendance, {
      method: 'POST',
      body: payload,
    });
  },

  async deleteStaffAttendance(attendanceId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrAttendanceDetail(attendanceId), {
      method: 'DELETE',
    });
  },

  async listLeaves(): Promise<HrLeaveItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrLeaves);
    return extractList<HrLeaveItem>(raw, ['leaves', 'items']);
  },

  async listLeaveBalances(year?: number): Promise<StaffLeaveBalanceItem[]> {
    const qs = year ? `?year=${year}` : '';
    const raw = await apiRequest<unknown>(`${API_ENDPOINTS.schoolAdmin.hrLeaveBalances}${qs}`);
    return extractList<StaffLeaveBalanceItem>(raw, ['balances', 'items']);
  },

  async listMyLeaves(): Promise<HrLeaveItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrMyLeaves);
    return extractList<HrLeaveItem>(raw, ['leaves', 'items']);
  },

  async getMyLeaveBalance(year?: number): Promise<StaffLeaveBalanceItem | null> {
    const qs = year ? `?year=${year}` : '';
    return apiRequest<StaffLeaveBalanceItem | null>(
      `${API_ENDPOINTS.schoolAdmin.hrMyLeaveBalance}${qs}`,
    );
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

  async deleteLeave(leaveId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrLeaveDetail(leaveId), {
      method: 'DELETE',
    });
  },

  async listSalaryStructures(): Promise<StaffSalaryStructureItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrSalaryStructures);
    return extractList<StaffSalaryStructureItem>(raw, ['structures', 'items']);
  },

  async upsertSalaryStructure(
    staffId: string,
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
    },
  ): Promise<StaffSalaryStructureItem> {
    return apiRequest<StaffSalaryStructureItem>(
      API_ENDPOINTS.schoolAdmin.hrSalaryStructureDetail(staffId),
      {
        method: 'PUT',
        body: {
          basicMinorUnits: Math.round(payload.basicRupees * 100),
          hraMinorUnits: Math.round(payload.hraRupees * 100),
          allowancesMinorUnits: Math.round(payload.allowancesRupees * 100),
          pfPercentage: payload.pfPercentage,
          esiPercentage: payload.esiPercentage,
          taxMinorUnits: Math.round(payload.taxRupees * 100),
          bankAccountNumber: payload.bankAccountNumber?.trim() || null,
          bankIfsc: payload.bankIfsc?.trim() || null,
          panNumber: payload.panNumber?.trim() || null,
        },
      },
    );
  },

  async listHolidays(): Promise<SchoolHolidayItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrHolidays);
    return extractList<SchoolHolidayItem>(raw, ['holidays', 'items']);
  },

  async createHoliday(payload: {
    name: string;
    holidayDate: string;
    holidayType: 'public' | 'school' | 'optional';
    description?: string;
  }): Promise<SchoolHolidayItem> {
    return apiRequest<SchoolHolidayItem>(API_ENDPOINTS.schoolAdmin.hrHolidays, {
      method: 'POST',
      body: payload,
    });
  },

  async deleteHoliday(holidayId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrHolidayDetail(holidayId), {
      method: 'DELETE',
    });
  },

  async generatePayroll(payload: GeneratePayrollInput): Promise<PayrollRecord> {
    const grossMinorUnits = Math.round(payload.grossRupees * 100);
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.generatePayroll, {
      method: 'POST',
      body: {
        staffId: payload.staffId,
        payMonth: payload.payMonth,
        grossMinorUnits,
        lopDays: payload.lopDays,
        pfPercentage: payload.pfPercentage,
      },
    });
    return {
      id: String(raw.id ?? ''),
      staffId: String(raw.staffId ?? payload.staffId),
      staffName: typeof raw.staffName === 'string' ? raw.staffName : undefined,
      payMonth: String(raw.payMonth ?? payload.payMonth),
      grossMinorUnits: Number(raw.grossMinorUnits ?? grossMinorUnits),
      lopDeductionMinor: Number(raw.lopDeductionMinorUnits ?? raw.lopDeductionMinor ?? 0),
      pfDeductionMinor: Number(raw.pfDeductionMinorUnits ?? raw.pfDeductionMinor ?? 0),
      netPayMinorUnits: Number(raw.netMinorUnits ?? raw.netPayMinorUnits ?? 0),
      status: (raw.status as PayrollRecord['status']) ?? 'finalized',
      payslipNumber: typeof raw.payslipNumber === 'string' ? raw.payslipNumber : undefined,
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
      workingDays: typeof row.workingDays === 'number' ? row.workingDays : undefined,
      lopDays: typeof row.lopDays === 'number' ? row.lopDays : undefined,
      grossMinorUnits: Number(row.grossMinorUnits ?? 0),
      lopDeductionMinor: Number(row.lopDeductionMinorUnits ?? row.lopDeductionMinor ?? 0),
      pfDeductionMinor: Number(row.pfDeductionMinorUnits ?? row.pfDeductionMinor ?? 0),
      netPayMinorUnits: Number(row.netMinorUnits ?? row.netPayMinorUnits ?? 0),
      status: (row.status as PayrollRecord['status']) ?? 'finalized',
      payslipNumber: typeof row.payslipNumber === 'string' ? row.payslipNumber : undefined,
      generatedAt: String(row.createdAt ?? row.generatedAt ?? new Date().toISOString()),
    }));
  },

  async markPayrollPaid(payrollId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrPayrollPay(payrollId), {
      method: 'PATCH',
      body: {},
    });
  },

  async deletePayrollRun(payrollId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.hrPayrollDetail(payrollId), {
      method: 'DELETE',
    });
  },

  // --- Expenses (Monthly-wise + Dynamic Categories + Delete) ---

  async listExpensesData(filters?: { category?: string; month?: string }): Promise<ExpensesResponse> {
    const params = new URLSearchParams();
    if (filters?.category) params.set('category', filters.category);
    if (filters?.month) params.set('month', filters.month);
    const qs = params.toString();
    const raw = await apiRequest<Record<string, unknown>>(
      `${API_ENDPOINTS.schoolAdmin.expenses}${qs ? `?${qs}` : ''}`,
    );
    const rawItems = extractList<Record<string, unknown>>(raw, ['expenses', 'items']);
    return {
      totalMinorUnits: Number(raw.totalMinorUnits ?? 0),
      items: rawItems.map(mapExpenseRow),
      categories: Array.isArray(raw.categories) ? raw.categories.map(String) : [],
      monthlySummary: Array.isArray(raw.monthlySummary)
        ? (raw.monthlySummary as ExpensesResponse['monthlySummary'])
        : [],
    };
  },

  async listExpenses(): Promise<ExpenseItem[]> {
    const res = await schoolAdminService.listExpensesData();
    return res.items;
  },

  async listExpenseCategories(): Promise<string[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.expenseCategories);
    return extractList<string>(raw, ['categories', 'items']);
  },

  async addExpenseCategory(name: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.expenseCategories, {
      method: 'POST',
      body: { name },
    });
  },

  async createExpense(payload: CreateExpenseInput): Promise<ExpenseItem> {
    const row = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.expenses, {
      method: 'POST',
      body: {
        category: payload.category.trim(),
        description: payload.title.trim(),
        amountMinorUnits: Math.round(payload.amountRupees * 100),
        expenseDate: payload.incurredOn,
        vendorName: payload.vendorName?.trim() || undefined,
        invoiceRef: payload.invoiceRef?.trim() || undefined,
      },
    });
    return mapExpenseRow(row);
  },

  async deleteExpense(expenseId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.expenseDetail(expenseId), {
      method: 'DELETE',
    });
  },

  // --- Inventory (Monthly-wise + Dynamic Categories + Stock + Delete) ---

  async listInventorySummary(filters?: {
    category?: string;
    month?: string;
  }): Promise<InventorySummaryResponse> {
    const params = new URLSearchParams();
    if (filters?.category) params.set('category', filters.category);
    if (filters?.month) params.set('month', filters.month);
    const qs = params.toString();
    const raw = await apiRequest<Record<string, unknown>>(
      `${API_ENDPOINTS.schoolAdmin.inventorySummary}${qs ? `?${qs}` : ''}`,
    );
    const rawItems = extractList<Record<string, unknown>>(raw, ['inventory', 'items']);
    return {
      items: rawItems.map(mapInventoryRow),
      categories: Array.isArray(raw.categories) ? raw.categories.map(String) : [],
      monthlySummary: Array.isArray(raw.monthlySummary)
        ? (raw.monthlySummary as InventorySummaryResponse['monthlySummary'])
        : [],
    };
  },

  async listInventory(): Promise<InventoryItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.inventory);
    const rows = extractList<Record<string, unknown>>(raw, ['inventory', 'items']);
    return rows.map(mapInventoryRow);
  },

  async listInventoryCategories(): Promise<string[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.inventoryCategories);
    return extractList<string>(raw, ['categories', 'items']);
  },

  async addInventoryCategory(name: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.inventoryCategories, {
      method: 'POST',
      body: { name },
    });
  },

  async createInventoryItem(payload: CreateInventoryInput): Promise<InventoryItem> {
    const row = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.schoolAdmin.inventory, {
      method: 'POST',
      body: {
        sku: payload.sku.trim().toUpperCase(),
        name: payload.name.trim(),
        category: payload.category.trim(),
        quantityInStock: payload.quantity,
        reorderLevel: payload.reorderLevel,
        unitCostMinorUnits: Math.round(payload.unitPriceRupees * 100),
        purchaseDate: payload.purchaseDate,
      },
    });
    return mapInventoryRow(row);
  },

  async adjustInventoryStock(itemId: string, delta: number): Promise<InventoryItem> {
    const row = await apiRequest<Record<string, unknown>>(
      API_ENDPOINTS.schoolAdmin.inventoryStock(itemId),
      {
        method: 'PATCH',
        body: { delta },
      },
    );
    return mapInventoryRow(row);
  },

  async deleteInventoryItem(itemId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.inventoryDetail(itemId), {
      method: 'DELETE',
    });
  },

  // --- Transport & Van Drivers ---

  async listTransportRoutes(): Promise<TransportRouteItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.transportRoutes);
    const rows = extractList<Record<string, unknown>>(raw, ['routes', 'items']);
    return rows.map(mapRouteRow);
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
        driverStaffId: payload.driverStaffId || undefined,
        driverName: payload.driverName,
        driverPhone: payload.driverPhone,
        stops,
      },
    });
    return mapRouteRow(row);
  },

  async deleteTransportRoute(routeId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.transportRouteDetail(routeId), {
      method: 'DELETE',
    });
  },

  async listStudentBusAssignments(routeId?: string): Promise<StudentBusAssignmentItem[]> {
    const qs = routeId ? `?routeId=${encodeURIComponent(routeId)}` : '';
    const raw = await apiRequest<unknown>(`${API_ENDPOINTS.schoolAdmin.transportAssignments}${qs}`);
    return extractList<StudentBusAssignmentItem>(raw, ['assignments', 'items']);
  },

  async assignStudentBus(payload: {
    studentId: string;
    routeId: string;
    pickupStopName: string;
    dropStopName: string;
  }): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.transportAssignments, {
      method: 'POST',
      body: payload,
    });
  },

  async deleteStudentBusAssignment(assignmentId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.transportAssignmentDetail(assignmentId), {
      method: 'DELETE',
    });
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

  async updateRouteTripStatus(
    routeId: string,
    tripStatus: 'idle' | 'pickup_started' | 'at_school' | 'drop_started' | 'completed',
  ): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.transportRouteTripStatus(routeId), {
      method: 'PATCH',
      body: { tripStatus },
    });
  },

  async getMyDriverRoutes(): Promise<DriverRouteItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.transportDriverMyRoutes);
    const list = extractList<Record<string, unknown>>(raw, ['routes', 'items']);
    return list.map((entry) => ({
      route: mapRouteRow((entry.route ?? {}) as Record<string, unknown>),
      latestPosition: (entry.latestPosition as DriverRouteItem['latestPosition']) ?? null,
      students: Array.isArray(entry.students)
        ? (entry.students as DriverRouteItem['students'])
        : [],
    }));
  },

  // --- Teacher Mappings ---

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

  async removeClassTeacher(classId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.classTeacher(classId), {
      method: 'PATCH',
      body: { classTeacherStaffId: null },
    });
  },

  async deleteTeacherMapping(assignmentId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.schoolAdmin.assignmentDetail(assignmentId), {
      method: 'DELETE',
    });
  },
};
