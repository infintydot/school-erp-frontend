import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { DigitalReceiptDTO } from '@/features/school-admin/types/schoolAdminTypes';
import type { BookPtaInput, ParentCheckoutInput } from '../schemas/parentSchemas';
import type {
  CheckoutSessionDTO,
  ChildBehaviorActivityItem,
  ChildFeesSummaryDTO,
  ChildOverviewDTO,
  ChildTeacherNoteItem,
  LinkedChildItem,
  LiveBusDTO,
} from '../types/parentTypes';

function extractList<T>(raw: unknown, keys: string[]): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const rec = raw as Record<string, unknown>;
    for (const k of keys) {
      if (Array.isArray(rec[k])) return rec[k] as T[];
    }
  }
  return [];
}

export const parentService = {
  async listChildren(): Promise<LinkedChildItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.parent.children);
    return extractList<LinkedChildItem>(raw, ['children', 'students', 'items']);
  },

  async getChildOverview(studentId: string): Promise<ChildOverviewDTO> {
    const raw = await apiRequest<Record<string, unknown>>(
      API_ENDPOINTS.parent.childOverview(studentId),
    );
    const fee = (raw.feeStatus ?? raw.fees ?? {}) as Record<string, unknown>;
    return {
      studentId,
      fullName: String(raw.fullName ?? raw.studentName ?? 'Student'),
      className: String(raw.className ?? '—'),
      classTeacherName: String(raw.classTeacherName ?? 'Class Teacher'),
      todayAttendance: (raw.todayAttendance as ChildOverviewDTO['todayAttendance']) ?? 'unmarked',
      recentMarksSummary: Array.isArray(raw.recentMarksSummary)
        ? (raw.recentMarksSummary as ChildOverviewDTO['recentMarksSummary'])
        : [],
      feeStatus: {
        pendingMinorUnits: Number(fee.pendingMinorUnits ?? 0),
        nextDueDate: typeof fee.nextDueDate === 'string' ? fee.nextDueDate : null,
      },
    };
  },

  async getChildFees(studentId: string): Promise<ChildFeesSummaryDTO> {
    const raw = await apiRequest<Record<string, unknown>>(
      API_ENDPOINTS.parent.childFees(studentId),
    );
    return {
      totalPaidMinor: Number(raw.totalPaidMinor ?? 0),
      remainingYearDueMinor: Number(raw.remainingYearDueMinor ?? 0),
      nextDueMinor: Number(raw.nextDueMinor ?? 0),
      nextDueDate: typeof raw.nextDueDate === 'string' ? raw.nextDueDate : null,
      ledgers: Array.isArray(raw.ledgers)
        ? (raw.ledgers as ChildFeesSummaryDTO['ledgers'])
        : [],
    };
  },

  async initiateCheckout(
    studentId: string,
    payload: ParentCheckoutInput,
  ): Promise<CheckoutSessionDTO> {
    return apiRequest<CheckoutSessionDTO>(API_ENDPOINTS.parent.childFeeCheckout(studentId), {
      method: 'POST',
      body: payload,
    });
  },

  async getReceipt(receiptNumber: string): Promise<DigitalReceiptDTO> {
    return apiRequest<DigitalReceiptDTO>(API_ENDPOINTS.schoolAdmin.receipt(receiptNumber));
  },

  async bookPta(studentId: string, payload: BookPtaInput): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.parent.childPta(studentId), {
      method: 'POST',
      body: {
        requestedSlot: new Date(payload.requestedSlot).toISOString(),
        agenda: payload.agenda,
      },
    });
  },

  async getLiveBus(studentId: string): Promise<LiveBusDTO> {
    return apiRequest<LiveBusDTO>(API_ENDPOINTS.parent.childBusLive(studentId));
  },

  // TODO: wire backend endpoint (e.g. GET /api/v1/parent/children/:studentId/attendance-activity)
  async getChildBehaviorActivity(_studentId: string): Promise<ChildBehaviorActivityItem[]> {
    return Promise.resolve([
      {
        id: 'beh-demo-1',
        category: 'discipline',
        rating: 5,
        remarks: 'Active participation in class and helped peers with Science lab setup.',
        teacherName: 'Class Teacher',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'beh-demo-2',
        category: 'sports',
        rating: 4,
        remarks: 'Great sprint relay teamwork during PT period.',
        teacherName: 'Sports Coordinator',
        createdAt: new Date(Date.now() - 86400_000 * 2).toISOString(),
      },
    ]);
  },

  // TODO: wire backend endpoint (e.g. GET /api/v1/parent/children/:studentId/notes)
  async getChildTeacherNotes(_studentId: string): Promise<ChildTeacherNoteItem[]> {
    return Promise.resolve([
      {
        id: 'note-demo-1',
        title: 'Bring Science Record Note Tomorrow',
        message: 'Kindly remind your ward to bring the signed Science practical record notebook.',
        senderName: 'Class Teacher',
        sentAt: new Date().toISOString(),
      },
    ]);
  },
};
