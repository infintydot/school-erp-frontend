import { useMemo, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { homeworkService } from '@/features/homework/homeworkService';
import { useSetStudentAi, useSubjectAiUsage } from '../hooks/useStudentAiUsage';

type Notice = { tone: 'success' | 'error'; text: string } | null;

const counts = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const selectClass = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900';

function formatWhen(value: string | null): string {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function StudentAiUsagePage() {
  const targets = useQuery({
    queryKey: ['teacher', 'homework', 'targets'],
    queryFn: () => homeworkService.listTargets(),
  });

  const subjects = useMemo(() => {
    const seen = new Map<string, string>();
    for (const t of targets.data ?? []) seen.set(t.subjectId, t.subjectName);
    return [...seen.entries()].map(([id, name]) => ({ id, name }));
  }, [targets.data]);

  const [chosenSubjectId, setChosenSubjectId] = useState<string | null>(null);
  const subjectId = chosenSubjectId ?? subjects[0]?.id ?? null;

  const usage = useSubjectAiUsage(subjectId);
  const setStudentAi = useSetStudentAi(subjectId);
  const [notice, setNotice] = useState<Notice>(null);

  function toggle(studentId: string, name: string, enable: boolean) {
    setStudentAi.mutate(
      { studentId, enabled: enable },
      {
        onSuccess: () =>
          setNotice({
            tone: 'success',
            text: enable ? `AI help is on for ${name} in this subject.` : `AI help is paused for ${name} in this subject.`,
          }),
        onError: (error) => setNotice({ tone: 'error', text: getSafeErrorMessage(error) }),
      },
    );
  }

  const data = usage.data;
  const totalQuestions = data ? data.students.reduce((sum, s) => sum + s.questions, 0) : 0;
  const askingStudents = data ? data.students.filter((s) => s.questions > 0).length : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student AI usage"
        subtitle="See which students ask the most doubts in your subject, and which topics they ask about. You can pause AI help for a student in this subject only."
      />

      {notice ? <AlertBanner variant={notice.tone === 'error' ? 'error' : 'success'} message={notice.text} /> : null}
      {usage.error ? <AlertBanner variant="error" message={getSafeErrorMessage(usage.error)} /> : null}

      {targets.isLoading ? (
        <SkeletonBlock className="h-80" />
      ) : subjects.length === 0 ? (
        <AlertBanner variant="info" message="You are not assigned to any subject yet." />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              Subject
              <select
                className={selectClass}
                value={subjectId ?? ''}
                onChange={(e) => setChosenSubjectId(e.target.value)}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {!data ? (
            <SkeletonBlock className="h-80" />
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <StatCard label="Questions in this subject" value={counts.format(totalQuestions)} tone="teal" />
                <StatCard label="Students who asked" value={counts.format(askingStudents)} tone="emerald" />
              </div>

              <Card>
                <CardHeader
                  title={`${data.subjectName} students`}
                  description="Sorted by name. Topics show the chapters each student asks about most."
                />
                <CardContent>
                  {data.students.length === 0 ? (
                    <p className="text-sm text-slate-500">No active students in your classes for this subject.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-xs text-slate-500">
                            <th className="py-2 font-medium">Student</th>
                            <th className="py-2 font-medium">Class</th>
                            <th className="py-2 font-medium">Questions</th>
                            <th className="py-2 font-medium">Last asked</th>
                            <th className="py-2 font-medium">Most asked topics</th>
                            <th className="py-2 font-medium">AI for this student</th>
                            <th className="py-2" />
                          </tr>
                        </thead>
                        <tbody>
                          {data.students.map((student) => (
                            <tr key={student.studentId} className="border-t border-slate-100 align-top">
                              <td className="py-3">
                                <div className="font-medium text-slate-900">{student.fullName}</div>
                                {student.rollNumber ? (
                                  <div className="text-xs text-slate-500">Roll {student.rollNumber}</div>
                                ) : null}
                              </td>
                              <td className="py-3">{student.className}</td>
                              <td className="py-3">{counts.format(student.questions)}</td>
                              <td className="py-3 text-slate-600">{formatWhen(student.lastAskedAt)}</td>
                              <td className="py-3">
                                <TopicList topics={student.topTopics} />
                              </td>
                              <td className="py-3">
                                <div className="flex flex-wrap gap-1">
                                  <Badge tone={student.studentAiEnabled ? 'emerald' : 'rose'}>
                                    {student.studentAiEnabled ? 'On' : 'Paused'}
                                  </Badge>
                                  {!student.classAiEnabled ? <Badge tone="amber">Class paused</Badge> : null}
                                </div>
                              </td>
                              <td className="py-3 text-right">
                                <Button
                                  variant={student.studentAiEnabled ? 'outline' : 'secondary'}
                                  isLoading={setStudentAi.isPending && setStudentAi.variables?.studentId === student.studentId}
                                  onClick={() => toggle(student.studentId, student.fullName, !student.studentAiEnabled)}
                                >
                                  {student.studentAiEnabled ? 'Pause AI' : 'Turn AI on'}
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}

function TopicList({ topics }: { topics: string[] }): ReactNode {
  if (topics.length === 0) return <span className="text-slate-400">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {topics.map((topic) => (
        <span key={topic} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
          {topic}
        </span>
      ))}
    </div>
  );
}
