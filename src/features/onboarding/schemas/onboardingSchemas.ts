import { z } from 'zod';
import { STAFF_ROLES } from '@/shared/types/auth';

export const createInviteSchema = z.object({
  targetType: z.enum(['staff', 'student']),
  label: z.string().trim().min(2, 'Enter a short label (e.g. Grade 10-A Admissions)'),
  classId: z.string().optional(),
  defaultRole: z.enum(STAFF_ROLES).optional(),
  maxUses: z.number().int().min(1).max(2000).optional(),
  expiresInDays: z.number().int().min(1).max(90),
});

export const staffSelfRegisterSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Valid email address is required'),
  phone: z.string().trim().optional(),
  employeeCode: z.string().trim().optional(),
  designation: z.string().trim().min(2, 'Designation is required'),
  qualification: z.string().trim().optional(),
  teachingSubject: z.string().trim().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const studentSelfRegisterSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Student full name is required'),
    admissionNumber: z.string().trim().optional(),
    rollNumber: z.string().trim().optional(),
    dateOfBirth: z.string().optional(),
    gender: z.enum(['male', 'female', 'other']),
    bloodGroup: z.string().trim().optional(),
    address: z.string().trim().optional(),
    parentName: z.string().trim().min(2, 'Parent / Guardian name is required'),
    parentPhone: z.string().trim().min(7, 'Valid phone number is required'),
    parentEmail: z.string().trim().email('Valid parent email is required'),
    parentPassword: z.string().min(8, 'Parent password must be at least 8 characters').max(128),
    studentEmail: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || z.string().email().safeParse(v).success, 'Enter a valid student email'),
    studentPassword: z
      .string()
      .optional()
      .refine((v) => !v || v.length >= 8, 'Student password must be at least 8 characters'),
  })
  .refine((d) => !d.studentEmail?.trim() || Boolean(d.studentPassword?.trim()), {
    message: 'Set a student password when providing a student login email',
    path: ['studentPassword'],
  });

export type CreateInviteInput = z.infer<typeof createInviteSchema>;
export type StaffSelfRegisterInput = z.infer<typeof staffSelfRegisterSchema>;
export type StudentSelfRegisterInput = z.infer<typeof studentSelfRegisterSchema>;
