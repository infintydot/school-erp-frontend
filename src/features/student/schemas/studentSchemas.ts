import { z } from 'zod';

export const postDoubtSchema = z.object({
  subjectId: z.string().min(1, 'Select a subject'),
  chapter: z.string().trim().min(2, 'Chapter/topic is required'),
  question: z.string().trim().min(5, 'Describe your doubt clearly (at least 5 characters)'),
});

export type PostDoubtInput = z.infer<typeof postDoubtSchema>;
