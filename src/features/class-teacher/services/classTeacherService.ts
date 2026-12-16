import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  BehaviorRatingInput,
  BulkAttendanceInput,
  ParentBroadcastInput,
  PtaResolutionInput,
} from '../schemas/classTeacherSchemas';
import type {
  ClassTeacherBehaviorLog,
  ClassTeacherBroadcastLog,
  PtaAppointmentItem,
} from '../types/classTeacherTypes';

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

export const classTeacherService = {
  async markBulkAttendance(payload: BulkAttendanceInput): Promise<{ markedCount?: number }> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.teachers.attendanceBulk, {
      method: 'POST',
      body: payload,
    });
    return {
      markedCount: Number(raw.totalMarked ?? raw.markedCount ?? payload.entries.length),
    };
  },

  async sendBroadcast(payload: ParentBroadcastInput): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.broadcasts, {
      method: 'POST',
      body: {
        classId: payload.classId,
        title: payload.title,
        message: payload.message,
      },
    });
  },

  async listBroadcastHistory(classId: string): Promise<ClassTeacherBroadcastLog[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.teachers.broadcasts, {
      query: { classId },
    });
    const rows = extractList<Record<string, unknown>>(raw, ['broadcasts', 'items']);
    return rows.map((row) => ({
      id: String(row.id ?? ''),
      classId: String(row.classId ?? classId),
      category: typeof row.category === 'string' ? row.category : 'general',
      title: String(row.title ?? ''),
      message: String(row.message ?? ''),
      sentAt: String(row.createdAt ?? row.sentAt ?? new Date().toISOString()),
    }));
  },

  async deleteBroadcast(broadcastId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.broadcastDetail(broadcastId), {
      method: 'DELETE',
    });
  },

  async submitBehavior(payload: BehaviorRatingInput, classId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.behavior, {
      method: 'POST',
      body: {
        studentId: payload.studentId,
        classId,
        category: payload.category,
        rating: payload.rating,
        notes: payload.remarks,
        ratedOn: new Date().toISOString().slice(0, 10),
      },
    });
  },

  async listBehaviorHistory(
    studentId: string,
    studentName = 'Student',
  ): Promise<ClassTeacherBehaviorLog[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.teachers.behavior, {
      query: { studentId },
    });
    const rows = extractList<Record<string, unknown>>(raw, ['ratings', 'behaviors', 'items']);
    return rows.map((row) => ({
      id: String(row.id ?? ''),
      studentId: String(row.studentId ?? studentId),
      studentName: typeof row.studentName === 'string' ? row.studentName : studentName,
      category: String(row.category ?? 'discipline'),
      rating: Number(row.rating ?? 5),
      remarks: String(row.notes ?? row.remarks ?? ''),
      createdAt: String(row.createdAt ?? row.ratedOn ?? new Date().toISOString()),
    }));
  },

  async deleteBehavior(ratingId: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.behaviorDetail(ratingId), {
      method: 'DELETE',
    });
  },

  async listPtaRequests(): Promise<PtaAppointmentItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.teachers.pta);
    const items = extractList<Record<string, unknown>>(raw, ['appointments', 'pta', 'items']);
    return items.map((item) => {
      const rawStatus = String(item.status ?? 'pending');
      const status: PtaAppointmentItem['status'] =
        rawStatus === 'approved' || rawStatus === 'rescheduled' || rawStatus === 'completed'
          ? rawStatus
          : 'pending';
      return {
        id: String(item.id ?? ''),
        studentId: String(item.studentId ?? ''),
        studentName: String(item.studentName ?? 'Student'),
        parentName: String(item.parentName ?? 'Parent'),
        requestedSlot: String(item.scheduledStart ?? item.requestedSlot ?? ''),
        agenda: String(item.parentAgenda ?? item.agenda ?? ''),
        status,
        meetingNotes: typeof item.meetingNotes === 'string' ? item.meetingNotes : undefined,
        rescheduledSlot:
          rawStatus === 'rescheduled' && typeof item.scheduledStart === 'string'
            ? item.scheduledStart
            : undefined,
      };
    });
  },

  async resolvePtaRequest(id: string, payload: PtaResolutionInput): Promise<void> {
    const body: Record<string, unknown> = {
      status: payload.status,
      meetingNotes: payload.meetingNotes ?? undefined,
    };
    if (payload.status === 'rescheduled' && payload.rescheduledSlot) {
      const start = new Date(payload.rescheduledSlot);
      if (!Number.isNaN(start.getTime())) {
        const end = new Date(start.getTime() + 30 * 60 * 1000);
        body.scheduledStart = start.toISOString();
        body.scheduledEnd = end.toISOString();
      }
    }
    await apiRequest<unknown>(API_ENDPOINTS.teachers.ptaDetail(id), {
      method: 'PATCH',
      body,
    });
  },
};
