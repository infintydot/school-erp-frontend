import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import type { PostDoubtInput } from '../schemas/studentSchemas';
import type {
  AiSmartNoteItem,
  StudentBadgeItem,
  StudentDashboardDTO,
  StudentDoubtItem,
  StudentExamProgressItem,
  StudentHomeworkItem,
  StudentLibraryResponse,
} from '../types/studentTypes';

function extractList<T>(raw: unknown, keys: string[]): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (raw && typeof raw === 'object') {
    const rec = raw as Record<string, unknown>;
    for (const k of keys) {
      if (Array.isArray(rec[k])) return rec[k] as T[];
    }
  }
  return [];
}

const DAY_NAMES = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const studentService = {
  async getDashboard(): Promise<StudentDashboardDTO> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.student.dashboard);
    const prof = (raw.profile ?? raw.student ?? raw) as Record<string, unknown>;
    const classInfo = (
      raw.classInfo && typeof raw.classInfo === 'object' ? raw.classInfo : null
    ) as Record<string, unknown> | null;

    const className = classInfo
      ? [classInfo.gradeName, classInfo.section].filter(Boolean).join('-') || '—'
      : String(prof.className ?? '—');
    const classTeacherName =
      (classInfo && typeof classInfo.classTeacherName === 'string' && classInfo.classTeacherName) ||
      (typeof prof.classTeacherName === 'string' ? prof.classTeacherName : 'Class Teacher');

    const rawStaff = Array.isArray(raw.staffDirectory)
      ? raw.staffDirectory
      : Array.isArray(raw.subjectTeachers)
        ? raw.subjectTeachers
        : [];
    const staffDirectory: StudentDashboardDTO['staffDirectory'] = rawStaff.map((item) => {
      const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        name: String(rec.name ?? rec.teacherName ?? 'Teacher'),
        subject: String(rec.subject ?? rec.subjectName ?? 'Subject'),
        role: String(rec.role ?? 'Subject Teacher'),
      };
    });

    const rawTimetable = Array.isArray(raw.timetable) ? raw.timetable : [];
    const timetable: StudentDashboardDTO['timetable'] = rawTimetable.map((item) => {
      const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const dayNum = typeof rec.dayOfWeek === 'number' ? rec.dayOfWeek : 0;
      const dayLabel = DAY_NAMES[dayNum] ? `${DAY_NAMES[dayNum]} ` : '';
      const period =
        typeof rec.period === 'string'
          ? rec.period
          : `${dayLabel}P${String(rec.periodNumber ?? '1')}`;
      const time =
        typeof rec.time === 'string'
          ? rec.time
          : rec.startTime && rec.endTime
            ? `${String(rec.startTime)}–${String(rec.endTime)}`
            : '—';
      return {
        period,
        time,
        subject: String(rec.subject ?? rec.subjectName ?? 'Subject'),
        teacher: String(rec.teacher ?? rec.teacherName ?? 'Teacher'),
      };
    });

    return {
      profile: {
        fullName: String(prof.fullName ?? prof.name ?? 'Student'),
        rollNumber: String(prof.rollNumber ?? '—'),
        admissionNumber: String(prof.admissionNumber ?? '—'),
        className,
        classTeacherName,
      },
      staffDirectory,
      timetable,
    };
  },

  async listHomework(): Promise<StudentHomeworkItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.student.homework);
    const list = extractList<Record<string, unknown>>(raw, ['items', 'homework']);
    return list.map((hw) => {
      const subStatus = String(hw.submissionStatus ?? hw.status ?? 'pending');
      const isSubmitted =
        subStatus === 'submitted' || subStatus === 'late' || subStatus === 'reviewed';
      const status: StudentHomeworkItem['status'] = isSubmitted
        ? 'submitted'
        : Boolean(hw.isOverdue) || subStatus === 'overdue'
          ? 'overdue'
          : 'pending';
      return {
        id: String(hw.id ?? ''),
        subjectName: String(hw.subjectName ?? 'Subject'),
        title: String(hw.title ?? ''),
        description: String(hw.description ?? ''),
        dueDate: String(hw.dueDate ?? ''),
        status,
      };
    });
  },

  async markHomeworkSubmitted(id: string): Promise<void> {
    await apiRequest<unknown>(API_ENDPOINTS.student.homeworkSubmit(id), {
      method: 'POST',
      body: {
        submissionText: 'Completed and submitted via Student Portal.',
      },
    });
  },

  async getProgress(): Promise<StudentExamProgressItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.student.progress);
    const list = extractList<Record<string, unknown>>(raw, [
      'recentExams',
      'marks',
      'exams',
      'progress',
      'items',
    ]);
    return list.map((item) => {
      const pct = Number(item.percentage ?? 0);
      const rawBucket = String(item.bucket ?? '');
      const bucket: StudentExamProgressItem['bucket'] =
        rawBucket === 'weak' || rawBucket === 'high' || rawBucket === 'average'
          ? rawBucket
          : pct < 40
            ? 'weak'
            : pct >= 90
              ? 'high'
              : 'average';
      return {
        id: String(item.examId ?? item.id ?? ''),
        examTitle: String(item.title ?? item.examTitle ?? 'Exam'),
        examType: String(item.examType ?? 'monthly'),
        subjectName: String(item.subjectName ?? 'Subject'),
        marksObtained: Number(item.marksObtained ?? 0),
        maxMarks: Number(item.maxMarks ?? 100),
        percentage: pct,
        bucket,
        examDate: String(item.examDate ?? ''),
      };
    });
  },

  async listDoubts(): Promise<StudentDoubtItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.student.doubts);
    const rows = extractList<Record<string, unknown>>(raw, ['doubts', 'items']);
    return rows.map((row) => ({
      id: String(row.id ?? ''),
      subjectName: String(row.subjectName ?? 'Subject'),
      chapter:
        typeof row.chapterTopic === 'string'
          ? row.chapterTopic
          : typeof row.chapter === 'string'
            ? row.chapter
            : undefined,
      question: String(row.question ?? ''),
      status: row.status === 'resolved' ? 'resolved' : 'pending',
      teacherReply:
        typeof row.answer === 'string'
          ? row.answer
          : typeof row.teacherReply === 'string'
            ? row.teacherReply
            : null,
      createdAt: String(row.createdAt ?? new Date().toISOString()),
    }));
  },

  async postDoubt(payload: PostDoubtInput): Promise<StudentDoubtItem> {
    const row = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.student.doubts, {
      method: 'POST',
      body: {
        subjectId: payload.subjectId,
        chapterTopic: payload.chapter,
        question: payload.question,
      },
    });
    return {
      id: String(row.id ?? ''),
      subjectName: String(row.subjectName ?? 'Subject'),
      chapter: String(row.chapterTopic ?? payload.chapter),
      question: String(row.question ?? payload.question),
      status: row.status === 'resolved' ? 'resolved' : 'pending',
      teacherReply: typeof row.answer === 'string' ? row.answer : null,
      createdAt: String(row.createdAt ?? new Date().toISOString()),
    };
  },

  async listBadges(): Promise<StudentBadgeItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.student.badges);
    const rows = extractList<Record<string, unknown>>(raw, ['badges', 'items']);
    return rows.map((row) => ({
      id: String(row.id ?? ''),
      name: String(row.title ?? row.name ?? 'Achievement Badge'),
      description: String(row.description ?? ''),
      earnedAt: typeof row.awardedAt === 'string' ? row.awardedAt : typeof row.earnedAt === 'string' ? row.earnedAt : undefined,
      tier:
        row.tier === 'gold' || row.tier === 'silver' || row.tier === 'bronze'
          ? row.tier
          : 'gold',
    }));
  },

  async getLibrary(): Promise<StudentLibraryResponse> {
    const raw = await apiRequest<Record<string, unknown>>(API_ENDPOINTS.student.library);
    const rawLoans = Array.isArray(raw.myLoans)
      ? raw.myLoans
      : Array.isArray(raw.borrowedBooks)
        ? raw.borrowedBooks
        : [];
    const borrowedBooks: StudentLibraryResponse['borrowedBooks'] = rawLoans.map((item) => {
      const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        id: String(rec.id ?? ''),
        title: String(rec.bookTitle ?? rec.title ?? 'Book'),
        author: String(rec.author ?? ''),
        dueDate: String(rec.dueDate ?? ''),
        isOverdue: Boolean(rec.isOverdue) || rec.status === 'overdue',
      };
    });

    return {
      borrowedBooks,
      catalog: Array.isArray(raw.catalog)
        ? (raw.catalog as StudentLibraryResponse['catalog'])
        : [],
    };
  },

  async getAiNotes(): Promise<AiSmartNoteItem[]> {
    const raw = await apiRequest<unknown>(API_ENDPOINTS.student.aiNotes);
    const rows = extractList<Record<string, unknown>>(raw, ['notes', 'aiNotes', 'items']);
    return rows.map((row) => {
      const targetBucket = String(row.targetBucket ?? row.tier ?? 'standard');
      const tier: AiSmartNoteItem['tier'] =
        targetBucket === 'weak' || targetBucket === 'weak_recovery'
          ? 'weak_recovery'
          : targetBucket === 'high' || targetBucket === 'hots_advanced'
            ? 'hots_advanced'
            : 'standard';

      const keywords = Array.isArray(row.summaryKeywords)
        ? row.summaryKeywords.map(String)
        : Array.isArray(row.keywords)
          ? row.keywords.map(String)
          : [];
      const flowchartSteps = Array.isArray(row.bulletFlowchart)
        ? row.bulletFlowchart.map(String)
        : Array.isArray(row.flowchartSteps)
          ? row.flowchartSteps.map(String)
          : [];
      const hotsQuestions = Array.isArray(row.hotsQuestions)
        ? row.hotsQuestions.map(String)
        : [];

      let shortSummary = typeof row.shortSummary === 'string' ? row.shortSummary : '';
      if (!shortSummary && Array.isArray(row.shortAnswers) && row.shortAnswers.length > 0) {
        shortSummary = row.shortAnswers
          .map((qa) => {
            const obj = (qa && typeof qa === 'object' ? qa : {}) as Record<string, unknown>;
            return obj.question && obj.answer ? `${String(obj.question)} — ${String(obj.answer)}` : '';
          })
          .filter(Boolean)
          .join(' • ');
      }

      return {
        id: String(row.id ?? ''),
        subjectName: String(row.subjectName ?? 'Subject'),
        chapterTitle: String(row.chapterTopic ?? row.chapterTitle ?? 'Revision Notes'),
        recentScore: Number(row.recentScore ?? (tier === 'weak_recovery' ? 35 : tier === 'hots_advanced' ? 92 : 70)),
        tier,
        keywords,
        shortSummary: shortSummary || 'Focused revision points tailored to your recent assessment.',
        flowchartSteps,
        hotsQuestions,
      };
    });
  },
};
