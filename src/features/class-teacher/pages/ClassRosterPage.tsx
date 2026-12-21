import { useState } from 'react';
import { CalendarCheck2, ChevronLeft, ChevronRight, UserRoundCheck } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { OnboardingHubPanel } from '@/features/onboarding/components/OnboardingHubPanel';
import { useOnboardingRequests } from '@/features/onboarding/hooks/useOnboarding';
import { useClasses, useStudentsList } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AiAlertNotice } from '@/shared/components/AiFlags';
import { AnnouncementsFeedCard } from '@/shared/components/AnnouncementsFeedCard';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Input } from '@/shared/components/ui/FormControls';
import { Avatar, Chip, EmptyLine, Note, Panel, Split } from '@/shared/components/ui/Kit';
import { classLabel, dayLabel, plural } from '@/shared/lib/labels';
import { useAttendanceSheet } from '@/shared/lib/teaching';
import { useTeacherPtaList } from '../hooks/useClassTeacher';

export function ClassRosterPage() {
  const { user, switchActiveRole } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const classes = useClasses();
  const mine = (classes.data ?? []).find((c) => c.id === user?.assignedClassId || (user?.staffId && c.classTeacherStaffId === user.staffId));
  const classId = mine?.id ?? user?.assignedClassId ?? null;
  const name = mine ? classLabel(mine) : (user?.assignedClassName ?? null);

  if (searchParams.get('view') === 'requests') {
    return (
      <div className="space-y-4">
        <button type="button" onClick={() => setSearchParams({}, { replace: true })} className="inline-flex min-h-10 cursor-pointer items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
          <ChevronLeft className="size-4" /> My class
        </button>
        <PageHeader title="Join requests" />
        <OnboardingHubPanel mode="class-teacher" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={name ? `Class ${name}` : 'My class'}
        actions={
          user?.effectiveRoles.includes('SUBJECT_TEACHER') ? (
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                switchActiveRole('SUBJECT_TEACHER');
                navigate('/subject-teacher');
              }}
            >
              My subject classes
            </Button>
          ) : undefined
        }
      />
      {classId ? <AiAlertNotice to="/class-teacher/ai-help" /> : null}
      {!classes.isLoading && !classId ? <Note tone="amber">You are not the class teacher of a class yet. The school office can set this under Students &amp; staff.</Note> : null}
      <Split className="lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,1fr)]">
        {classId ? <Students classId={classId} /> : <AnnouncementsFeedCard limit={4} />}
        <div className="min-w-0 space-y-6 max-lg:order-first">
          {classId ? <Today classId={classId} /> : null}
          <Waiting onRequests={() => setSearchParams({ view: 'requests' })} />
          {classId ? <AnnouncementsFeedCard limit={3} /> : null}
        </div>
      </Split>
    </div>
  );
}

function Today({ classId }: { classId: string }) {
  const sheet = useAttendanceSheet(classId, undefined);
  if (sheet.isLoading) return <SkeletonBlock className="h-36 rounded-[18px]" />;
  if (!sheet.data) return null;
  const { students, marked, date } = sheet.data;
  const away = students.filter((s) => s.status === 'absent' || s.status === 'excused');
  return (
    <section className="space-y-3.5 rounded-[18px] bg-highlight p-5 text-white">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-display text-[28px] leading-tight font-bold">{marked ? `${students.length - away.length} of ${students.length}` : 'Not taken yet'}</p>
          <p className="text-highlight-soft">{marked ? 'are at school today' : `Register for ${dayLabel(date, { weekday: 'long', day: 'numeric', month: 'long' })}`}</p>
        </div>
        <Link to="/class-teacher/attendance" className="inline-flex h-11 shrink-0 items-center rounded-[10px] bg-white px-4 font-semibold text-highlight">
          Register
        </Link>
      </div>
      {marked ? <p className="border-t border-white/30 pt-3">{away.length === 0 ? 'No one is away.' : `Away: ${away.map((s) => s.fullName).join(', ')}`}</p> : null}
    </section>
  );
}

function Waiting({ onRequests }: { onRequests: () => void }) {
  const meetings = useTeacherPtaList();
  const requests = useOnboardingRequests({ status: 'pending', targetType: 'student' });
  const asked = (meetings.data ?? []).filter((m) => m.status === 'pending');
  const joining = requests.data ?? [];
  const row = 'flex min-h-[62px] w-full cursor-pointer items-center gap-3 border-t border-hairline px-5 text-left first:border-0 hover:bg-slate-50 sm:px-6';
  return (
    <Panel flush>
      <Link to="/class-teacher/pta" className={row}>
        <CalendarCheck2 className="size-[22px] shrink-0 text-brand-600" />
        <span className="min-w-0 flex-1">
          <strong className="block font-semibold">{asked.length > 0 ? plural(asked.length, 'meeting request') : 'Parent meetings'}</strong>
          <span className="block truncate text-slate-600">{asked.length > 0 ? asked.map((m) => m.parentName).join(', ') : 'No new requests'}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-slate-600" />
      </Link>
      <button type="button" onClick={onRequests} className={row}>
        <UserRoundCheck className="size-[22px] shrink-0 text-brand-600" />
        <span className="min-w-0 flex-1">
          <strong className="block font-semibold">{joining.length > 0 ? `${plural(joining.length, 'student')} asked to join` : 'Join requests and links'}</strong>
          <span className="block truncate text-slate-600">{joining.length > 0 ? joining.map((r) => r.applicantName).join(', ') : 'Share a link with new families'}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-slate-600" />
      </button>
    </Panel>
  );
}

function Students({ classId }: { classId: string }) {
  const students = useStudentsList();
  const sheet = useAttendanceSheet(classId, undefined);
  const [search, setSearch] = useState('');
  const today = new Map((sheet.data?.students ?? []).map((s) => [s.studentId, s.status]));
  const text = search.trim().toLowerCase();
  const mine = (students.data ?? []).filter((s) => s.classId === classId && (s.status ?? 'active') === 'active');
  const shown = mine
    .filter((s) => `${s.fullName} ${s.rollNumber ?? ''} ${s.admissionNumber}`.toLowerCase().includes(text))
    .sort((a, b) => (a.rollNumber ?? '').localeCompare(b.rollNumber ?? '', undefined, { numeric: true }) || a.fullName.localeCompare(b.fullName));
  return (
    <Panel
      flush
      title={students.data ? plural(mine.length, 'student') : 'Students'}
      action={<Input type="search" aria-label="Find a student" placeholder="Find a student" className="w-52" value={search} onChange={(e) => setSearch(e.target.value)} />}
    >
      {students.error ? (
        <div className="p-5">
          <AlertBanner variant="error" message={getSafeErrorMessage(students.error)} />
        </div>
      ) : null}
      {students.isLoading ? <SkeletonBlock className="m-5 h-72" /> : null}
      {students.data && shown.length === 0 ? <EmptyLine>{text ? 'No student matches this search.' : 'No students in this class yet.'}</EmptyLine> : null}
      <ul>
        {shown.map((s) => {
          const status = today.get(s.id);
          return (
            <li key={s.id} className="border-t border-hairline">
              <Link to={`/class-teacher/my-class/${s.id}`} className="flex min-h-[62px] items-center gap-3 px-5 hover:bg-slate-50 sm:px-6">
                <Avatar name={s.fullName} className="bg-brand-50 text-brand-700" />
                <span className="min-w-0 flex-1">
                  <strong className="block font-semibold">{s.fullName}</strong>
                  <span className="text-slate-600">{s.rollNumber ? `Roll ${s.rollNumber}` : s.admissionNumber}</span>
                </span>
                {status === 'absent' ? <Chip tone="alert">Absent</Chip> : status === 'late' ? <Chip tone="amber">Late</Chip> : status === 'excused' ? <Chip tone="dark">Excused</Chip> : null}
                <ChevronRight className="size-5 shrink-0 text-slate-600" />
              </Link>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
