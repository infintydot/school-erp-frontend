import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { goalService } from '../services/goalService';

export const studentGoalKeys = {
  all: ['student', 'goals'] as const,
};

export function useStudentGoals() {
  return useQuery({ queryKey: studentGoalKeys.all, queryFn: () => goalService.getGoals() });
}

export function useSaveGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ subjectId, targetPercentage }: { subjectId: string; targetPercentage: number }) =>
      goalService.saveGoal(subjectId, targetPercentage),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: studentGoalKeys.all }),
  });
}

export function useDeleteGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (subjectId: string) => goalService.deleteGoal(subjectId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: studentGoalKeys.all }),
  });
}
