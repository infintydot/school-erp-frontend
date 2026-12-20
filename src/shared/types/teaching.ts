export interface TeachingClass {
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  studentCount: number;
}

export interface TodayPeriod {
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  roomNumber: string | null;
  /** This is the class's first period today, so this teacher takes attendance. */
  takesAttendance: boolean;
  attendanceMarked: boolean;
  /** Set when this teacher covers the lesson: the name of the teacher who is away. */
  coverFor: string | null;
  /** Set on the teacher's own lesson while someone else covers it. */
  coveredBy: string | null;
}

export interface UpcomingCover {
  date: string;
  className: string;
  subjectName: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  roomNumber: string | null;
  coverFor: string;
}

export interface TeachingDay {
  date: string;
  classes: TeachingClass[];
  today: TodayPeriod[];
  upcomingCovers: UpcomingCover[];
}

export interface TeachingRoster {
  classId: string;
  className: string;
  subjectId: string;
  subjectName: string;
  students: Array<{ studentId: string; fullName: string; rollNumber: string | null }>;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface AttendanceSheet {
  classId: string;
  className: string;
  date: string;
  /** Teacher of the first period that day, or whoever covers it. Null when the timetable has no periods for it. */
  taker: {
    name: string;
    subjectName: string;
    periodNumber: number;
    startTime: string;
    /** The teacher who is away, when the taker covers this lesson. */
    coverFor: string | null;
  } | null;
  canMark: boolean;
  /** Marking only as the class teacher, in place of the first-period teacher. */
  isBackup: boolean;
  marked: boolean;
  students: Array<{
    studentId: string;
    fullName: string;
    rollNumber: string | null;
    status: AttendanceStatus | null;
  }>;
}
