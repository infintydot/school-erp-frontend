import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { ApiError, getSafeErrorMessage } from '@/api/errors';
import { schoolAdminKeys } from './useSchoolAdmin';

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export interface BellPeriod {
  /** Null for breaks. */
  periodNumber: number | null;
  label: string;
  startTime: string;
  endTime: string;
}

export interface BellSchedule {
  id: string;
  name: string;
  workingDays: number[];
  periods: BellPeriod[];
  classIds: string[];
}

export interface ClashSide {
  classId: string;
  className: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
}

export interface TimetableClash {
  kind: 'class' | 'teacher' | 'room';
  name: string;
  dayOfWeek: number;
  first: ClashSide;
  second: ClashSide;
}

export interface TimetableSetup {
  schedules: BellSchedule[];
  rooms: Array<{ id: string; name: string }>;
  clashes: TimetableClash[];
}

export interface BellScheduleInput {
  name: string;
  workingDays: number[];
  periods: Array<{ label: string; startTime: string; endTime: string; isBreak: boolean }>;
}

export interface BoardSubject {
  subjectId: string;
  subjectName: string;
  staffId: string;
  teacherName: string;
  /** Null means no limit. */
  weeklyPeriods: number | null;
}

export interface BoardLesson {
  dayOfWeek: number;
  periodNumber: number;
  startTime: string;
  endTime: string;
  subjectId: string;
  subjectName: string;
  staffId: string;
  teacherName: string;
  roomNumber: string | null;
}

/** One class in the editor: the draft if there is one, otherwise the live timetable. */
export interface TimetableBoard {
  classId: string;
  className: string;
  schedule: { workingDays: number[]; periods: BellPeriod[] } | null;
  subjects: BoardSubject[];
  lessons: BoardLesson[];
  /** Lessons of other classes that keep a teacher or room busy. */
  busy: Array<{
    className: string;
    staffId: string;
    roomNumber: string | null;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
  }>;
  rooms: string[];
}

export interface DraftStatus {
  /** Null when there are no unpublished changes. */
  startedAt: string | null;
  changes: Array<{ classId: string; className: string; count: number }>;
}

export interface AutofillPreview {
  lessons: Array<{ classId: string; subjectId: string; day: number; period: number }>;
  classes: Array<{ classId: string; className: string; added: number; stillEmpty: number }>;
  missing: Array<{
    className: string;
    subjectName: string;
    teacherName: string;
    count: number;
    reason: 'class_full' | 'teacher_busy';
  }>;
  noWeeklyNumber: Array<{ className: string; subjects: string[] }>;
  notReady: Array<{ className: string; reason: 'no_bell_schedule' | 'no_subject_teachers' }>;
}

interface Cell {
  day: number;
  period: number;
}

const { timetable } = API_ENDPOINTS.schoolAdmin;

/** The server's own explanation, also when it is about one field. */
export function timetableError(err: unknown): string {
  const field = err instanceof ApiError ? Object.values(err.fieldErrors)[0] : undefined;
  return field ?? getSafeErrorMessage(err);
}

export function useTimetableSetup(enabled = true) {
  return useQuery({
    enabled,
    queryKey: schoolAdminKeys.timetableSetup,
    queryFn: () => apiRequest<TimetableSetup>(timetable.setup),
  });
}

export function useTimetableBoard(classId: string) {
  return useQuery({
    queryKey: schoolAdminKeys.timetable(classId),
    queryFn: () => apiRequest<TimetableBoard>(timetable.board(classId)),
    enabled: classId !== '',
  });
}

export function useDraftStatus() {
  return useQuery({
    queryKey: schoolAdminKeys.timetableDraft,
    queryFn: () => apiRequest<DraftStatus>(timetable.draft),
  });
}

/** Timetable changes go to the server one after another, so publishing waits for edits that are still being saved. */
const SCOPE = { id: 'timetable' };

const reloadTimetable = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: schoolAdminKeys.timetableSetup }),
    queryClient.invalidateQueries({ queryKey: schoolAdminKeys.timetables }),
  ]);

/**
 * Shows the change at once and saves it in the background. The page is loaded again after the last change,
 * which also puts back anything the server refused.
 */
function useInstantMutation<T, Data>(
  mutationFn: (input: T) => Promise<unknown>,
  queryKey: (input: T) => readonly unknown[],
  change: (data: Data, input: T) => Data,
) {
  const queryClient = useQueryClient();
  const mutationKey = ['timetable-instant'];
  return useMutation({
    mutationKey,
    scope: SCOPE,
    mutationFn,
    onMutate: async (input: T) => {
      const key = queryKey(input);
      await queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData<Data>(key, (data) => (data ? change(data, input) : data));
    },
    onSettled: () => {
      // While more changes wait, the server's answer would hide them again.
      if (queryClient.isMutating({ mutationKey }) === 1) void reloadTimetable(queryClient);
    },
  });
}

const inCell = (lesson: BoardLesson, { day, period }: Cell) =>
  lesson.dayOfWeek === day && lesson.periodNumber === period;

/** The same lesson in another cell, with the bell times of that cell. */
function toCell<L extends Omit<BoardLesson, 'dayOfWeek' | 'periodNumber' | 'startTime' | 'endTime'>>(
  board: TimetableBoard,
  lesson: L,
  { day, period }: Cell,
) {
  const bell = board.schedule?.periods.find((p) => p.periodNumber === period);
  return {
    ...lesson,
    dayOfWeek: day,
    periodNumber: period,
    startTime: bell?.startTime ?? '',
    endTime: bell?.endTime ?? '',
  };
}

/** Bells, rooms and clashes affect each other, so every change reloads the setup and all class timetables. */
function useTimetableMutation<T>(mutationFn: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    scope: SCOPE,
    mutationFn,
    // Also after a refusal, which often means someone else changed the timetable.
    onSettled: () =>
      Promise.all([
        reloadTimetable(queryClient),
        queryClient.invalidateQueries({ queryKey: schoolAdminKeys.mappings }),
      ]),
  });
}

export const useSaveSchedule = () =>
  useTimetableMutation(({ id, ...body }: BellScheduleInput & { id?: string }) =>
    id
      ? apiRequest(timetable.schedule(id), { method: 'PUT', body })
      : apiRequest(timetable.schedules, { method: 'POST', body }),
  );

export const useDeleteSchedule = () =>
  useTimetableMutation((id: string) => apiRequest(timetable.schedule(id), { method: 'DELETE' }));

export const useSetClassSchedule = () =>
  useInstantMutation(
    ({ classId, scheduleId }: { classId: string; scheduleId: string }) =>
      apiRequest(timetable.classSchedule(classId), { method: 'PUT', body: { scheduleId } }),
    () => schoolAdminKeys.timetableSetup,
    (setup: TimetableSetup, { classId, scheduleId }) => ({
      ...setup,
      schedules: setup.schedules.map((s) => ({
        ...s,
        classIds: [...s.classIds.filter((id) => id !== classId), ...(s.id === scheduleId ? [classId] : [])],
      })),
    }),
  );

export const useCreateRoom = () =>
  useTimetableMutation((name: string) => apiRequest(timetable.rooms, { method: 'POST', body: { name } }));

export const useDeleteRoom = () =>
  useTimetableMutation((id: string) => apiRequest(timetable.room(id), { method: 'DELETE' }));

export const useSetWeeklyPeriods = () =>
  useTimetableMutation(({ assignmentId, weeklyPeriods }: { assignmentId: string; weeklyPeriods: number | null }) =>
    apiRequest(timetable.assignment(assignmentId), { method: 'PATCH', body: { weeklyPeriods } }),
  );

const boardKey = ({ classId }: { classId: string }) => schoolAdminKeys.timetable(classId);

export const usePlaceLesson = () =>
  useInstantMutation(
    (input: Cell & { classId: string; subjectId: string; roomNumber: string | null }) =>
      apiRequest(timetable.lesson(input.classId, input.day, input.period), {
        method: 'PUT',
        body: { subjectId: input.subjectId, roomNumber: input.roomNumber },
      }),
    boardKey,
    (board: TimetableBoard, input) => {
      const subject = board.subjects.find((s) => s.subjectId === input.subjectId);
      if (!subject) return board;
      const { subjectId, subjectName, staffId, teacherName } = subject;
      const lesson = toCell(
        board,
        { subjectId, subjectName, staffId, teacherName, roomNumber: input.roomNumber },
        input,
      );
      return { ...board, lessons: [...board.lessons.filter((l) => !inCell(l, input)), lesson] };
    },
  );

export const useRemoveLesson = () =>
  useInstantMutation(
    ({ classId, day, period }: Cell & { classId: string }) =>
      apiRequest(timetable.lesson(classId, day, period), { method: 'DELETE' }),
    boardKey,
    (board: TimetableBoard, cell) => ({ ...board, lessons: board.lessons.filter((l) => !inCell(l, cell)) }),
  );

export const useMoveLesson = () =>
  useInstantMutation(
    ({ classId, from, to }: { classId: string; from: Cell; to: Cell }) =>
      apiRequest(timetable.move(classId), { method: 'POST', body: { from, to } }),
    boardKey,
    (board: TimetableBoard, { from, to }) => ({
      ...board,
      lessons: board.lessons.map((l) =>
        inCell(l, from) ? toCell(board, l, to) : inCell(l, to) ? toCell(board, l, from) : l,
      ),
    }),
  );

/** Only calculates. Without a class it looks at all classes of the current year. */
export const usePreviewAutofill = () =>
  useMutation({
    mutationFn: (classId: string | undefined) =>
      apiRequest<AutofillPreview>(timetable.autofillPreview, { method: 'POST', body: { classId } }),
  });

export const useApplyAutofill = () =>
  useTimetableMutation((lessons: AutofillPreview['lessons']) =>
    apiRequest(timetable.autofill, { method: 'POST', body: { lessons } }),
  );

export const usePublishDraft = () =>
  useTimetableMutation<void>(() => apiRequest(timetable.publish, { method: 'POST' }));

export const useDiscardDraft = () =>
  useTimetableMutation<void>(() => apiRequest(timetable.draft, { method: 'DELETE' }));
