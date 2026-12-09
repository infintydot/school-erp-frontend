import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  CalendarCheck2,
  ClipboardCheck,
  GraduationCap,
  PhoneCall,
  ShieldCheck,
  Star,
  TrendingUp,
} from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useClasses, useStudentsList } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import {
  EmptyState,
  PageHeader,
  SkeletonBlock,
  StarRating,
  StatCard,
} from '@/shared/components/ui/DataDisplay';
import { formatDateTime, formatPercentage, getInitials } from '@/shared/lib/formatters';
import { useBehaviorHistory, useTeacherPtaList } from '../hooks/useClassTeacher';

// TODO: wire backend endpoint GET /api/v1/teachers/students/:studentId/summary when exposed in openapi.json
interface SubjectMarkPreview {
  subject: string;
  examTitle: string;
  marksObtained: number;
  maxMarks: number;
}

const SAMPLE_SUBJECT_MARKS: SubjectMarkPreview[] = [
  { subject: 'Mathematics', examTitle: 'Monthly Assessment', marksObtained: 84, maxMarks: 100 },
  { subject: 'Science', examTitle: 'Monthly Assessment', marksObtained: 78, maxMarks: 100 },
  { subject: 'English', examTitle: 'Monthly Assessment', marksObtained: 91, maxMarks: 100 },
  { subject: 'Social Science', examTitle: 'Monthly Assessment', marksObtained: 72, maxMarks: 100 },
];

export function ClassStudentProfilePage() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();

  const students = useStudentsList();
  const classes = useClasses();
  const behaviorHistory = useBehaviorHistory(studentId ?? null);
  const ptaList = useTeacherPtaList();

  const student = (students.data ?? []).find((s) => s.id === studentId);
  const classLabel =
    student?.className ??
    (student?.classId
      ? (() => {
          const cls = (classes.data ?? []).find((c) => c.id === student.classId);
          return cls ? `Grade ${cls.gradeName}-${cls.section}` : undefined;
        })()
      : undefined) ??
    'Assigned Class';

  const studentPta = (ptaList.data ?? []).filter((p) => p.studentId === studentId);
  const ratings = behaviorHistory.data ?? [];
  const avgBehavior =
    ratings.length > 0
      ? Math.round((ratings.reduce((acc, r) => acc + r.rating, 0) / ratings.length) * 10) / 10
      : null;

  const overallMarksPct =
    Math.round(
      (SAMPLE_SUBJECT_MARKS.reduce((acc, m) => acc + (m.marksObtained / m.maxMarks) * 100, 0) /
        SAMPLE_SUBJECT_MARKS.length) *
        10,
    ) / 10;

  const academicStanding =
    overallMarksPct >= 90
      ? { label: 'High Achiever (90+)', tone: 'emerald' as const }
      : overallMarksPct < 40
        ? { label: 'Needs Support (<40)', tone: 'rose' as const }
        : { label: 'Steady Progress (40–89)', tone: 'amber' as const };

  return (
    <div className="space-y-6">
      <PageHeader
        title={student ? student.fullName : 'Student Profile'}
        subtitle={
          student
            ? `${classLabel} • Roll ${student.rollNumber} • Admission ${student.admissionNumber}`
            : 'Detailed student academic, attendance & conduct profile.'
        }
        badge={
          <Badge tone="emerald">
            <ShieldCheck className="h-3 w-3" /> Fees Strictly Hidden
          </Badge>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/class-teacher/my-class')}>
              <ArrowLeft className="h-4 w-4" /> Back to My Class
            </Button>
            <Link to="/class-teacher/behavior">
              <Button size="sm">
                <Star className="h-4 w-4" /> Rate Behavior
              </Button>
            </Link>
          </div>
        }
      />

      {students.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(students.error)} />
      ) : null}

      {students.isLoading ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-32" />
          <SkeletonBlock className="h-48" />
        </div>
      ) : !student ? (
        <EmptyState
          icon={<GraduationCap className="h-5 w-5" />}
          title="Student record not found"
          description="Return to My Class to select an active student in your roster."
          action={
            <Button onClick={() => navigate('/class-teacher/my-class')}>Go to My Class</Button>
          }
        />
      ) : (
        <>
          {/* Student Overview Header Card */}
          <Card>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-teal-700 text-lg font-bold text-white">
                  {getInitials(student.fullName)}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">{student.fullName}</h2>
                    <Badge tone={academicStanding.tone}>{academicStanding.label}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {classLabel} • Roll <span className="font-mono">{student.rollNumber}</span> •
                    Adm <span className="font-mono">{student.admissionNumber}</span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone="rose">Blood: {student.bloodGroup ?? '—'}</Badge>
                    {student.gender ? (
                      <Badge tone="slate" className="capitalize">
                        {student.gender}
                      </Badge>
                    ) : null}
                    {student.aadhaarMasked ? (
                      <Badge tone="slate" className="font-mono">
                        UID: {student.aadhaarMasked}
                      </Badge>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs">
                <p className="font-semibold text-slate-500">Parent / Guardian Contact</p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {student.parentName ?? 'Parent'}
                </p>
                {student.parentPhone ? (
                  <a
                    href={`tel:${student.parentPhone}`}
                    className="mt-1.5 inline-flex items-center gap-1.5 font-mono font-semibold text-teal-700 hover:underline"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    {student.parentPhone}
                  </a>
                ) : (
                  <p className="mt-1 text-slate-500">No phone listed</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Academic & Conduct KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Attendance Percentage"
              value="94.5%"
              subtext="38 Present • 2 Absent • 0 Late"
              icon={<ClipboardCheck className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              label="Overall Marks Percentage"
              value={formatPercentage(overallMarksPct)}
              subtext="Across recent monthly tests"
              icon={<TrendingUp className="h-5 w-5" />}
              tone="teal"
            />
            <StatCard
              label="5-Star Conduct Average"
              value={avgBehavior !== null ? `${avgBehavior} / 5` : 'No ratings'}
              subtext={`${ratings.length} teacher review(s)`}
              icon={<Award className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label="PTA Appointments"
              value={studentPta.length}
              subtext="Parent 1-on-1 requests"
              icon={<CalendarCheck2 className="h-5 w-5" />}
              tone="indigo"
            />
          </div>

          <AlertBanner
            variant="info"
            message="Individual attendance % and subject marks preview currently use a structured summary placeholder until GET /api/v1/teachers/students/:studentId/summary is added in the backend; 5-Star Behavior & PTA records below are fetched live."
          />

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Subject Marks Breakdown */}
            <Card className="lg:col-span-6">
              <CardHeader
                title="Recent Marks & Subject Standing"
                description="Subject-wise scores and performance tier (<40 Weak / 40–89 Average / 90+ High)."
              />
              <CardContent className="space-y-3">
                {SAMPLE_SUBJECT_MARKS.map((m) => {
                  const pct = Math.round((m.marksObtained / m.maxMarks) * 100);
                  const tone = pct >= 90 ? 'emerald' : pct < 40 ? 'rose' : 'amber';
                  return (
                    <div key={m.subject} className="rounded-xl border border-slate-200/80 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{m.subject}</p>
                          <p className="text-[11px] text-slate-500">{m.examTitle}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-slate-900">
                            {m.marksObtained}/{m.maxMarks}
                          </span>
                          <Badge tone={tone}>{pct}%</Badge>
                        </div>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            tone === 'emerald'
                              ? 'bg-emerald-600'
                              : tone === 'rose'
                                ? 'bg-rose-500'
                                : 'bg-amber-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Live Behavior & PTA History */}
            <div className="space-y-6 lg:col-span-6">
              <Card>
                <CardHeader
                  title="5-Star Behavior & Activity History (Live)"
                  action={
                    <Link
                      to="/class-teacher/behavior"
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      + Add Rating
                    </Link>
                  }
                />
                <CardContent className="divide-y divide-slate-100 p-0">
                  {behaviorHistory.isLoading ? (
                    <div className="p-5">
                      <SkeletonBlock className="h-16" />
                    </div>
                  ) : ratings.length === 0 ? (
                    <p className="p-6 text-center text-xs text-slate-500">
                      No 5-star behavior ratings logged yet for {student.fullName}.
                    </p>
                  ) : (
                    ratings.map((b) => (
                      <div
                        key={b.id}
                        className="flex items-start justify-between gap-3 px-5 py-3.5"
                      >
                        <div>
                          <Badge tone="teal" className="capitalize">
                            {b.category}
                          </Badge>
                          <p className="mt-1 text-xs text-slate-700">{b.remarks}</p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {formatDateTime(b.createdAt)}
                          </p>
                        </div>
                        <StarRating value={b.rating} readOnly />
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader
                  title="PTA Meeting Log (Live)"
                  action={
                    <Link
                      to="/class-teacher/pta"
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      Open PTA Scheduler
                    </Link>
                  }
                />
                <CardContent className="divide-y divide-slate-100 p-0">
                  {studentPta.length === 0 ? (
                    <p className="p-6 text-center text-xs text-slate-500">
                      No PTA appointments requested for {student.fullName}.
                    </p>
                  ) : (
                    studentPta.map((p) => (
                      <div key={p.id} className="px-5 py-3.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{p.agenda}</span>
                          <Badge tone={p.status === 'approved' ? 'emerald' : 'amber'}>
                            {p.status}
                          </Badge>
                        </div>
                        <p className="mt-1 text-slate-500">
                          Slot: {formatDateTime(p.rescheduledSlot ?? p.requestedSlot)}
                        </p>
                        {p.meetingNotes ? (
                          <p className="mt-1 rounded-lg bg-slate-50 p-2 text-slate-700">
                            Notes: {p.meetingNotes}
                          </p>
                        ) : null}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
