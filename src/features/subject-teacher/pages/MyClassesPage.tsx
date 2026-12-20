import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useTeacherHomework } from '@/features/homework/useHomework';
import { AnnouncementsFeedCard } from '@/shared/components/AnnouncementsFeedCard';
import { CoverLessonsCard } from '@/shared/components/CoverLessonsCard';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Chip, EmptyLine, Panel, Split } from '@/shared/components/ui/Kit';
import { cn } from '@/shared/lib/cn';
import { dayLabel, plural } from '@/shared/lib/labels';
import { useTeachingDay } from '@/shared/lib/teaching';
import type { TodayPeriod } from '@/shared/types/teaching';

/** HH:MM on this device, to mark what comes next. */
function clock(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function MyClassesPage() {
  const { user } = useAuth();
  const day = useTeachingDay();
  const homework = useTeacherHomework({ page: 1 });
  const data = day.data;
  const now = clock();
  const next = data?.today.find((p) => p.endTime > now && !p.coveredBy);
  const registers = data?.today.filter((p) => p.takesAttendance && !p.attendanceMarked && p.startTime <= now) ?? [];
  const toReview = (classId: string, subjectId: string) =>
    (homework.data?.items ?? []).filter((h) => h.classId === classId && h.subjectId === subjectId).reduce((total, h) => total + h.toReviewCount, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Hello, ${user?.fullName.split(' ')[0] ?? 'teacher'}`}
        subtitle={data ? `${dayLabel(data.date, { weekday: 'long', day: 'numeric', month: 'long' })}, ${data.today.length === 0 ? 'no lessons' : plural(data.today.length, 'lesson')}` : undefined}
      />
      {day.error ? <AlertBanner variant="error" message={getSafeErrorMessage(day.error)} /> : null}
      {day.isLoading ? <SkeletonBlock className="h-96" /> : null}

      {registers.map((p) => (
        <div key={p.classId} className="flex flex-wrap items-center gap-4 rounded-2xl bg-amber-100 px-5 py-4 text-sm text-amber-800">
          <div className="min-w-56 flex-1">
            <p className="text-base font-semibold">You have not taken the {p.className} register</p>
            <p>You teach its first period today.</p>
          </div>
          <Link
            to={`/subject-teacher/attendance/${p.classId}`}
            className="inline-flex h-12 w-full items-center justify-center rounded-[10px] bg-brand-700 px-5 text-[15px] font-semibold text-white hover:bg-brand-800 sm:w-auto"
          >
            Take the {p.className} register
          </Link>
        </div>
      ))}

      {data ? (
        <Split even>
          <div className="min-w-0 space-y-6">
            <Panel flush title="Today">
              {data.today.length === 0 ? <EmptyLine>You have no lessons today.</EmptyLine> : null}
              <ul>
                {data.today.map((p) => (
                  <Lesson key={`${p.classId}-${p.periodNumber}`} lesson={p} past={p.endTime <= now} next={p === next} running={p.startTime <= now} />
                ))}
              </ul>
            </Panel>
            <CoverLessonsCard upcoming={data.upcomingCovers} />
          </div>
          <div className="min-w-0 space-y-6">
            <section>
              <h2 className="mb-3 text-base font-semibold">Your classes</h2>
              {data.classes.length === 0 ? <p className="rounded-xl bg-slate-100 px-4 py-3 text-slate-700">Your classes show here once the school gives you a subject.</p> : null}
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
                {data.classes.map((c) => {
                  const waiting = toReview(c.classId, c.subjectId);
                  return (
                    <Link
                      key={`${c.classId}-${c.subjectId}`}
                      to={`/subject-teacher/classes/${c.classId}/${c.subjectId}`}
                      className="rounded-2xl border border-hairline bg-white px-4 py-3.5 shadow-panel hover:border-brand-300 hover:bg-slate-50"
                    >
                      <span className="block font-display text-[22px] leading-tight font-bold">{c.className}</span>
                      <span className="block truncate text-slate-600">{c.subjectName}</span>
                      <span className={cn('mt-1 block text-[13px]', waiting > 0 ? 'font-semibold text-brand-700' : 'text-slate-600')}>
                        {waiting > 0 ? `${waiting} to review` : plural(c.studentCount, 'student')}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
            <AnnouncementsFeedCard limit={3} />
          </div>
        </Split>
      ) : null}
    </div>
  );
}

function Lesson({ lesson, past, next, running }: { lesson: TodayPeriod; past: boolean; next: boolean; running: boolean }) {
  return (
    <li className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-hairline px-5 py-3 sm:px-6', past && 'text-slate-600')}>
      <span className="w-12 text-slate-600">{lesson.startTime}</span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {lesson.className} {lesson.subjectName}
        </p>
        <p className="text-slate-600">
          Period {lesson.periodNumber}
          {lesson.roomNumber ? `, room ${lesson.roomNumber}` : ''}
          {lesson.coverFor ? `, for ${lesson.coverFor}` : ''}
          {lesson.coveredBy ? `, covered by ${lesson.coveredBy}` : ''}
        </p>
      </div>
      {lesson.takesAttendance ? (
        <Link to={`/subject-teacher/attendance/${lesson.classId}`} className="inline-flex min-h-11 items-center gap-1 font-semibold text-brand-700 hover:underline">
          {lesson.attendanceMarked ? (
            <>
              <Check className="size-4" /> Register
            </>
          ) : (
            'Take register'
          )}
        </Link>
      ) : null}
      {lesson.coverFor ? <Chip tone="violet">Cover</Chip> : null}
      {next ? <Chip tone="solid">{running ? 'Now' : 'Next'}</Chip> : null}
    </li>
  );
}
