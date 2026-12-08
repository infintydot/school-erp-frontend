import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { studentService } from '../services/studentService';
import type { PostDoubtInput } from '../schemas/studentSchemas';

export const studentKeys = {
  dashboard: ['student', 'dashboard'] as const,
  homework: ['student', 'homework'] as const,
  progress: ['student', 'progress'] as const,
  doubts: ['student', 'doubts'] as const,
  badges: ['student', 'badges'] as const,
  library: ['student', 'library'] as const,
  aiNotes: ['student', 'ai-notes'] as const,
};

export function useStudentDashboard() {
  return useQuery({ queryKey: studentKeys.dashboard, queryFn: () => studentService.getDashboard() });
}
export function useStudentHomework() {
  return useQuery({ queryKey: studentKeys.homework, queryFn: () => studentService.listHomework() });
}
export function useStudentProgress() {
  return useQuery({ queryKey: studentKeys.progress, queryFn: () => studentService.getProgress() });
}
export function useStudentDoubts() {
  return useQuery({ queryKey: studentKeys.doubts, queryFn: () => studentService.listDoubts() });
}
export function useStudentBadges(enabled = true) {
  return useQuery({
    queryKey: studentKeys.badges,
    queryFn: () => studentService.listBadges(),
    enabled,
  });
}
export function useStudentLibrary(enabled = true) {
  return useQuery({
    queryKey: studentKeys.library,
    queryFn: () => studentService.getLibrary(),
    enabled,
  });
}
export function useStudentAiNotes() {
  return useQuery({ queryKey: studentKeys.aiNotes, queryFn: () => studentService.getAiNotes() });
}

export function usePostStudentDoubt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (p: PostDoubtInput) => studentService.postDoubt(p),
    onSuccess: () => void qc.invalidateQueries({ queryKey: studentKeys.doubts }),
  });
}

export function useSubmitHomework() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => studentService.markHomeworkSubmitted(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: studentKeys.homework }),
  });
}
