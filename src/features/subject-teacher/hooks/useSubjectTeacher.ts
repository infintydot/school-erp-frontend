import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { subjectTeacherService } from '../services/subjectTeacherService';
import type {
  AiQuestionPaperInput,
  BulkMarksInput,
  CreateExamInput,
  SyllabusChapterInput,
} from '../schemas/subjectTeacherSchemas';
import type { SyllabusChapterItem } from '../types/subjectTeacherTypes';

export const subjectTeacherKeys = {
  exams: ['subject-teacher', 'exams'] as const,
  bucketing: (examId: string) => ['subject-teacher', 'bucketing', examId] as const,
  doubts: ['subject-teacher', 'doubts'] as const,
  syllabus: (classId?: string, subjectId?: string) =>
    ['subject-teacher', 'syllabus', classId ?? 'none', subjectId ?? 'none'] as const,
  syllabusRoot: ['subject-teacher', 'syllabus'] as const,
  questionBank: ['subject-teacher', 'question-bank'] as const,
};

export function useCreatedExams() {
  return useQuery({ queryKey: subjectTeacherKeys.exams, queryFn: () => subjectTeacherService.listCreatedExams() });
}

export function useExamBucketing(examId: string | null) {
  return useQuery({
    queryKey: subjectTeacherKeys.bucketing(examId ?? 'none'),
    queryFn: () => subjectTeacherService.getExamBucketing(examId!),
    enabled: Boolean(examId),
  });
}

export function useTeacherDoubts() {
  return useQuery({ queryKey: subjectTeacherKeys.doubts, queryFn: () => subjectTeacherService.listDoubts() });
}

export function useSyllabusList(classId: string | null, subjectId: string | null) {
  return useQuery({
    queryKey: subjectTeacherKeys.syllabus(classId ?? undefined, subjectId ?? undefined),
    queryFn: () => subjectTeacherService.listSyllabus(classId!, subjectId!),
    enabled: Boolean(classId && subjectId),
  });
}

export function useQuestionBank() {
  return useQuery({
    queryKey: subjectTeacherKeys.questionBank,
    queryFn: () => subjectTeacherService.listQuestionBank(),
  });
}

export function useCreateExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: CreateExamInput) => subjectTeacherService.createExam(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: subjectTeacherKeys.exams }),
  });
}

export function useDeleteExam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (examId: string) => subjectTeacherService.deleteExam(examId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: subjectTeacherKeys.exams }),
  });
}

export function useSaveBulkMarks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: BulkMarksInput) => subjectTeacherService.saveBulkMarks(p),
    onSuccess: (_d, vars) => void qc.invalidateQueries({ queryKey: subjectTeacherKeys.bucketing(vars.examId) }),
  });
}

export function useResolveDoubt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reply }: { id: string; reply: string }) => subjectTeacherService.resolveDoubt(id, reply),
    onSuccess: () => void qc.invalidateQueries({ queryKey: subjectTeacherKeys.doubts }),
  });
}

export function useAddSyllabusChapter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: SyllabusChapterInput) => subjectTeacherService.addSyllabusChapter(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: subjectTeacherKeys.syllabusRoot }),
  });
}

export function useToggleSyllabusStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: SyllabusChapterItem['status'] }) =>
      subjectTeacherService.toggleSyllabusStatus(id, status),
    onSuccess: () => void qc.invalidateQueries({ queryKey: subjectTeacherKeys.syllabusRoot }),
  });
}

export function useDeleteSyllabusChapter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => subjectTeacherService.deleteSyllabusChapter(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: subjectTeacherKeys.syllabusRoot }),
  });
}

export function useGenerateQuestionPaper() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: AiQuestionPaperInput) => subjectTeacherService.generateQuestionPaper(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: subjectTeacherKeys.questionBank }),
  });
}
