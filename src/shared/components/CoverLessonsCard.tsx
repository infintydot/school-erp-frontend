import { Button } from '@/shared/components/ui/Button';
import { Panel } from '@/shared/components/ui/Kit';
import { formatDay } from '@/shared/lib/formatters';
import type { TodayPeriod, UpcomingCover } from '@/shared/types/teaching';

/** Lessons this teacher takes for someone who is away. Shows nothing when there are none. */
export function CoverLessonsCard({
  today = [],
  upcoming,
  onTakeAttendance,
}: {
  today?: TodayPeriod[];
  upcoming: UpcomingCover[];
  onTakeAttendance?: (period: TodayPeriod) => void;
}) {
  const covers = today.filter((p) => p.coverFor !== null);
  const rows = [
    ...covers.map((lesson) => ({ key: `${lesson.classId}-${lesson.periodNumber}`, day: 'Today', lesson, register: lesson.takesAttendance ? lesson : null })),
    ...upcoming.map((lesson) => ({ key: `${lesson.date}-${lesson.className}-${lesson.periodNumber}`, day: formatDay(lesson.date), lesson, register: null })),
  ];
  if (rows.length === 0) return null;
  return (
    <Panel flush title="Cover lessons" sub="Lessons you take while another teacher is away.">
      <ul>
        {rows.map(({ key, day, lesson, register }) => (
          <li key={key} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hairline px-5 py-3 sm:px-6">
            <div className="w-24">
              <p className="font-semibold">{day}</p>
              <p className="text-[13px] text-slate-600">
                {lesson.startTime}–{lesson.endTime}
              </p>
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {lesson.className} {lesson.subjectName}
              </p>
              <p className="text-slate-600">
                For {lesson.coverFor}
                {lesson.roomNumber ? `, room ${lesson.roomNumber}` : ''}
              </p>
            </div>
            {register && onTakeAttendance ? (
              <Button variant={register.attendanceMarked ? 'outline' : 'primary'} onClick={() => onTakeAttendance(register)}>
                {register.attendanceMarked ? 'Open register' : 'Take register'}
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
