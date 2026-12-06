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

// TODO: wire backend GET endpoints for broadcast history, behavior history, and PATCH /api/v1/teachers/pta/:id
let mockBroadcasts: ClassTeacherBroadcastLog[] = [];
let mockBehaviors: ClassTeacherBehaviorLog[] = [];
const mockPtaOverrides = new Map<string, Partial<PtaAppointmentItem>>();

export const classTeacherService = {
  async markBulkAttendance(payload: BulkAttendanceInput): Promise<{ markedCount?: number }> {
    return apiRequest<{ markedCount?: number }>(API_ENDPOINTS.teachers.attendanceBulk, {
      method: 'POST',
      body: payload,
    });
  },

  async sendBroadcast(payload: ParentBroadcastInput): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.broadcasts, {
      method: 'POST',
      body: payload,
    });
    mockBroadcasts = [
      {
        id: `bcast-${Date.now()}`,
        ...payload,
        sentAt: new Date().toISOString(),
      },
      ...mockBroadcasts,
    ];
  },

  // TODO: wire backend endpoint (e.g. GET /api/v1/teachers/broadcasts)
  async listBroadcastHistory(): Promise<ClassTeacherBroadcastLog[]> {
    return Promise.resolve([...mockBroadcasts]);
  },

  async submitBehavior(
    payload: BehaviorRatingInput,
    studentName: string,
  ): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.teachers.behavior, {
      method: 'POST',
      body: payload,
    });
    mockBehaviors = [
      {
        id: `beh-${Date.now()}`,
        studentId: payload.studentId,
        studentName,
        category: payload.category,
        rating: payload.rating,
        remarks: payload.remarks,
        createdAt: new Date().toISOString(),
      },
      ...mockBehaviors,
    ];
  },

  // TODO: wire backend endpoint (e.g. GET /api/v1/teachers/behavior)
  async listBehaviorHistory(): Promise<ClassTeacherBehaviorLog[]> {
    return Promise.resolve([...mockBehaviors]);
  },

  async listPtaRequests(): Promise<PtaAppointmentItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.teachers.pta);
    const items = extractList<PtaAppointmentItem>(raw, ['appointments', 'pta', 'items']);
    return items.map((item) => {
      const ov = mockPtaOverrides.get(item.id);
      return ov ? { ...item, ...ov } : item;
    });
  },

  // TODO: wire backend endpoint (e.g. PATCH /api/v1/teachers/pta/:id)
  async resolvePtaRequest(id: string, payload: PtaResolutionInput): Promise<void> {
    mockPtaOverrides.set(id, payload);
    return Promise.resolve();
  },
};
