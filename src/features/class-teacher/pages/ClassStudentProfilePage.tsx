import { ChevronLeft, Phone, Plus } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useStudentsList } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Chip, EmptyLine, Fact, Meter, Panel, Split } from '@/shared/components/ui/Kit';
import { Stars } from '@/shared/components/ui/Stars';
import { formatDateShort } from '@/shared/lib/formatters';
import { plainLabel } from '@/shared/lib/labels';
import { useBehaviorHistory, useTeacherPtaList } from '../hooks/useClassTeacher';
import { useStaffStudentAttendance, useStaffStudentProgress } from '../hooks/useStaffStudentProgress';
import { MEETING_STATUS, slotLabel } from '../meetings';

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-[14px] border border-hairline bg-white px-4 py-3">
      <p className="font-display text-2xl font-bold">{value}</p>
      <p className="text-[13px] text-slate-600">{label}</p>
    </div>
  );
}

export function ClassStudentProfilePage() {
  const { studentId = '' } = useParams();
  const students = useStudentsList();
  const attendance = useStaffStudentAttendance(studentId);
  const progress = useStaffStudentProgress(studentId);
  const ratings = useBehaviorHistory(studentId);
  const meetings = useTeacherPtaList();

  const student = (students.data ?? []).find((s) => s.id === studentId);
  const exams = (progress.data?.recentExams ?? []).slice(0, 8);
  const hasMarks = exams.some((e) => !e.isAbsent);
  const given = ratings.data ?? [];
  const average = given.length > 0 ? Math.round((given.reduce((total, r) => total + r.rating, 0) / given.length) * 10) / 10 : null;
  const theirs = (meetings.data ?? []).filter((m) => m.studentId === studentId);
  const days = attendance.data;

  return (
    <div className="space-y-4">
      <Link to="/class-teacher" className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
        <ChevronLeft className="size-4" /> My class
      </Link>
      {students.error ? <AlertBanner variant="error" message={getSafeErrorMessage(students.error)} /> : null}
      {students.isLoading ? <SkeletonBlock className="h-96" /> : null}
      {students.data && !student ? <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">This student is not in your class.</p> : null}
      {student ? (
        <>
          <PageHeader title={student.fullName} subtitle={`${student.rollNumber ? `Roll ${student.rollNumber}, ` : ''}${student.admissionNumber}`} />
          <div className="grid grid-cols-3 gap-2 sm:max-w-xl sm:gap-3">
            <Stat value={days ? (days.totalDays > 0 ? `${Math.round(days.attendancePercentage)}%` : '–') : '…'} label={days && days.totalDays > 0 ? `attendance, ${days.absentDays} absent of ${days.totalDays} days` : 'attendance'} />
            <Stat value={progress.data ? (hasMarks ? `${Math.round(progress.data.overallAveragePercentage)}%` : '–') : '…'} label="average mark" />
            <Stat value={ratings.data ? (average !== null ? String(average) : '–') : '…'} label="conduct, of 5" />
          </div>
          <Split even>
            <div className="min-w-0 space-y-6">
              <Panel>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold">{student.parentName ?? 'Parent'}</p>
                    <p className="text-slate-600">Parent</p>
                  </div>
                  {student.parentPhone ? (
                    <a href={`tel:${student.parentPhone}`} aria-label={`Call ${student.parentName ?? 'the parent'}`} className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-brand-700 px-4 font-semibold text-white hover:bg-brand-800">
                      <Phone className="size-4" /> {student.parentPhone}
                    </a>
                  ) : (
                    <span className="text-slate-600">No phone saved</span>
                  )}
                </div>
                <Fact label="Blood group">{student.bloodGroup || 'Not saved'}</Fact>
                <Fact label="Date of birth">{student.dateOfBirth ? formatDateShort(student.dateOfBirth) : 'Not saved'}</Fact>
              </Panel>
              <Panel title="Latest marks">
                {progress.error ? <AlertBanner variant="error" message={getSafeErrorMessage(progress.error)} /> : null}
                {progress.data && exams.length === 0 ? <p className="text-slate-600">No marks yet.</p> : null}
                {exams.map((e) => (
                  <div key={e.examId}>
                    <div className="mb-1.5 flex items-start justify-between gap-3">
                      <span>
                        <strong className="font-semibold">{e.subjectName}</strong>
                        <span className="block text-[13px] text-slate-600">{e.title}</span>
                      </span>
                      <span className="text-right whitespace-nowrap">
                        {e.isDraft ? <Chip tone="amber" className="mr-2">Draft</Chip> : null}
                        {e.isAbsent ? 'Absent' : `${e.marksObtained} of ${e.maxMarks}`}
                      </span>
                    </div>
                    {e.isAbsent ? null : <Meter className="h-2" percent={e.percentage} warn={e.percentage < 40} label={`${Math.round(e.percentage)} percent`} />}
                  </div>
                ))}
              </Panel>
            </div>
            <div className="min-w-0 space-y-6">
              <Panel
                flush
                title="Conduct"
                action={
                  <Link to={`/class-teacher/behavior?student=${student.id}`} className="inline-flex min-h-10 items-center gap-1 font-semibold text-brand-700 hover:underline">
                    <Plus className="size-4" /> Add a rating
                  </Link>
                }
              >
                {ratings.data && given.length === 0 ? <EmptyLine>No ratings yet.</EmptyLine> : null}
                {given.map((r) => (
                  <div key={r.id} className="border-t border-hairline px-5 py-3 sm:px-6">
                    <div className="flex items-center justify-between gap-3">
                      <strong className="font-semibold">{plainLabel(r.category)}</strong>
                      <Stars value={r.rating} />
                    </div>
                    <p className="text-slate-700">{r.remarks}</p>
                    <p className="text-[13px] text-slate-600">{formatDateShort(r.createdAt)}</p>
                  </div>
                ))}
              </Panel>
              <Panel
                flush
                title="Parent meetings"
                action={
                  <Link to="/class-teacher/pta" className="inline-flex min-h-10 items-center font-semibold text-brand-700 hover:underline">
                    Open meetings
                  </Link>
                }
              >
                {theirs.length === 0 ? <EmptyLine>No meetings asked for.</EmptyLine> : null}
                {theirs.map((m) => (
                  <div key={m.id} className="border-t border-hairline px-5 py-3 sm:px-6">
                    <div className="flex items-center justify-between gap-3">
                      <strong className="font-semibold">{slotLabel(m.rescheduledSlot ?? m.requestedSlot)}</strong>
                      <Chip tone={MEETING_STATUS[m.status].tone}>{MEETING_STATUS[m.status].label}</Chip>
                    </div>
                    <p className="text-slate-700">{m.agenda}</p>
                    {m.meetingNotes ? <p className="mt-1 rounded-lg bg-slate-100 px-3 py-2 text-slate-700">{m.meetingNotes}</p> : null}
                  </div>
                ))}
              </Panel>
            </div>
          </Split>
        </>
      ) : null}
    </div>
  );
}
