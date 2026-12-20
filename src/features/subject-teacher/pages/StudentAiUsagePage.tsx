import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { homeworkService } from '@/features/homework/homeworkService';
import { MostAskedTopics } from '@/shared/components/AiUsageParts';
import { RangePicker, UsageTrendChart } from '@/shared/components/charts/UsageCharts';
import { formatCalendarDate, formatCount } from '@/shared/components/charts/usageFormat';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { Avatar, Chip, DataTable, EmptyLine, Meter, NameCell, Note, Panel, Row, Split } from '@/shared/components/ui/Kit';
import { AI_USAGE_RANGES } from '@/shared/lib/aiUsageRanges';
import { classLabel, plural } from '@/shared/lib/labels';
import type { AiUsageRange, TeacherStudentUsage } from '@/shared/types/aiUsage';
import { useStudentAiUsage, useSubjectAiUsage } from '../hooks/useStudentAiUsage';

const LAST_ASKED = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function StudentAiUsagePage() {
  const targets = useQuery({ queryKey: ['teacher', 'homework', 'targets'], queryFn: () => homeworkService.listTargets() });
  // Opened from a class, the page starts on that class and subject.
  const [searchParams] = useSearchParams();
  const [chosen, setChosen] = useState(`${searchParams.get('classId') ?? ''}/${searchParams.get('subjectId') ?? ''}`);
  const [range, setRange] = useState<AiUsageRange>('30d');
  const [pickedId, setPickedId] = useState<string | null>(null);

  const list = targets.data ?? [];
  // One class at a time, so students of different classes are never mixed in one list.
  const target = list.find((t) => `${t.classId}/${t.subjectId}` === chosen) ?? list[0];
  const usage = useSubjectAiUsage(target?.subjectId ?? '', range, target?.classId ?? '');
  const data = usage.data;
  const error = targets.error ?? usage.error;
  const rows = [...(data?.students ?? [])].sort((a, b) => b.questions - a.questions || a.fullName.localeCompare(b.fullName));
  const most = Math.max(1, rows[0]?.questions ?? 1);
  const picked = rows.find((s) => s.studentId === pickedId) ?? rows[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Student AI usage"
        actions={
          list.length > 0 ? (
            <>
              <div className="w-44">
                <SelectInput
                  aria-label="Class and subject"
                  className="h-11"
                  value={target ? `${target.classId}/${target.subjectId}` : ''}
                  onChange={(e) => {
                    setChosen(e.target.value);
                    setPickedId(null);
                  }}
                >
                  {list.map((t) => (
                    <option key={`${t.classId}/${t.subjectId}`} value={`${t.classId}/${t.subjectId}`}>
                      {classLabel(t)} {t.subjectName}
                    </option>
                  ))}
                </SelectInput>
              </div>
              <RangePicker value={range} options={AI_USAGE_RANGES} onChange={setRange} />
            </>
          ) : undefined
        }
      />
      {error ? <AlertBanner variant="error" message={getSafeErrorMessage(error)} /> : null}
      {targets.isSuccess && list.length === 0 ? <Note>The school has not given you a class and subject yet.</Note> : null}
      {targets.isLoading || usage.isLoading ? <SkeletonBlock className="h-96" /> : null}

      {data && target ? (
        <Split className="lg:grid-cols-[minmax(0,1.7fr)_minmax(310px,1fr)]">
          <div className="min-w-0 space-y-6">
            <Panel
              flush
              title={`${plural(data.totals.questions, 'question')} from ${formatCount(data.totals.askingStudents)} of ${plural(data.totals.students, 'student')}`}
              sub={`${formatCalendarDate(data.window.from)} to ${formatCalendarDate(data.window.to)}. Only the class teacher can switch AI help on or off.`}
            >
              {rows.length === 0 ? (
                <EmptyLine>This class has no students yet.</EmptyLine>
              ) : (
                <DataTable
                  columns={[
                    { label: 'Student', width: 34 },
                    { label: 'Questions', width: 28 },
                    { label: 'Last asked', width: 22 },
                    { label: 'AI help', width: 16, align: 'right' },
                  ]}
                >
                  {rows.map((s) => (
                    <Row key={s.studentId} selected={s.studentId === picked?.studentId}>
                      <NameCell
                        name={s.fullName}
                        detail={s.rollNumber ? `Roll ${s.rollNumber}` : undefined}
                        selected={s.studentId === picked?.studentId}
                        onSelect={() => {
                          setPickedId(s.studentId);
                          document.getElementById('asker')?.scrollIntoView({ block: 'nearest' });
                        }}
                      />
                      <td>
                        <div className="flex items-center gap-3">
                          <span className="w-8 text-right">{formatCount(s.questions)}</span>
                          <Meter className="h-2" percent={(s.questions / most) * 100} label={plural(s.questions, 'question')} />
                        </div>
                      </td>
                      <td className="whitespace-nowrap">{s.lastAskedAt ? LAST_ASKED.format(new Date(s.lastAskedAt)) : 'Never'}</td>
                      <td className="text-right">
                        <HelpChip student={s} />
                      </td>
                    </Row>
                  ))}
                </DataTable>
              )}
            </Panel>
            <Panel title={data.window.bucket === 'month' ? 'Questions each month' : 'Questions each day'}>
              <UsageTrendChart points={data.trend} metric="questions" label="Questions" format={formatCount} emptyText="No questions in this period." />
            </Panel>
          </div>
          <div className="min-w-0 space-y-6">
            <Panel title="Asked about most" sub="Good to go over again in class.">
              <MostAskedTopics topics={data.topics} />
            </Panel>
            {picked ? <StudentTopics key={`${picked.studentId}-${range}`} student={picked} subjectId={target.subjectId} range={range} /> : null}
          </div>
        </Split>
      ) : null}
    </div>
  );
}

function HelpChip({ student }: { student: TeacherStudentUsage }) {
  if (!student.classAiEnabled) return <Chip tone="amber">Class paused</Chip>;
  return student.studentAiEnabled ? <Chip tone="blue">On</Chip> : <Chip>Off</Chip>;
}

function StudentTopics({ student, subjectId, range }: { student: TeacherStudentUsage; subjectId: string; range: AiUsageRange }) {
  const usage = useStudentAiUsage(subjectId, student.studentId, range);
  return (
    <Panel id="asker">
      <div className="flex items-center gap-3">
        <Avatar name={student.fullName} className="size-12" />
        <div>
          <h2 className="text-lg font-semibold">{student.fullName}</h2>
          <p className="text-slate-600">{plural(student.questions, 'question')}</p>
        </div>
      </div>
      {usage.error ? <AlertBanner variant="error" message={getSafeErrorMessage(usage.error)} /> : null}
      {usage.isLoading ? <SkeletonBlock className="h-40" /> : null}
      {usage.data ? (
        <>
          <MostAskedTopics topics={usage.data.topics} showStudents={false} />
          {usage.data.questions > 0 ? (
            <UsageTrendChart points={usage.data.trend} metric="questions" label="Questions" format={formatCount} emptyText="No questions in this period." />
          ) : null}
        </>
      ) : null}
    </Panel>
  );
}
