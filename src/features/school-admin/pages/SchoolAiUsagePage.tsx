import { useState } from 'react';
import { Coins, MessagesSquare, Users } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { MostAskedTopics, TopicTags } from '@/shared/components/AiUsageParts';
import { AllowanceMeter, RangePicker, RankedBars, UsageTrendChart } from '@/shared/components/charts/UsageCharts';
import { formatCalendarDate, formatCount } from '@/shared/components/charts/usageFormat';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { AI_USAGE_RANGES } from '@/shared/lib/aiUsageRanges';
import type {
  AiSubjectUsage,
  AiTrendPoint,
  AiUsageRange,
  AiUsageWindow,
  SchoolAiUsageView,
  SchoolUsageClass,
} from '@/shared/types/aiUsage';
import { useSchoolAiUsage, useSchoolClassAiUsage } from '../hooks/useSchoolAiUsage';

/** View only. The yearly limit, the API key and the on/off switch belong to the platform owner. */
export function SchoolAiUsagePage() {
  const [range, setRange] = useState<AiUsageRange>('30d');
  const [openClass, setOpenClass] = useState<SchoolUsageClass | null>(null);
  const usage = useSchoolAiUsage(range);
  const data = usage.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Help Usage"
        subtitle={
          data
            ? `Your school's yearly limit, and how each class uses it. Showing ${formatCalendarDate(data.window.from)} to ${formatCalendarDate(data.window.to)}.`
            : "Your school's yearly limit, and how each class uses it."
        }
        actions={<RangePicker value={range} options={AI_USAGE_RANGES} onChange={setRange} />}
      />
      {usage.error ? <AlertBanner variant="error" message={getSafeErrorMessage(usage.error)} /> : null}
      {data ? (
        <>
          <AllowanceCard data={data} />

          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Questions asked"
              value={formatCount(data.totals.questions)}
              subtext="In this period"
              icon={<MessagesSquare className="h-4 w-4" />}
            />
            <StatCard
              label="Credits used"
              value={formatCount(data.totals.credits)}
              subtext={
                data.totals.unassignedCredits > 0
                  ? `${formatCount(data.totals.unassignedCredits)} from uploads not tied to a class`
                  : 'In this period'
              }
              icon={<Coins className="h-4 w-4" />}
            />
            <StatCard
              label="Students who asked"
              value={formatCount(data.totals.askingStudents)}
              subtext="In this period"
              icon={<Users className="h-4 w-4" />}
            />
          </div>

          <ClassesCard classes={data.classes} onOpen={setOpenClass} />

          <Card>
            <TrendSection trend={data.trend} window={data.window} />
          </Card>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title="Questions by subject" />
              <CardContent>
                <SubjectBars subjects={data.subjects} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader title="Most asked topics" description="Across all classes." />
              <CardContent>
                <MostAskedTopics topics={data.topics} showSubject />
              </CardContent>
            </Card>
          </div>
        </>
      ) : usage.isLoading ? (
        <SkeletonBlock className="h-96" />
      ) : null}

      <Modal
        open={openClass !== null}
        onOpenChange={(open) => !open && setOpenClass(null)}
        title={openClass ? `AI use in ${openClass.className}` : 'AI use'}
        maxWidth="max-w-3xl"
      >
        {openClass ? <ClassDetails classId={openClass.classId} range={range} /> : null}
      </Modal>
    </div>
  );
}

function AllowanceCard({ data }: { data: SchoolAiUsageView }) {
  const { plan, forecast } = data;
  if (!plan) {
    return (
      <AlertBanner
        variant="info"
        title="No AI plan yet"
        message="AI help starts once your platform provider sets a yearly plan for this school."
      />
    );
  }
  const usedUp = plan.creditsRemaining <= 0;
  const status =
    plan.status === 'suspended'
      ? { label: 'Suspended', tone: 'rose' as const }
      : plan.expired
        ? { label: 'Contract ended', tone: 'rose' as const }
        : usedUp
          ? { label: 'Limit reached', tone: 'rose' as const }
          : { label: 'Active', tone: 'emerald' as const };
  return (
    <Card>
      <CardHeader
        title="Yearly limit for the whole school"
        description={`Contract ${formatCalendarDate(plan.contractStart)} to ${formatCalendarDate(plan.contractEnd)}`}
        action={<Badge tone={status.tone}>{status.label}</Badge>}
      />
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <span className="text-slate-700">
            <strong className="text-2xl font-semibold text-slate-900">{formatCount(plan.creditsUsed)}</strong> of{' '}
            {formatCount(plan.creditAllowance)} credits used ({plan.percentUsed}%)
          </span>
          <span className="text-slate-600">{formatCount(plan.creditsRemaining)} left</span>
        </div>
        <AllowanceMeter percentUsed={plan.percentUsed} label="Yearly limit used" />
        {usedUp ? (
          <AlertBanner
            variant="error"
            message="The yearly limit is used up, so AI help has stopped. Contact your platform provider to add credits or renew."
          />
        ) : forecast?.runsOutOn ? (
          <AlertBanner
            variant="warning"
            message={`At the recent pace the limit runs out on ${formatCalendarDate(forecast.runsOutOn)}, before the contract ends.`}
          />
        ) : forecast ? (
          <p className="text-xs text-slate-600">
            About {formatCount(Math.ceil(forecast.averagePerDay))} credits a day recently. At this pace the limit lasts
            until the contract ends.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

function ClassesCard({
  classes,
  onOpen,
}: {
  classes: SchoolUsageClass[];
  onOpen: (row: SchoolUsageClass) => void;
}) {
  const rows = [...classes].sort((a, b) => b.credits - a.credits || a.className.localeCompare(b.className));
  return (
    <Card>
      <CardHeader title="Classes" description="Highest use first. Choose a class to see its charts. The part of the yearly limit is always counted from the contract start." />
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">No classes yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-hairline text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Class</th>
                  <th className="px-3 py-3 text-right font-medium">Questions</th>
                  <th className="px-3 py-3 text-right font-medium">Students asking</th>
                  <th className="px-3 py-3 text-right font-medium">Credits</th>
                  <th className="px-3 py-3 font-medium">Part of yearly limit</th>
                  <th className="px-5 py-3 font-medium">Most asked topics</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.classId}>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpen(row)}
                        className="cursor-pointer font-medium text-brand-700 hover:underline"
                      >
                        {row.className}
                      </button>
                      {row.aiEnabled ? null : (
                        <Badge tone="rose" className="ml-2">
                          Paused
                        </Badge>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">{formatCount(row.questions)}</td>
                    <td className="px-3 py-3 text-right">{formatCount(row.askingStudents)}</td>
                    <td className="px-3 py-3 text-right">{formatCount(row.credits)}</td>
                    <td className="px-3 py-3">
                      {row.allowancePercent === null ? (
                        '—'
                      ) : (
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 w-24 rounded-r bg-brand-50" aria-hidden>
                            <div
                              className="h-full rounded-r bg-brand-600"
                              style={{ width: `${Math.min(100, row.allowancePercent)}%` }}
                            />
                          </div>
                          <span className="text-slate-700">{row.allowancePercent}%</span>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <TopicTags topics={row.topTopics} />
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

function ClassDetails({ classId, range }: { classId: string; range: AiUsageRange }) {
  const usage = useSchoolClassAiUsage(classId, range);
  const data = usage.data;
  if (usage.error) return <AlertBanner variant="error" message={getSafeErrorMessage(usage.error)} />;
  if (!data) return <SkeletonBlock className="h-80" />;
  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-700">
        {formatCount(data.totals.questions)} questions from {formatCount(data.totals.askingStudents)} of{' '}
        {formatCount(data.totals.students)} students, using {formatCount(data.totals.credits)} credits.{' '}
        {formatCalendarDate(data.window.from)} to {formatCalendarDate(data.window.to)}.
      </p>
      <div className="rounded-xl border border-hairline">
        <TrendSection trend={data.trend} window={data.window} />
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <section>
          <h3 className="mb-3 text-sm font-semibold text-slate-900">Questions by subject</h3>
          <SubjectBars subjects={data.subjects} />
        </section>
        <section>
          <h3 className="mb-3 text-sm font-semibold text-slate-900">Most asked topics</h3>
          <MostAskedTopics topics={data.topics} showSubject />
        </section>
      </div>
    </div>
  );
}

const TREND_METRICS = { questions: 'Questions', credits: 'Credits' } as const;
type TrendMetric = keyof typeof TREND_METRICS;

function TrendSection({ trend, window }: { trend: AiTrendPoint[]; window: AiUsageWindow }) {
  const [metric, setMetric] = useState<TrendMetric>('questions');
  return (
    <>
      <CardHeader
        title="Use over time"
        description={window.bucket === 'month' ? 'Total for each month' : 'Total for each day'}
        action={
          <SelectInput
            aria-label="Show"
            value={metric}
            onChange={(event) => setMetric(event.target.value as TrendMetric)}
          >
            {Object.entries(TREND_METRICS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </SelectInput>
        }
      />
      <CardContent>
        <UsageTrendChart points={trend} metric={metric} label={TREND_METRICS[metric]} format={formatCount} />
      </CardContent>
    </>
  );
}

function SubjectBars({ subjects }: { subjects: AiSubjectUsage[] }) {
  return (
    <RankedBars
      items={subjects.map((subject) => ({
        key: subject.subjectId,
        label: subject.subjectName,
        value: subject.questions,
        hint: `${formatCount(subject.credits)} credits`,
      }))}
      format={formatCount}
      emptyText="No questions in this period."
    />
  );
}
