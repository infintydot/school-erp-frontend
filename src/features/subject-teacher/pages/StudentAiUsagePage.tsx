import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MessagesSquare, Users } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { homeworkService } from '@/features/homework/homeworkService';
import { MostAskedTopics, TopicTags } from '@/shared/components/AiUsageParts';
import { RangePicker, UsageTrendChart } from '@/shared/components/charts/UsageCharts';
import { formatCalendarDate, formatCount } from '@/shared/components/charts/usageFormat';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { ToggleSwitch } from '@/shared/components/ui/Primitives';
import { AI_USAGE_RANGES } from '@/shared/lib/aiUsageRanges';
import type { AiUsageRange, TeacherStudentUsage } from '@/shared/types/aiUsage';
import { useSetStudentAi, useStudentAiUsage, useSubjectAiUsage } from '../hooks/useStudentAiUsage';

const LAST_ASKED = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

export function StudentAiUsagePage() {
  const targets = useQuery({
    queryKey: ['teacher', 'homework', 'targets'],
    queryFn: () => homeworkService.listTargets(),
  });
  const subjects = [...new Map((targets.data ?? []).map((target) => [target.subjectId, target.subjectName]))];

  const [chosenSubjectId, setChosenSubjectId] = useState<string | null>(null);
  const [classId, setClassId] = useState('');
  const [range, setRange] = useState<AiUsageRange>('30d');
  const [openStudent, setOpenStudent] = useState<TeacherStudentUsage | null>(null);

  const subjectId = chosenSubjectId ?? subjects[0]?.[0] ?? '';
  const usage = useSubjectAiUsage(subjectId, range, classId || undefined);
  const data = usage.data;
  const error = targets.error ?? usage.error;

  const chooseSubject = (next: string) => {
    setChosenSubjectId(next);
    setClassId('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student AI Usage"
        subtitle="See who asks the AI for help in your subject, and which topics they ask about most."
      />
      {error ? <AlertBanner variant="error" message={getSafeErrorMessage(error)} /> : null}

      {targets.isSuccess && subjects.length === 0 ? (
        <AlertBanner variant="info" message="You are not assigned to any subject yet." />
      ) : null}

      {subjects.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          <div className="w-48">
            <SelectInput aria-label="Subject" value={subjectId} onChange={(event) => chooseSubject(event.target.value)}>
              {subjects.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </SelectInput>
          </div>
          <div className="w-44">
            <SelectInput aria-label="Class" value={classId} onChange={(event) => setClassId(event.target.value)}>
              <option value="">All my classes</option>
              {(data?.classes ?? []).map((cls) => (
                <option key={cls.classId} value={cls.classId}>
                  {cls.className}
                </option>
              ))}
            </SelectInput>
          </div>
          <RangePicker value={range} options={AI_USAGE_RANGES} onChange={setRange} />
        </div>
      ) : null}

      {data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard
              label={`Questions in ${data.subjectName}`}
              value={formatCount(data.totals.questions)}
              subtext={`${formatCalendarDate(data.window.from)} to ${formatCalendarDate(data.window.to)}`}
              icon={<MessagesSquare className="h-4 w-4" />}
            />
            <StatCard
              label="Students who asked"
              value={`${formatCount(data.totals.askingStudents)} of ${formatCount(data.totals.students)}`}
              subtext="In this period"
              icon={<Users className="h-4 w-4" />}
            />
          </div>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Most asked topics" description="Good topics to go over again in class." />
              <CardContent>
                <MostAskedTopics topics={data.topics} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader
                title="Questions over time"
                description={data.window.bucket === 'month' ? 'Total for each month' : 'Total for each day'}
              />
              <CardContent>
                <UsageTrendChart
                  points={data.trend}
                  metric="questions"
                  label="Questions"
                  format={formatCount}
                  emptyText="No questions in this period."
                />
              </CardContent>
            </Card>
          </div>

          <StudentsCard
            subjectId={subjectId}
            subjectName={data.subjectName}
            students={data.students}
            onOpen={setOpenStudent}
          />
        </>
      ) : targets.isLoading || usage.isLoading ? (
        <SkeletonBlock className="h-96" />
      ) : null}

      <Modal
        open={openStudent !== null}
        onOpenChange={(open) => !open && setOpenStudent(null)}
        title={openStudent ? openStudent.fullName : 'Student'}
        description={openStudent && data ? `${openStudent.className}, ${data.subjectName}` : undefined}
        maxWidth="max-w-2xl"
      >
        {openStudent ? <StudentDetails subjectId={subjectId} studentId={openStudent.studentId} range={range} /> : null}
      </Modal>
    </div>
  );
}

function StudentsCard({
  subjectId,
  subjectName,
  students,
  onOpen,
}: {
  subjectId: string;
  subjectName: string;
  students: TeacherStudentUsage[];
  onOpen: (student: TeacherStudentUsage) => void;
}) {
  const { toast } = useToast();
  const setStudentAi = useSetStudentAi(subjectId);
  const rows = [...students].sort((a, b) => b.questions - a.questions || a.fullName.localeCompare(b.fullName));

  const change = async (student: TeacherStudentUsage, enabled: boolean) => {
    try {
      await setStudentAi.mutateAsync({ studentId: student.studentId, enabled });
      toast({
        title: `AI help is ${enabled ? 'on' : 'off'} for ${student.fullName} in ${subjectName}`,
        variant: 'success',
      });
    } catch (error) {
      toast({ title: 'The switch was not changed', description: getSafeErrorMessage(error), variant: 'error' });
    }
  };

  return (
    <Card>
      <CardHeader
        title="Students"
        description={`Most questions first. Choose a student to see their topics. The switch turns AI help off for that student in ${subjectName} only.`}
      />
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">No active students in your classes for this subject.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-hairline text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-3 py-3 font-medium">Class</th>
                  <th className="px-3 py-3 text-right font-medium">Questions</th>
                  <th className="px-3 py-3 font-medium">Last asked</th>
                  <th className="px-3 py-3 font-medium">Most asked topics</th>
                  <th className="px-5 py-3 font-medium">AI help</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((student) => (
                  <tr key={student.studentId}>
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => onOpen(student)}
                        className="cursor-pointer text-left font-medium text-brand-700 hover:underline"
                      >
                        {student.fullName}
                      </button>
                      {student.rollNumber ? <p className="text-xs text-slate-500">Roll {student.rollNumber}</p> : null}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">{student.className}</td>
                    <td className="px-3 py-3 text-right">{formatCount(student.questions)}</td>
                    <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                      {student.lastAskedAt ? LAST_ASKED.format(new Date(student.lastAskedAt)) : '—'}
                    </td>
                    <td className="px-3 py-3">
                      <TopicTags topics={student.topTopics} />
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <ToggleSwitch
                          checked={student.studentAiEnabled}
                          disabled={setStudentAi.isPending}
                          ariaLabel={`AI help in ${subjectName} for ${student.fullName}`}
                          onCheckedChange={(enabled) => void change(student, enabled)}
                        />
                        {student.classAiEnabled ? null : <Badge tone="amber">Class paused</Badge>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StudentDetails({
  subjectId,
  studentId,
  range,
}: {
  subjectId: string;
  studentId: string;
  range: AiUsageRange;
}) {
  const usage = useStudentAiUsage(subjectId, studentId, range);
  const data = usage.data;
  if (usage.error) return <AlertBanner variant="error" message={getSafeErrorMessage(usage.error)} />;
  if (!data) return <SkeletonBlock className="h-72" />;
  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-700">
        {formatCount(data.questions)} {data.questions === 1 ? 'question' : 'questions'},{' '}
        {formatCalendarDate(data.window.from)} to {formatCalendarDate(data.window.to)}.
      </p>
      <section>
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Most asked topics</h3>
        <MostAskedTopics topics={data.topics} showStudents={false} />
      </section>
      <section>
        <h3 className="mb-3 text-sm font-semibold text-slate-900">Questions over time</h3>
        <UsageTrendChart
          points={data.trend}
          metric="questions"
          label="Questions"
          format={formatCount}
          emptyText="No questions in this period."
        />
      </section>
    </div>
  );
}
