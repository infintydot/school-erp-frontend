import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z
    .string()
    .min(1, 'Password is required')
    .min(6, 'Password must be at least 6 characters'),
  tenantSlug: z
    .string()
    .trim()
    .optional()
    .refine(
      (val) => !val || /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(val),
      'School slug may only contain letters, numbers, and hyphens',
    ),
  isPlatformOwner: z.boolean().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
