import type { ProgressExam, ProgressResponse } from '@/shared/types/progress';
import type { GoalsView } from '@/shared/types/goals';
import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { DigitalReceiptDTO } from '@/features/school-admin/types/schoolAdminTypes';
import type { BookPtaInput, ParentCheckoutInput } from '../schemas/parentSchemas';
import type {
  CheckoutSessionDTO,
  ChildAttendanceDay,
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
    const rows = extractList<Record<string, unknown>>(raw, ['children', 'students', 'items']);
    return rows.map((row) => {
      const gradePart = [row.gradeName, row.section].filter(Boolean).join('-');
      return {
        studentId: String(row.studentId ?? row.id ?? ''),
        fullName: String(row.fullName ?? 'Student'),
        rollNumber: String(row.rollNumber ?? '—'),
        className: gradePart || String(row.className ?? '—'),
        classTeacherName:
          typeof row.classTeacherName === 'string' ? row.classTeacherName : undefined,
      };
    });
  },

  async getChildGoals(studentId: string): Promise<GoalsView> {
    return apiRequest<GoalsView>(API_ENDPOINTS.parent.childGoals(studentId));
  },

  async getChildProgress(studentId: string): Promise<ProgressExam[]> {
    const raw = await apiRequest<ProgressResponse>(API_ENDPOINTS.parent.childProgress(studentId));
    return raw.recentExams ?? [];
  },

  async getChildOverview(studentId: string): Promise<ChildOverviewDTO> {
    const raw = await apiRequest<Record<string, unknown>>(
      API_ENDPOINTS.parent.childOverview(studentId),
    );
    const childObj = (
      raw.child && typeof raw.child === 'object' ? raw.child : raw
    ) as Record<string, unknown>;
    const fee = (raw.feeStatus ?? raw.fees ?? {}) as Record<string, unknown>;

    const rawAtt = raw.todayAttendance;
    const rawAttStr =
      typeof rawAtt === 'string'
        ? rawAtt
        : rawAtt && typeof rawAtt === 'object' && 'status' in rawAtt
          ? String((rawAtt as { status: unknown }).status)
          : 'unmarked';
    const todayAttendance: ChildOverviewDTO['todayAttendance'] =
      rawAttStr === 'present' || rawAttStr === 'absent' || rawAttStr === 'late'
        ? rawAttStr
        : 'unmarked';

    const rawMarks = Array.isArray(raw.recentMarksSummary)
      ? raw.recentMarksSummary
      : Array.isArray(raw.recentMarks)
        ? raw.recentMarks
        : [];
    const recentMarksSummary: ChildOverviewDTO['recentMarksSummary'] = rawMarks.map((item) => {
      const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        subject: String(rec.subject ?? rec.subjectName ?? rec.examTitle ?? 'Subject'),
        score: Number(rec.score ?? rec.marksObtained ?? 0),
        maxMarks: Number(rec.maxMarks ?? 100),
        percentage: Number(rec.percentage ?? 0),
        isAbsent: rec.isAbsent === true,
      };
    });

    const classLabel =
      [childObj.gradeName, childObj.section].filter(Boolean).join('-') ||
      String(childObj.className ?? raw.className ?? '—');

    return {
      studentId,
      fullName: String(childObj.fullName ?? raw.fullName ?? raw.studentName ?? 'Student'),
      className: classLabel,
      classTeacherName: String(
        childObj.classTeacherName ?? raw.classTeacherName ?? 'Class Teacher',
      ),
      todayAttendance,
      recentMarksSummary,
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
    const nextDueObj = (
      raw.nextDue && typeof raw.nextDue === 'object' ? raw.nextDue : null
    ) as Record<string, unknown> | null;

    const receiptByLedgerId = new Map<string, string>();
    if (Array.isArray(raw.payments)) {
      for (const p of raw.payments) {
        if (p && typeof p === 'object') {
          const rec = p as Record<string, unknown>;
          // An order that was started but never paid has a receipt number too.
          if (rec.status === 'captured' && typeof rec.ledgerId === 'string' && typeof rec.receiptNumber === 'string') {
            if (!receiptByLedgerId.has(rec.ledgerId)) {
              receiptByLedgerId.set(rec.ledgerId, rec.receiptNumber);
            }
          }
        }
      }
    }

    const rawLedgers = Array.isArray(raw.ledgers) ? raw.ledgers : [];
    const ledgers: ChildFeesSummaryDTO['ledgers'] = rawLedgers.map((item) => {
      const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const ledgerId = String(rec.ledgerId ?? rec.id ?? '');
      const rawStatus = String(rec.status ?? 'pending');
      const status: ChildFeesSummaryDTO['ledgers'][number]['status'] =
        rawStatus === 'paid' ? 'paid' : rawStatus === 'overdue' ? 'overdue' : 'pending';
      return {
        ledgerId,
        title: String(rec.title ?? 'School Fee'),
        category: String(rec.category ?? 'term'),
        amountMinorUnits: Number(rec.amountDueMinorUnits ?? rec.amountMinorUnits ?? 0),
        paidMinorUnits: Number(rec.amountPaidMinorUnits ?? rec.paidMinorUnits ?? 0),
        dueDate: String(rec.dueDate ?? ''),
        status,
        receiptNumber:
          typeof rec.receiptNumber === 'string'
            ? rec.receiptNumber
            : receiptByLedgerId.get(ledgerId) ?? null,
      };
    });

    return {
      totalPaidMinor: Number(raw.totalPaidMinorUnits ?? raw.totalPaidMinor ?? 0),
      remainingYearDueMinor: Number(
        raw.remainingBalanceMinorUnits ?? raw.remainingYearDueMinor ?? 0,
      ),
      nextDueMinor: Number(nextDueObj?.balanceMinorUnits ?? raw.nextDueMinor ?? 0),
      nextDueDate:
        typeof nextDueObj?.dueDate === 'string'
          ? nextDueObj.dueDate
          : typeof raw.nextDueDate === 'string'
            ? raw.nextDueDate
            : null,
      ledgers,
    };
  },

  async initiateCheckout(
    studentId: string,
    payload: ParentCheckoutInput,
  ): Promise<CheckoutSessionDTO> {
    const raw = await apiRequest<Record<string, unknown>>(
      API_ENDPOINTS.parent.childFeeCheckout(studentId),
      {
        method: 'POST',
        body: payload,
      },
    );
    return {
      gatewayOrderId: typeof raw.gatewayOrderId === 'string' ? raw.gatewayOrderId : undefined,
      paymentLink: typeof raw.paymentLink === 'string' ? raw.paymentLink : undefined,
      receiptNumber: typeof raw.receiptNumber === 'string' ? raw.receiptNumber : undefined,
      status: String(raw.status ?? 'initiated'),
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
      paymentMethod: String(raw.paymentMethod ?? 'upi'),
      paidAt: String(raw.paidAt ?? new Date().toISOString()),
      categoryName:
        typeof raw.feeTitle === 'string'
          ? raw.feeTitle
          : typeof raw.categoryName === 'string'
            ? raw.categoryName
            : undefined,
    };
  },

  async bookPta(studentId: string, payload: BookPtaInput): Promise<void> {
    const start = new Date(payload.requestedSlot);
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    await apiRequest<unknown>(API_ENDPOINTS.parent.childPta(studentId), {
      method: 'POST',
      body: {
        scheduledStart: start.toISOString(),
        scheduledEnd: end.toISOString(),
        parentAgenda: payload.agenda,
      },
    });
  },

  async getLiveBus(studentId: string): Promise<LiveBusDTO> {
    const raw = await apiRequest<Record<string, unknown>>(
      API_ENDPOINTS.parent.childBusLive(studentId),
    );
    const route = (
      raw.route && typeof raw.route === 'object' ? raw.route : raw
    ) as Record<string, unknown>;
    const pos = (
      raw.latestPosition && typeof raw.latestPosition === 'object' ? raw.latestPosition : null
    ) as Record<string, unknown> | null;
    const stops = Array.isArray(route.stops) ? route.stops : [];
    const firstStop =
      stops[0] && typeof stops[0] === 'object' ? (stops[0] as Record<string, unknown>) : null;

    const latVal = pos?.latitude ?? raw.latitude;
    const lngVal = pos?.longitude ?? raw.longitude;

    return {
      routeName: String(route.routeName ?? 'Assigned Bus Route'),
      busNumber: String(route.vehicleNumber ?? route.busNumber ?? route.routeCode ?? '—'),
      driverName: String(route.driverName ?? 'Driver'),
      driverPhone: String(route.driverPhone ?? ''),
      etaMinutes:
        typeof raw.etaMinutes === 'number'
          ? raw.etaMinutes
          : typeof firstStop?.etaMinutes === 'number'
            ? firstStop.etaMinutes
            : null,
      nextStop:
        typeof raw.pickupStopName === 'string'
          ? raw.pickupStopName
          : typeof raw.nextStop === 'string'
            ? raw.nextStop
            : typeof firstStop?.name === 'string'
              ? firstStop.name
              : null,
      tripStatus: String(route.tripStatus ?? 'idle'),
      stops: stops.map((s) => (s && typeof s === 'object' ? String((s as Record<string, unknown>).name ?? '') : String(s))).filter(Boolean),
      dropStop: typeof raw.dropStopName === 'string' ? raw.dropStopName : null,
      latitude: typeof latVal === 'number' ? latVal : null,
      longitude: typeof lngVal === 'number' ? lngVal : null,
      speedKmh:
        typeof pos?.speedKmh === 'number'
          ? pos.speedKmh
          : typeof raw.speedKmh === 'number'
            ? raw.speedKmh
            : 0,
      updatedAt:
        typeof pos?.recordedAt === 'string'
          ? pos.recordedAt
          : typeof raw.updatedAt === 'string'
            ? raw.updatedAt
            : undefined,
    };
  },

  /** The last 90 days with a register. */
  async getChildAttendance(studentId: string): Promise<ChildAttendanceDay[]> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.parent.childActivity(studentId));
    return extractList<Record<string, unknown>>(raw, ['attendanceHistory']).map((day) => ({
      date: String(day.attendanceDate ?? '').slice(0, 10),
      status: String(day.status ?? ''),
    }));
  },

  async getChildBehaviorActivity(studentId: string): Promise<ChildBehaviorActivityItem[]> {
    const raw = await apiRequest<Record<string, unknown>>(
      API_ENDPOINTS.parent.childActivity(studentId),
    );
    const list = extractList<Record<string, unknown>>(raw, ['behaviorRatings', 'ratings', 'items']);
    return list.map((b) => ({
      id: String(b.id ?? ''),
      category: String(b.category ?? 'discipline'),
      rating: Number(b.rating ?? 5),
      remarks: String(b.notes ?? b.remarks ?? ''),
      teacherName: String(b.teacherName ?? 'Class Teacher'),
      createdAt: String(b.ratedOn ?? b.createdAt ?? new Date().toISOString()),
    }));
  },

  async getChildTeacherNotes(studentId: string): Promise<ChildTeacherNoteItem[]> {
    const raw = await apiRequest<Record<string, unknown>>(
      API_ENDPOINTS.parent.childNotesAlerts(studentId),
    );
    const list = extractList<Record<string, unknown>>(raw, ['teacherNotes', 'notes', 'items']);
    return list.map((n) => ({
      id: String(n.id ?? ''),
      title: String(n.title ?? ''),
      message: String(n.message ?? ''),
      senderName: String(n.senderName ?? 'Class Teacher'),
      sentAt: String(n.createdAt ?? n.sentAt ?? new Date().toISOString()),
    }));
  },
};
