import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { subjectTeacherService } from '../services/subjectTeacherService';
import type {
  AiQuestionPaperInput,
  CreateExamInput,
  ExamSectionInput,
  SaveMarksInput,
  SyllabusChapterInput,
} from '../schemas/subjectTeacherSchemas';
import type { SyllabusChapterItem } from '../types/subjectTeacherTypes';

export const subjectTeacherKeys = {
  exams: ['subject-teacher', 'exams'] as const,
  marks: (examId: string) => ['subject-teacher', 'marks', examId] as const,
  doubts: ['subject-teacher', 'doubts'] as const,
  syllabus: (classId?: string, subjectId?: string) =>
    ['subject-teacher', 'syllabus', classId ?? 'none', subjectId ?? 'none'] as const,
  syllabusRoot: ['subject-teacher', 'syllabus'] as const,
  questionBank: ['subject-teacher', 'question-bank'] as const,
};

export function useCreatedExams() {
  return useQuery({ queryKey: subjectTeacherKeys.exams, queryFn: () => subjectTeacherService.listCreatedExams() });
}

export function useMarksSheet(examId: string | null) {
  return useQuery({
    queryKey: subjectTeacherKeys.marks(examId ?? 'none'),
    queryFn: () => subjectTeacherService.getMarksSheet(examId!),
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
    mutationFn: (p: CreateExamInput & { sections: ExamSectionInput[] }) => subjectTeacherService.createExam(p),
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

/** Waits for the fresh sheet, so the grid never falls back to old marks after saving. */
function useMarksMutation<T>(examId: string, mutationFn: (input: T) => Promise<void>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: subjectTeacherKeys.marks(examId) }),
        qc.invalidateQueries({ queryKey: subjectTeacherKeys.exams }),
      ]),
  });
}

export function useSaveMarks(examId: string) {
  return useMarksMutation(examId, (input: Omit<SaveMarksInput, 'examId'>) =>
    subjectTeacherService.saveMarks({ examId, ...input }),
  );
}

export function useSetExamSections(examId: string) {
  return useMarksMutation(
    examId,
    (input: { sections: ExamSectionInput[]; clearMarks: boolean }) =>
      subjectTeacherService.setExamSections(examId, input),
  );
}

export function usePublishMarks(examId: string) {
  return useMarksMutation(examId, (allowMissing: boolean) =>
    subjectTeacherService.publishMarks(examId, allowMissing),
  );
}

export function useUnpublishMarks(examId: string) {
  return useMarksMutation<void>(examId, () => subjectTeacherService.unpublishMarks(examId));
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

/** Class-wide results for one subject, used by the analytics charts under the marks grid. */
export function useClassAnalytics(classId: string | null, subjectId: string | null) {
  return useQuery({
    queryKey: ['subject-teacher', 'class-analytics', classId, subjectId],
    queryFn: () => subjectTeacherService.getClassAnalytics(classId!, subjectId!),
    enabled: Boolean(classId && subjectId),
  });
}
