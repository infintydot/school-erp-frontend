import { z } from 'zod';

export const parentCheckoutSchema = z.object({
  ledgerId: z.string().min(1, 'Select a fee ledger to pay'),
  amountMinorUnits: z.number().int().min(100, 'Minimum ₹1.00 payment'),
  paymentMethod: z.enum(['upi', 'card', 'netbanking']),
});

export const bookPtaSchema = z.object({
  requestedSlot: z.string().min(1, 'Pick a date and time slot'),
  agenda: z.string().trim().min(5, 'Describe what you would like to discuss'),
});

export type ParentCheckoutInput = z.infer<typeof parentCheckoutSchema>;
export type BookPtaInput = z.infer<typeof bookPtaSchema>;
