import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { MostAskedTopics } from '@/shared/components/AiUsageParts';
import { RangePicker, RankedBars, UsageTrendChart } from '@/shared/components/charts/UsageCharts';
import { formatCalendarDate, formatCount } from '@/shared/components/charts/usageFormat';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { Chip, DataTable, EmptyLine, Figure, ListFoot, Meter, NameCell, Note, Panel, Row, Split } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { AI_USAGE_RANGES } from '@/shared/lib/aiUsageRanges';
import { plural } from '@/shared/lib/labels';
import type { AiSubjectUsage, AiTrendPoint, AiUsageRange, AiUsageWindow, SchoolAiUsageView, SchoolUsageClass } from '@/shared/types/aiUsage';
import { useSchoolAiUsage, useSchoolClassAiUsage } from '../hooks/useSchoolAiUsage';

const FIRST = 8;

/** View only. The yearly limit, the API key and the on/off switch belong to the platform owner. */
export function SchoolAiUsagePage() {
  const [range, setRange] = useState<AiUsageRange>('30d');
  const [openClass, setOpenClass] = useState<SchoolUsageClass | null>(null);
  const usage = useSchoolAiUsage(range);
  const data = usage.data;

  return (
    <div className="space-y-5">
      <PageHeader title="AI help usage" actions={<RangePicker value={range} options={AI_USAGE_RANGES} onChange={setRange} />} />
      {usage.error ? <AlertBanner variant="error" message={getSafeErrorMessage(usage.error)} /> : null}
      {data ? (
        <>
          <Split className="lg:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]">
            <div className="min-w-0 space-y-6">
              <YearlyLimit data={data} />
              <TrendPanel trend={data.trend} window={data.window} />
            </div>
            <div className="min-w-0 space-y-6">
              <Panel title="In this period" sub={`${formatCalendarDate(data.window.from)} to ${formatCalendarDate(data.window.to)}`}>
                <Figure value={formatCount(data.totals.questions)}>
                  questions from {plural(data.totals.askingStudents, 'student')}, using {formatCount(data.totals.credits)} credits
                </Figure>
                {data.totals.unassignedCredits > 0 ? (
                  <p className="text-slate-600">{formatCount(data.totals.unassignedCredits)} credits came from uploads that belong to no class.</p>
                ) : null}
              </Panel>
              <Panel title="Questions by subject">
                <SubjectBars subjects={data.subjects} />
              </Panel>
              <Panel title="Asked about most">
                <MostAskedTopics topics={data.topics} showSubject />
              </Panel>
            </div>
          </Split>
          <Classes classes={data.classes} onOpen={setOpenClass} />
        </>
      ) : usage.isLoading ? (
        <SkeletonBlock className="h-96" />
      ) : null}

      <Modal open={openClass !== null} onOpenChange={(open) => !open && setOpenClass(null)} title={openClass ? `AI help in ${openClass.className}` : 'AI help'} maxWidth="max-w-3xl">
        {openClass ? <ClassDetails classId={openClass.classId} range={range} /> : null}
      </Modal>
    </div>
  );
}

function YearlyLimit({ data }: { data: SchoolAiUsageView }) {
  const { plan, forecast } = data;
  if (!plan) {
    return (
      <Panel title="No AI plan yet">
        <p className="text-slate-600">AI help starts once Schoster sets a yearly plan for this school.</p>
      </Panel>
    );
  }
  const usedUp = plan.creditsRemaining <= 0;
  const stopped = plan.status === 'suspended' ? 'Paused by Schoster' : plan.expired ? 'Contract ended' : usedUp ? 'Limit reached' : null;
  return (
    <Panel title="Yearly limit for the whole school" action={<Chip tone={stopped ? 'alert' : 'blue'}>{stopped ?? 'Active'}</Chip>}>
      <Figure value={`${plan.percentUsed}% used`}>
        {formatCount(plan.creditsUsed)} of {formatCount(plan.creditAllowance)} credits, {formatCalendarDate(plan.contractStart)} to {formatCalendarDate(plan.contractEnd)}
      </Figure>
      <Meter className="h-4" percent={plan.percentUsed} warn={plan.percentUsed >= 90} label={`${plan.percentUsed} percent of the yearly limit used`} />
      {usedUp ? (
        <AlertBanner variant="error" message="The yearly limit is used up, so AI help has stopped. Contact Schoster to add credits or renew." />
      ) : forecast?.runsOutOn ? (
        <Note tone="amber">
          <strong className="font-semibold">At this pace the credits last until {formatCalendarDate(forecast.runsOutOn)}.</strong> That is before the contract ends.
        </Note>
      ) : forecast ? (
        <p className="text-slate-600">
          About {formatCount(Math.ceil(forecast.averagePerDay))} credits a day lately. At this pace they last until the contract ends.
        </p>
      ) : null}
    </Panel>
  );
}

function Classes({ classes, onOpen }: { classes: SchoolUsageClass[]; onOpen: (row: SchoolUsageClass) => void }) {
  const [showAll, setShowAll] = useState(false);
  const rows = [...classes].sort((a, b) => b.credits - a.credits || a.className.localeCompare(b.className));
  const shown = showAll ? rows : rows.slice(0, FIRST);
  return (
    <Panel flush title="Classes" sub="Select a class to see its charts. The share of the yearly limit counts from the start of the contract.">
      {rows.length === 0 ? (
        <EmptyLine>No classes yet.</EmptyLine>
      ) : (
        <>
          <DataTable
            min={720}
            columns={[
              { label: 'Class', width: 16 },
              { label: 'Students who asked', width: 14, align: 'right' },
              { label: 'Questions', width: 12, align: 'right' },
              { label: 'Credits', width: 12, align: 'right' },
              { label: 'Share of yearly limit', width: 22 },
              { label: 'Asked about most', width: 24 },
            ]}
          >
            {shown.map((row) => (
              <Row key={row.classId}>
                <NameCell
                  name={
                    <>
                      {row.className} {row.aiEnabled ? null : <Chip tone="dark" className="ml-1.5">Paused</Chip>}
                    </>
                  }
                  onSelect={() => onOpen(row)}
                />
                <td className="text-right">{formatCount(row.askingStudents)}</td>
                <td className="text-right">{formatCount(row.questions)}</td>
                <td className="text-right">{formatCount(row.credits)}</td>
                <td>
                  {row.allowancePercent === null ? (
                    '–'
                  ) : (
                    <div className="flex items-center gap-3 pl-4">
                      <Meter percent={row.allowancePercent} label={`${row.allowancePercent} percent of the yearly limit`} />
                      <span className="w-12 text-right">{row.allowancePercent}%</span>
                    </div>
                  )}
                </td>
                <td className="text-[13px] text-slate-600">{row.topTopics.join(', ') || '–'}</td>
              </Row>
            ))}
          </DataTable>
          <ListFoot
            action={
              !showAll && rows.length > FIRST ? (
                <Button variant="outline" onClick={() => setShowAll(true)}>
                  Show all classes
                </Button>
              ) : undefined
            }
          >
            {shown.length < rows.length ? `${shown.length} of ${rows.length} classes, highest use first` : plural(rows.length, 'class', 'classes')}
          </ListFoot>
        </>
      )}
    </Panel>
  );
}

function ClassDetails({ classId, range }: { classId: string; range: AiUsageRange }) {
  const usage = useSchoolClassAiUsage(classId, range);
  const data = usage.data;
  if (usage.error) return <AlertBanner variant="error" message={getSafeErrorMessage(usage.error)} />;
  if (!data) return <SkeletonBlock className="h-80" />;
  return (
    <div className="space-y-6 text-sm">
      <p>
        {plural(data.totals.questions, 'question')} from {formatCount(data.totals.askingStudents)} of {plural(data.totals.students, 'student')}, using{' '}
        {formatCount(data.totals.credits)} credits. {formatCalendarDate(data.window.from)} to {formatCalendarDate(data.window.to)}.
      </p>
      <TrendPanel trend={data.trend} window={data.window} />
      <div className="grid gap-6 sm:grid-cols-2">
        <section>
          <h3 className="mb-3 text-base font-semibold">Questions by subject</h3>
          <SubjectBars subjects={data.subjects} />
        </section>
        <section>
          <h3 className="mb-3 text-base font-semibold">Asked about most</h3>
          <MostAskedTopics topics={data.topics} showSubject />
        </section>
      </div>
    </div>
  );
}

const TREND_METRICS = { questions: 'Questions', credits: 'Credits' } as const;
type TrendMetric = keyof typeof TREND_METRICS;

function TrendPanel({ trend, window }: { trend: AiTrendPoint[]; window: AiUsageWindow }) {
  const [metric, setMetric] = useState<TrendMetric>('questions');
  return (
    <Panel
      title={window.bucket === 'month' ? 'Each month' : 'Each day'}
      action={
        <div className="w-32">
          <SelectInput aria-label="Show" value={metric} onChange={(event) => setMetric(event.target.value as TrendMetric)}>
            {Object.entries(TREND_METRICS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </SelectInput>
        </div>
      }
    >
      <UsageTrendChart points={trend} metric={metric} label={TREND_METRICS[metric]} format={formatCount} />
    </Panel>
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
