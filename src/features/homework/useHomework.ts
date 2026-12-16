import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { homeworkService } from './homeworkService';
import type {
  CreateHomeworkInput,
  ReviewSubmissionInput,
  SubmitHomeworkInput,
} from './homeworkTypes';

const keys = {
  all: ['homework'] as const,
  feed: ['homework', 'feed'] as const,
  mySubmission: (homeworkId: string) => ['homework', 'mine', homeworkId] as const,
  targets: ['homework', 'targets'] as const,
  list: (query: object) => ['homework', 'list', query] as const,
  detail: (homeworkId: string) => ['homework', 'detail', homeworkId] as const,
  submission: (submissionId: string) => ['homework', 'submission', submissionId] as const,
};

// --- Student ---

export function useStudentHomework() {
  return useQuery({ queryKey: keys.feed, queryFn: homeworkService.getFeed });
}

/** Always refetched on open: the form edits this exact attempt. */
export function useMySubmission(homeworkId: string) {
  return useQuery({
    queryKey: keys.mySubmission(homeworkId),
    queryFn: () => homeworkService.getMySubmission(homeworkId),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}

export function useSubmitHomework() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SubmitHomeworkInput) => homeworkService.submit(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.feed }),
  });
}

// --- Teacher ---

export function useHomeworkTargets() {
  return useQuery({ queryKey: keys.targets, queryFn: homeworkService.listTargets });
}

export function useTeacherHomework(query: { classId?: string; subjectId?: string; page: number }) {
  return useQuery({
    queryKey: keys.list(query),
    queryFn: () => homeworkService.list(query),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

export function useHomeworkDetail(homeworkId: string) {
  return useQuery({
    queryKey: keys.detail(homeworkId),
    queryFn: () => homeworkService.getDetail(homeworkId),
    staleTime: 0,
  });
}

/** Not refetched behind the teacher's back: the review applies to the attempt on screen. */
export function useSubmission(homeworkId: string, submissionId: string) {
  return useQuery({
    queryKey: keys.submission(submissionId),
    queryFn: () => homeworkService.getSubmission(homeworkId, submissionId),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}

export function useCreateHomework() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateHomeworkInput) => homeworkService.create(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.all }),
  });
}

export function useDeleteHomework() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (homeworkId: string) => homeworkService.remove(homeworkId),
    onSuccess: (_data, homeworkId) => {
      qc.removeQueries({ queryKey: keys.detail(homeworkId) });
      return qc.invalidateQueries({ queryKey: ['homework', 'list'] });
    },
  });
}

export function useReviewSubmission(homeworkId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ReviewSubmissionInput) => homeworkService.review(homeworkId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.detail(homeworkId) }),
  });
}
