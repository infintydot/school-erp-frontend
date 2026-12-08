import { z } from 'zod';

export const bulkAttendanceSchema = z.object({
  classId: z.string().min(1, 'Select a class'),
  attendanceDate: z.string().min(1, 'Attendance date is required'),
  entries: z
    .array(
      z.object({
        studentId: z.string().min(1),
        status: z.enum(['present', 'absent', 'late']),
      }),
    )
    .min(1, 'At least one student entry is required'),
});

export const parentBroadcastSchema = z.object({
  classId: z.string().min(1, 'Select a class'),
  category: z.enum(['homework_reminder', 'test_alert', 'material_bring', 'general']),
  title: z.string().trim().min(3, 'Subject/title is required'),
  message: z.string().trim().min(5, 'Broadcast message is required'),
});

export const behaviorRatingSchema = z.object({
  studentId: z.string().min(1, 'Select a student'),
  category: z.enum(['discipline', 'conduct', 'sports', 'extracurricular', 'participation']),
  rating: z.number().int().min(1, 'Select 1 to 5 stars').max(5),
  remarks: z.string().trim().min(3, 'Brief observation note is required'),
});

export const ptaResolutionSchema = z.object({
  status: z.enum(['approved', 'rescheduled', 'completed']),
  meetingNotes: z.string().trim().optional(),
  rescheduledSlot: z.string().trim().optional(),
});

export type BulkAttendanceInput = z.infer<typeof bulkAttendanceSchema>;
export type ParentBroadcastInput = z.infer<typeof parentBroadcastSchema>;
export type BehaviorRatingInput = z.infer<typeof behaviorRatingSchema>;
export type PtaResolutionInput = z.infer<typeof ptaResolutionSchema>;
