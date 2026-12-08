import { z } from 'zod';

export const onboardSchoolSchema = z.object({
  name: z.string().trim().min(2, 'School name must be at least 2 characters'),
  slug: z
    .string()
    .trim()
    .min(3, 'Slug must be at least 3 characters')
    .max(40, 'Slug must be at most 40 characters')
    .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers, and hyphens only'),
  planTier: z.enum(['basic', 'standard', 'premium']),
  billingCycle: z.enum(['monthly', 'yearly']),
  amountMinorUnits: z.number().int().min(0, 'Amount cannot be negative'),
  adminName: z.string().trim().min(2, 'Admin full name is required'),
  adminEmail: z.string().trim().email('Enter a valid School Admin email'),
  adminPassword: z
    .string()
    .optional()
    .refine(
      (val) => !val || val.length >= 8,
      'If provided, password must be at least 8 characters',
    ),
});

export const updateTenantStatusSchema = z.object({
  status: z.enum(['active', 'suspended', 'archived']),
  reason: z.string().trim().min(3, 'Please provide a brief reason'),
});

export const updateSubscriptionSchema = z.object({
  planTier: z.enum(['basic', 'standard', 'premium']),
  billingCycle: z.enum(['monthly', 'yearly']),
  status: z.enum(['active', 'past_due', 'trialing', 'cancelled']),
  amountMinorUnits: z.number().int().min(0),
  currency: z.string().trim().min(3).max(3),
  currentPeriodStart: z.string().min(1, 'Start date is required'),
  currentPeriodEnd: z.string().min(1, 'End date is required'),
});

export const maintenanceNoticeSchema = z.object({
  title: z.string().trim().min(3, 'Title is required'),
  message: z.string().trim().min(5, 'Announcement message is required'),
  severity: z.enum(['info', 'maintenance', 'critical']),
});

export type OnboardSchoolInput = z.infer<typeof onboardSchoolSchema>;
export type UpdateTenantStatusInput = z.infer<typeof updateTenantStatusSchema>;
export type UpdateSubscriptionInput = z.infer<typeof updateSubscriptionSchema>;
export type MaintenanceNoticeInput = z.infer<typeof maintenanceNoticeSchema>;
