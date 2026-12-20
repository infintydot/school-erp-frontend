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

export const syllabusChapterSchema = z.object({
  academicYearId: z.string().min(1, 'Select an academic year'),
  classId: z.string().min(1, 'Select a class'),
  subjectId: z.string().min(1, 'Select a subject'),
  chapterNumber: z.number().int().min(1),
  title: z.string().trim().min(2, 'Chapter title is required'),
  targetDate: z.string().min(1, 'Target completion date required'),
});

export type CreateExamInput = z.infer<typeof createExamSchema>;
export interface ExamSectionInput {
  label: string;
  marksPerQuestion: number;
  questionCount: number;
}
export interface SaveMarksInput {
  examId: string;
  entries: {
    studentId: string;
    marksObtained?: number;
    sectionMarks?: { sectionId: string; marksObtained: number }[];
    isAbsent: boolean;
    remarks: string | null;
  }[];
  clearStudentIds: string[];
}
export type SyllabusChapterInput = z.infer<typeof syllabusChapterSchema>;
