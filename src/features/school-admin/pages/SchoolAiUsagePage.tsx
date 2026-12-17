import { useState, type ReactNode } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import type { AiPlanView, SchoolUsageClass } from '@/shared/types/aiUsage';
import { useSchoolAiUsage, useSetClassAi } from '../hooks/useSchoolAiUsage';

type Notice = { tone: 'success' | 'error'; text: string } | null;

const counts = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

function formatDate(value: string): string {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function SchoolAiUsagePage() {
  const usage = useSchoolAiUsage();
  const setClassAi = useSetClassAi();
  const [notice, setNotice] = useState<Notice>(null);

  function toggle(row: SchoolUsageClass) {
    const enable = !row.aiEnabled;
    setClassAi.mutate(
      { classId: row.classId, enabled: enable },
      {
        onSuccess: () =>
          setNotice({
            tone: 'success',
            text: enable
              ? `AI help is on for ${row.className}.`
              : `AI help is paused for ${row.className}. Students in this class will see a message when they ask.`,
          }),
        onError: (error) => setNotice({ tone: 'error', text: getSafeErrorMessage(error) }),
      },
    );
  }

  const data = usage.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI help usage"
        subtitle="See how much AI help each class uses, and pause it for a whole class when needed."
      />

      {notice ? <AlertBanner variant={notice.tone === 'error' ? 'error' : 'success'} message={notice.text} /> : null}
      {usage.error ? <AlertBanner variant="error" message={getSafeErrorMessage(usage.error)} /> : null}

      {!data ? (
        <SkeletonBlock className="h-80" />
      ) : (
        <>
          <PlanCard plan={data.plan} />

          <div className="grid gap-4 md:grid-cols-3">
            <StatCard
              label="Questions asked"
              value={counts.format(data.totals.questions)}
              subtext={`Since ${formatDate(data.since)}`}
              tone="teal"
            />
            <StatCard
              label="Credits used"
              value={counts.format(data.totals.credits)}
              subtext="Counts against the yearly allowance"
              tone="indigo"
            />
            <StatCard
              label="Students who asked"
              value={counts.format(data.totals.askingStudents)}
              subtext="Across all classes"
              tone="emerald"
            />
          </div>

          <Card>
            <CardHeader
              title="Classes"
              description="Turn AI help off for a whole class. Students in a paused class see a message instead of an answer."
            />
            <CardContent>
              {data.classes.length === 0 ? (
                <p className="text-sm text-slate-500">No classes yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-slate-500">
                        <th className="py-2 font-medium">Class</th>
                        <th className="py-2 font-medium">AI help</th>
                        <th className="py-2 font-medium">Questions</th>
                        <th className="py-2 font-medium">Students asking</th>
                        <th className="py-2 font-medium">Credits</th>
                        <th className="py-2 font-medium">Most asked topics</th>
                        <th className="py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {data.classes.map((row) => (
                        <tr key={row.classId} className="border-t border-slate-100 align-top">
                          <td className="py-3 font-medium text-slate-900">{row.className}</td>
                          <td className="py-3">
                            <Badge tone={row.aiEnabled ? 'emerald' : 'rose'}>{row.aiEnabled ? 'On' : 'Paused'}</Badge>
                          </td>
                          <td className="py-3">{counts.format(row.questions)}</td>
                          <td className="py-3">{counts.format(row.askingStudents)}</td>
                          <td className="py-3">{counts.format(row.credits)}</td>
                          <td className="py-3">
                            <TopicList topics={row.topTopics} />
                          </td>
                          <td className="py-3 text-right">
                            <Button
                              variant={row.aiEnabled ? 'outline' : 'secondary'}
                              isLoading={setClassAi.isPending && setClassAi.variables?.classId === row.classId}
                              onClick={() => toggle(row)}
                            >
                              {row.aiEnabled ? 'Pause AI' : 'Turn AI on'}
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
    </div>
  );
}

function PlanCard({ plan }: { plan: AiPlanView | null }) {
  if (!plan) {
    return (
      <AlertBanner
        variant="info"
        message="No AI plan is set for this school yet. Contact the platform owner to set one up."
      />
    );
  }
  const label = plan.status === 'suspended' ? 'Suspended' : plan.expired ? 'Contract ended' : 'Active';
  const tone = plan.status === 'suspended' || plan.expired ? 'rose' : 'emerald';
  return (
    <Card>
      <CardHeader
        title="Yearly AI allowance"
        description={`Contract ${formatDate(plan.contractStart)} to ${formatDate(plan.contractEnd)}`}
        action={<Badge tone={tone}>{label}</Badge>}
      />
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-slate-700">
          <span>
            <strong className="text-slate-900">{counts.format(plan.creditsUsed)}</strong> of{' '}
            {counts.format(plan.creditAllowance)} credits used
          </span>
          <span>{counts.format(plan.creditsRemaining)} credits left</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-brand-700" style={{ width: `${Math.min(100, plan.percentUsed)}%` }} />
        </div>
        {plan.creditsRemaining === 0 && plan.status === 'active' ? (
          <AlertBanner variant="error" message="The yearly allowance is used up. AI help is paused until renewal." />
        ) : null}
      </CardContent>
    </Card>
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
