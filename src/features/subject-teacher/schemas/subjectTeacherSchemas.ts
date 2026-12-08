import { z } from 'zod';

export const createExamSchema = z.object({
  academicYearId: z.string().min(1, 'Select an academic year'),
  classId: z.string().min(1, 'Select a class'),
  subjectId: z.string().min(1, 'Select a subject'),
  title: z.string().trim().min(2, 'Exam title is required'),
  examType: z.enum(['daily', 'monthly', 'quarterly', 'half_yearly', 'annual']),
  maxMarks: z.number().int().min(5, 'Minimum 5 marks').max(1000),
  examDate: z.string().min(1, 'Exam date is required'),
});

export const bulkMarksSchema = z.object({
  examId: z.string().min(1, 'Select an exam'),
  entries: z
    .array(
      z.object({
        studentId: z.string().min(1),
        marksObtained: z.number().min(0, 'Marks cannot be negative').max(1000),
      }),
    )
    .min(1, 'Enter marks for at least one student'),
});

export const aiQuestionPaperSchema = z.object({
  subjectName: z.string().trim().min(2, 'Subject name required'),
  gradeLabel: z.string().trim().min(1, 'Grade/class required'),
  chapters: z.string().trim().min(2, 'Enter chapters or topics'),
  difficulty: z.enum(['easy', 'medium', 'hard', 'hots']),
  totalMarks: z.number().int().min(10).max(100),
});

export const syllabusChapterSchema = z.object({
  academicYearId: z.string().min(1, 'Select an academic year'),
  classId: z.string().min(1, 'Select a class'),
  subjectId: z.string().min(1, 'Select a subject'),
  chapterNumber: z.number().int().min(1),
  title: z.string().trim().min(2, 'Chapter title is required'),
  targetDate: z.string().min(1, 'Target completion date required'),
});

export type CreateExamInput = z.infer<typeof createExamSchema>;
export type BulkMarksInput = z.infer<typeof bulkMarksSchema>;
export type AiQuestionPaperInput = z.infer<typeof aiQuestionPaperSchema>;
export type SyllabusChapterInput = z.infer<typeof syllabusChapterSchema>;
