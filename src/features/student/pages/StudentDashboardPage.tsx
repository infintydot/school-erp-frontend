import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { localIsoDate } from '@/features/homework/homeworkFormat';
import type { StudentHomeworkItem } from '@/features/homework/homeworkTypes';
import { useStudentHomework } from '@/features/homework/useHomework';
import { AnnouncementsFeedCard } from '@/shared/components/AnnouncementsFeedCard';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Card } from '@/shared/components/ui/Card';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { cn } from '@/shared/lib/cn';
import { getInitials } from '@/shared/lib/formatters';
import { useStudentDashboard } from '../hooks/useStudent';
import type { StudentDashboardDTO } from '../types/studentTypes';

type Lesson = StudentDashboardDTO['timetable'][number];

const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const pad = (value: number) => String(value).padStart(2, '0');
const minutes = (time: string) => {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
};

function dueLabel(item: StudentHomeworkItem): { text: string; urgent: boolean } {
  const due = item.dueDate.slice(0, 10);
  if (item.isOverdue || due < localIsoDate()) return { text: 'Overdue', urgent: true };
  if (due === localIsoDate()) return { text: 'Today', urgent: true };
  if (due === localIsoDate(1)) return { text: 'Tomorrow', urgent: false };
  const date = new Date(`${due}T00:00:00`);
  const format: Intl.DateTimeFormatOptions = due <= localIsoDate(6) ? { weekday: 'long' } : { day: 'numeric', month: 'short' };
  return { text: new Intl.DateTimeFormat('en-IN', format).format(date), urgent: false };
}

export function StudentDashboardPage() {
  const navigate = useNavigate();
  const dash = useStudentDashboard();
  const homework = useStudentHomework();
  const [question, setQuestion] = useState('');

  const ask = (event: FormEvent) => {
    event.preventDefault();
    navigate('/student/ai-doubts', { state: { question: question.trim() } });
  };

  const profile = dash.data?.profile;
  const toDo = (homework.data?.items ?? [])
    .filter((item) => item.submissionStatus === 'pending' || item.submissionStatus === 'returned')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const today = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

  return (
    <div className="mx-auto max-w-5xl space-y-[18px] text-[15px]">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl leading-tight font-bold tracking-[-0.02em]">
            Hi {profile ? profile.fullName.trim().split(/\s+/)[0] : 'there'}
          </h1>
          <p className="text-slate-600">
            {profile && profile.className !== '—' ? `Class ${profile.className}, ` : ''}
            {today}
          </p>
        </div>
        <Link
          to="/settings"
          aria-label="Your profile"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-700 font-semibold text-white"
        >
          {getInitials(profile?.fullName)}
        </Link>
      </header>
      {dash.error ? <AlertBanner variant="error" message={getSafeErrorMessage(dash.error)} /> : null}

      <div className="grid items-start gap-[18px] lg:grid-cols-2 lg:gap-6">
        {dash.data ? <Lessons timetable={dash.data.timetable} /> : dash.isLoading ? <SkeletonBlock className="h-64" /> : null}

        <div className="space-y-[18px] lg:space-y-6">
          <section>
            <h2 className="mb-2 text-lg leading-snug font-semibold">Homework to hand in</h2>
            {homework.error ? (
              <AlertBanner variant="error" message={getSafeErrorMessage(homework.error)} />
            ) : homework.isLoading ? (
              <SkeletonBlock className="h-32" />
            ) : toDo.length === 0 ? (
              <p className="rounded-[14px] bg-slate-100 px-4 py-5 text-slate-700">Nothing to hand in.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {toDo.slice(0, 3).map((item) => {
                  const due = dueLabel(item);
                  return (
                    <Link key={item.id} to="/student/homework" className="flex min-h-16 items-center gap-3 rounded-[14px] bg-slate-100 px-4 py-2.5">
                      <span className="min-w-0 flex-1">
                        <strong className="block truncate font-semibold">{item.title}</strong>
                        <span className="text-sm text-slate-600">
                          {item.subjectName}
                          {item.submissionStatus === 'returned' ? ', sent back to you' : ''}
                        </span>
                      </span>
                      <span className={cn('rounded-lg px-2.5 py-1 text-[13px] font-semibold', due.urgent ? 'bg-rose-600 text-white' : 'bg-white text-slate-700')}>
                        {due.text}
                      </span>
                    </Link>
                  );
                })}
                {toDo.length > 3 ? (
                  <Link to="/student/homework" className="flex min-h-11 items-center gap-1.5 font-semibold text-brand-700">
                    See all {toDo.length} <ArrowRight className="size-[18px]" />
                  </Link>
                ) : null}
              </div>
            )}
          </section>

          <form onSubmit={ask} className="flex flex-col gap-3 rounded-[18px] bg-highlight p-4 text-white">
            <label htmlFor="ask" className="font-display text-base font-semibold">
              Stuck on something?
            </label>
            <div className="flex gap-2">
              <input
                id="ask"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Type your question"
                className="h-12 min-w-0 flex-1 rounded-xl bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-500"
              />
              <button type="submit" aria-label="Ask" className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-accent text-slate-900">
                <ArrowUp className="size-[22px]" />
              </button>
            </div>
          </form>
        </div>

        <AnnouncementsFeedCard title="Announcements" limit={5} />
        {dash.data && dash.data.staffDirectory.length > 0 ? (
          <Card className="px-5 pt-4 pb-1 text-sm">
            <h2 className="mb-1 text-base font-semibold">Your teachers</h2>
            {dash.data.staffDirectory.map((teacher) => (
              <div key={`${teacher.subject}-${teacher.name}`} className="flex min-h-12 items-center justify-between gap-3 border-b border-hairline last:border-0">
                <span className="font-semibold">{teacher.subject}</span>
                <span className="text-slate-600">{teacher.name}</span>
              </div>
            ))}
          </Card>
        ) : null}
      </div>
    </div>
  );
}

/** What is on now and next, and the whole week when asked for. */
function Lessons({ timetable }: { timetable: Lesson[] }) {
  const [openDay, setOpenDay] = useState<number | null>(null);
  const now = new Date();
  const weekday = now.getDay() || 7;
  const time = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const lessonsOn = (day: number) =>
    timetable.filter((l) => l.dayOfWeek === day).sort((a, b) => a.startTime.localeCompare(b.startTime));

  const today = lessonsOn(weekday);
  const current = today.find((l) => l.startTime <= time && time < l.endTime);
  const upcoming = today.filter((l) => l.startTime > time);
  const main = current ?? upcoming[0];
  const after = current ? upcoming : upcoming.slice(1);
  const days = [...new Set(timetable.map((l) => l.dayOfWeek))].filter((d) => d > 0).sort((a, b) => a - b);
  const progress = current
    ? Math.round(((minutes(time) - minutes(current.startTime)) / Math.max(1, minutes(current.endTime) - minutes(current.startTime))) * 100)
    : 0;

  const row = (lesson: Lesson) => (
    <div key={`${lesson.dayOfWeek}-${lesson.startTime}`} className="grid min-h-12 grid-cols-[56px_1fr_auto] items-center gap-2 border-b border-hairline tabular-nums">
      <span className="text-slate-600">{lesson.startTime}</span>
      <strong className="font-semibold">{lesson.subject}</strong>
      <span className="text-sm text-slate-600">{lesson.teacher}</span>
    </div>
  );

  return (
    <section aria-label="Lessons">
      <div className="flex flex-col gap-3 rounded-[18px] bg-[#c8f0f7] p-[18px] text-[#0b2f3d]">
        {main ? (
          <>
            <div className="flex justify-between text-sm font-semibold">
              <span>{current ? 'Now' : 'Next'}</span>
              <span>{current ? `Until ${main.endTime}` : `Starts ${main.startTime}`}</span>
            </div>
            <div>
              <p className="font-display text-[28px] leading-tight font-bold tracking-[-0.02em]">{main.subject}</p>
              <p>{main.teacher}</p>
            </div>
            {current ? (
              <div role="img" aria-label={`${progress} percent of this lesson is over`} className="h-1.5 rounded-full bg-[#8fd5e3]">
                <div className="h-full rounded-full bg-[#0b6f86]" style={{ width: `${progress}%` }} />
              </div>
            ) : null}
          </>
        ) : (
          <p className="font-display text-[22px] leading-tight font-bold">
            {today.length > 0 ? 'Lessons are over for today' : timetable.length > 0 ? 'No lessons today' : 'Your timetable is not published yet'}
          </p>
        )}
      </div>
      {openDay === null ? after.slice(0, 2).map(row) : null}
      {openDay !== null ? (
        <>
          <div role="group" aria-label="Day" className="flex flex-wrap gap-1.5 py-3">
            {days.map((day) => (
              <button
                key={day}
                type="button"
                aria-pressed={openDay === day}
                onClick={() => setOpenDay(day)}
                className={cn('h-11 cursor-pointer rounded-[10px] px-3 text-sm font-semibold', openDay === day ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-700')}
              >
                {DAYS[day]?.slice(0, 3)}
              </button>
            ))}
          </div>
          {lessonsOn(openDay).map(row)}
        </>
      ) : null}
      {days.length > 0 ? (
        <button
          type="button"
          onClick={() => setOpenDay(openDay === null ? (days.includes(weekday) ? weekday : days[0]!) : null)}
          className="flex min-h-12 cursor-pointer items-center gap-1.5 font-semibold text-brand-700"
        >
          {openDay !== null ? 'Show less' : today.length > 0 ? `See all ${today.length} periods` : 'See the week'}
          {openDay === null ? <ArrowRight className="size-[18px]" /> : null}
        </button>
      ) : null}
    </section>
  );
}
