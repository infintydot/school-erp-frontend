import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { MostAskedTopics } from '@/shared/components/AiUsageParts';
import { RangePicker, RankedBars, UsageTrendChart } from '@/shared/components/charts/UsageCharts';
import { formatCalendarDate, formatCount } from '@/shared/components/charts/usageFormat';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Chip, DataTable, EmptyLine, Figure, ListFoot, Meter, NameCell, Note, Panel, Row, Split } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { AI_USAGE_RANGES } from '@/shared/lib/aiUsageRanges';
import { plural } from '@/shared/lib/labels';
import type { AiSubjectUsage, AiTrendPoint, AiUsageRange, AiUsageWindow, SchoolAiUsageView, SchoolUsageClass } from '@/shared/types/aiUsage';
import { useSchoolAiUsage, useSchoolClassAiUsage, useSetClassAi, useSetClassLimit, useSetDailyLimit } from '../hooks/useSchoolAiUsage';

const FIRST = 8;
/** An average question with its answer. Only used to show credits in words people know. */
const CREDITS_PER_QUESTION = 10;

function aboutQuestions(credits: number): string {
  return `about ${plural(Math.floor(credits / CREDITS_PER_QUESTION), 'question')}`;
}

/** Usage, and the AI switch and credit limit of each class. The yearly limit, the API key and the school's own switch belong to the platform owner. */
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
              <DailyLimit limit={data.dailyQuestionLimit} />
              <Panel title="Questions by subject">
                <SubjectBars subjects={data.subjects} />
              </Panel>
              <Panel title="Asked about most">
                <MostAskedTopics topics={data.topics} showSubject />
              </Panel>
            </div>
          </Split>
          <Classes classes={data.classes} schoolCredits={data.plan?.creditAllowance ?? null} onOpen={setOpenClass} />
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
    <Panel title={plan.packageName ? `Your AI package: ${plan.packageName}` : 'Yearly limit for the whole school'} action={<Chip tone={stopped ? 'alert' : 'blue'}>{stopped ?? 'Active'}</Chip>}>
      <Figure value={`${plan.percentUsed}% used`}>
        {formatCount(plan.creditsUsed)} of {formatCount(plan.creditAllowance)} credits, {formatCalendarDate(plan.contractStart)} to {formatCalendarDate(plan.contractEnd)}
      </Figure>
      <p className="text-slate-600">
        The whole school can ask {aboutQuestions(plan.creditAllowance)} a year. One question uses about {CREDITS_PER_QUESTION} credits.
      </p>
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

function DailyLimit({ limit }: { limit: number }) {
  const [editing, setEditing] = useState(false);
  return (
    <Panel
      title="Daily limit for each student"
      action={
        <Button variant="outline" aria-label="Change the daily limit" onClick={() => setEditing(true)}>
          Change
        </Button>
      }
    >
      <Figure value={formatCount(limit)}>{limit === 1 ? 'question' : 'questions'} a day, over all subjects</Figure>
      <Modal
        open={editing}
        onOpenChange={setEditing}
        title="Daily limit for each student"
        description="Counts all subjects together and starts again at midnight. It is the same for every class."
      >
        <DailyLimitForm limit={limit} onDone={() => setEditing(false)} />
      </Modal>
    </Panel>
  );
}

function DailyLimitForm({ limit, onDone }: { limit: number; onDone: () => void }) {
  const { toast } = useToast();
  const setDailyLimit = useSetDailyLimit();
  const [value, setValue] = useState(String(limit));
  const [error, setError] = useState<string | undefined>();

  const save = async () => {
    const questions = Number(value);
    if (!Number.isInteger(questions) || questions < 1 || questions > 200) {
      setError('Enter a whole number from 1 to 200.');
      return;
    }
    try {
      await setDailyLimit.mutateAsync(questions);
      toast({ title: `Each student can ask ${plural(questions, 'question')} a day`, variant: 'success' });
      onDone();
    } catch (cause) {
      setError(getSafeErrorMessage(cause));
    }
  };

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <FieldWrapper label="Questions a day" htmlFor="daily-question-limit" required error={error} hint="5 to 10 is enough for most students.">
        <Input
          id="daily-question-limit"
          type="number"
          min={1}
          max={200}
          step={1}
          className="h-11"
          hasError={Boolean(error)}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError(undefined);
          }}
        />
      </FieldWrapper>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" isLoading={setDailyLimit.isPending}>
          Save limit
        </Button>
      </div>
    </form>
  );
}

function Classes({
  classes,
  schoolCredits,
  onOpen,
}: {
  classes: SchoolUsageClass[];
  schoolCredits: number | null;
  onOpen: (row: SchoolUsageClass) => void;
}) {
  const { toast } = useToast();
  const setClassAi = useSetClassAi();
  const [showAll, setShowAll] = useState(false);
  const [turningOff, setTurningOff] = useState<SchoolUsageClass | null>(null);
  const [limiting, setLimiting] = useState<SchoolUsageClass | null>(null);
  const save = async (row: SchoolUsageClass, enabled: boolean) => {
    try {
      await setClassAi.mutateAsync({ classId: row.classId, enabled });
      toast({ title: `AI help is ${enabled ? 'on' : 'off'} for ${row.className}`, variant: 'success' });
    } catch (error) {
      toast({ title: `Could not change ${row.className}`, description: getSafeErrorMessage(error), variant: 'error' });
    }
    setTurningOff(null);
  };
  const rows = [...classes].sort((a, b) => b.credits - a.credits || a.className.localeCompare(b.className));
  const shown = showAll ? rows : rows.slice(0, FIRST);
  const setAside = classes.reduce((sum, row) => sum + (row.creditLimit ?? 0), 0);
  return (
    <Panel flush title="Classes" sub="Select a class to see its charts. The share of the yearly limit counts from the start of the contract.">
      {schoolCredits !== null && setAside > 0 ? (
        <div className="px-5 pb-4 sm:px-6">
          <Note tone={setAside > schoolCredits ? 'amber' : 'blue'}>
            <strong className="font-semibold">
              Class limits add up to {formatCount(setAside)} of {formatCount(schoolCredits)} credits.
            </strong>{' '}
            {setAside > schoolCredits
              ? 'That is more than the school has, so some classes may be stopped before they reach their limit.'
              : `${formatCount(schoolCredits - setAside)} are not given to a class.`}
          </Note>
        </div>
      ) : null}
      {rows.length === 0 ? (
        <EmptyLine>No classes yet.</EmptyLine>
      ) : (
        <>
          <DataTable
            min={940}
            columns={[
              { label: 'Class', width: 10 },
              { label: 'Students who asked', width: 11, align: 'right' },
              { label: 'Questions', width: 9, align: 'right' },
              { label: 'Credits', width: 8, align: 'right' },
              { label: 'Share of yearly limit', width: 17 },
              { label: 'Class limit for the year', width: 20 },
              { label: 'Asked about most', width: 16 },
              { label: 'AI help', width: 9 },
            ]}
          >
            {shown.map((row) => (
              <Row key={row.classId}>
                <NameCell
                  name={row.className}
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
                <td>
                  <button
                    type="button"
                    aria-label={`${row.creditLimit === null ? 'Set a' : 'Change the'} credit limit for ${row.className}`}
                    onClick={() => setLimiting(row)}
                    className="min-h-11 cursor-pointer text-left font-semibold text-brand-700 hover:underline"
                  >
                    {row.creditLimit === null ? 'Set a limit' : `${formatCount(row.contractCredits)} of ${formatCount(row.creditLimit)} used`}
                  </button>
                  {row.creditLimit !== null && row.contractCredits >= row.creditLimit ? <Chip tone="alert" className="mb-1.5 block w-fit">Limit reached</Chip> : null}
                </td>
                <td className="text-[13px] text-slate-600">{row.topTopics.join(', ') || '–'}</td>
                <td>
                  <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      className="size-6 accent-brand-700"
                      aria-label={`AI help for ${row.className}`}
                      checked={row.aiEnabled}
                      disabled={setClassAi.isPending}
                      onChange={(event) => (event.target.checked ? void save(row, true) : setTurningOff(row))}
                    />
                    {row.aiEnabled ? 'On' : 'Off'}
                  </label>
                </td>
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
      <Modal
        open={turningOff !== null}
        onOpenChange={(open) => !open && setTurningOff(null)}
        title={`Turn off AI help for ${turningOff?.className ?? 'this class'}?`}
        description="Students in this class cannot ask the AI helper until you turn it on again. Past questions and usage are kept."
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setTurningOff(null)}>
            Cancel
          </Button>
          <Button variant="danger" isLoading={setClassAi.isPending} onClick={() => turningOff && void save(turningOff, false)}>
            Turn off
          </Button>
        </div>
      </Modal>
      <Modal
        open={limiting !== null}
        onOpenChange={(open) => !open && setLimiting(null)}
        title={`Yearly credit limit for ${limiting?.className ?? 'this class'}`}
        description="When the class has used this many credits, its students cannot ask the AI helper until you raise the limit or a new contract year starts."
      >
        {limiting ? <LimitForm row={limiting} schoolCredits={schoolCredits} onDone={() => setLimiting(null)} /> : null}
      </Modal>
    </Panel>
  );
}

function LimitForm({ row, schoolCredits, onDone }: { row: SchoolUsageClass; schoolCredits: number | null; onDone: () => void }) {
  const { toast } = useToast();
  const setLimit = useSetClassLimit();
  const [value, setValue] = useState(row.creditLimit === null ? '' : String(row.creditLimit));
  const [error, setError] = useState<string | undefined>();
  const typed = Number(value);

  const save = async (creditLimit: number | null) => {
    try {
      await setLimit.mutateAsync({ classId: row.classId, creditLimit });
      toast({
        title: creditLimit === null ? `${row.className} has no limit of its own now` : `${row.className} can use ${formatCount(creditLimit)} credits a year`,
        variant: 'success',
      });
      onDone();
    } catch (cause) {
      setError(getSafeErrorMessage(cause));
    }
  };

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const credits = Number(value);
        if (!Number.isInteger(credits) || credits < 1 || credits > 100_000_000) {
          setError('Enter a whole number from 1 to 100,000,000.');
          return;
        }
        void save(credits);
      }}
    >
      <p className="text-sm text-slate-600">
        {row.className} has used {plural(row.contractCredits, 'credit')} this contract year.{' '}
        {schoolCredits === null ? null : `The whole school has ${formatCount(schoolCredits)}, and that total still applies.`}
      </p>
      <FieldWrapper
        label="Credits a year"
        htmlFor="class-credit-limit"
        required
        error={error}
        hint={Number.isInteger(typed) && typed > 0 ? `That is ${aboutQuestions(typed)}.` : undefined}
      >
        <Input
          id="class-credit-limit"
          type="number"
          min={1}
          step={1}
          className="h-11"
          hasError={Boolean(error)}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setError(undefined);
          }}
        />
      </FieldWrapper>
      <div className="flex flex-wrap justify-end gap-2">
        {row.creditLimit === null ? null : (
          <Button type="button" variant="outline" className="mr-auto" disabled={setLimit.isPending} onClick={() => void save(null)}>
            Remove limit
          </Button>
        )}
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" isLoading={setLimit.isPending}>
          Save limit
        </Button>
      </div>
    </form>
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
