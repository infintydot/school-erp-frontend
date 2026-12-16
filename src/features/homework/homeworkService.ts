import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type {
  CreateHomeworkInput,
  HomeworkAudience,
  HomeworkSubmission,
  HomeworkTarget,
  ReviewSubmissionInput,
  StudentHomeworkFeed,
  SubmitHomeworkInput,
  TeacherHomeworkDetail,
  TeacherHomeworkPageResult,
} from './homeworkTypes';

const { student, teachers } = API_ENDPOINTS;

export const homeworkService = {
  getFeed: () => apiRequest<StudentHomeworkFeed>(student.homework),

  getMySubmission: (homeworkId: string) =>
    apiRequest<HomeworkSubmission | null>(student.homeworkSubmission(homeworkId)),

  submit(input: SubmitHomeworkInput) {
    const form = new FormData();
    form.append('submissionText', input.submissionText);
    form.append('baseAttemptNumber', String(input.baseAttemptNumber));
    input.keepFileIds.forEach((id) => form.append('keepFileIds', id));
    input.files.forEach((file) => form.append('files', file));
    return apiRequest<HomeworkSubmission>(student.homeworkSubmit(input.homeworkId), {
      method: 'POST',
      body: form,
    });
  },

  listTargets: () => apiRequest<HomeworkTarget[]>(teachers.homeworkTargets),

  list: (query: { classId?: string; subjectId?: string; page: number }) =>
    apiRequest<TeacherHomeworkPageResult>(teachers.homework, { query }),

  getDetail: (homeworkId: string) =>
    apiRequest<TeacherHomeworkDetail>(teachers.homeworkDetail(homeworkId)),

  getSubmission: (homeworkId: string, submissionId: string) =>
    apiRequest<HomeworkSubmission>(teachers.homeworkSubmission(homeworkId, submissionId)),

  create: (input: CreateHomeworkInput) =>
    apiRequest<{ id: string; title: string }>(teachers.homework, { method: 'POST', body: input }),

  remove: (homeworkId: string) =>
    apiRequest<unknown>(teachers.homeworkDetail(homeworkId), { method: 'DELETE' }),

  review: (homeworkId: string, { submissionId, ...body }: ReviewSubmissionInput) =>
    apiRequest<HomeworkSubmission>(teachers.homeworkReview(homeworkId, submissionId), {
      method: 'PUT',
      body,
    }),

  getFileUrl: (audience: HomeworkAudience, fileId: string) =>
    apiRequest<{ url: string }>(
      audience === 'student' ? student.homeworkFileUrl(fileId) : teachers.homeworkFileUrl(fileId),
    ),
};
