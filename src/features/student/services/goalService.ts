import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { GoalsView, SaveGoalResult } from '@/shared/types/goals';

export const goalService = {
  getGoals(): Promise<GoalsView> {
    return apiRequest<GoalsView>(API_ENDPOINTS.student.goals);
  },

  saveGoal(subjectId: string, targetPercentage: number): Promise<SaveGoalResult> {
    return apiRequest<SaveGoalResult>(API_ENDPOINTS.student.goal(subjectId), {
      method: 'PUT',
      body: { targetPercentage },
    });
  },

  deleteGoal(subjectId: string): Promise<GoalsView> {
    return apiRequest<GoalsView>(API_ENDPOINTS.student.goal(subjectId), { method: 'DELETE' });
  },
};
