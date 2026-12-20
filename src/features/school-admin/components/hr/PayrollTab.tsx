import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Modal } from '@/shared/components/ui/Modal';
import { cn } from '@/shared/lib/cn';
import { formatCurrencyMinor } from '@/shared/lib/formatters';
import {
  useDeletePayrollRun,
  useGeneratePayroll,
  useHrLeaves,
  useMarkPayrollPaid,
  usePayrollHistory,
  useSalaryStructures,
  useStaffList,
} from '../../hooks/useSchoolAdmin';
import type { HrLeaveItem, PayrollRecord, StaffMemberItem, StaffSalaryStructureItem } from '../../types/schoolAdminTypes';

/** The server's default. Unpaid days are counted against it. */
const WORKING_DAYS = 26;
const PAGE_SIZE = 8;

type Status = 'none' | 'todo' | 'ready' | 'paid';
const STATUS: Record<Status, { label: string; look: string; order: number }> = {
  todo: { label: 'Not created', look: 'bg-amber-100 text-amber-800', order: 0 },
  none: { label: 'No salary saved', look: 'bg-rose-50 text-rose-600', order: 1 },
  ready: { label: 'Ready to pay', look: 'bg-brand-50 text-brand-700', order: 2 },
  paid: { label: 'Paid', look: 'bg-slate-600 text-white', order: 3 },
};

/** Approved unpaid leave that falls in this month. */
function unpaidDays(leaves: HrLeaveItem[], staffId: string, month: string): number {
  const [year = 0, number = 1] = month.split('-').map(Number);
  const first = Date.UTC(year, number - 1, 1);
  const last = Date.UTC(year, number, 0);
  const day = 86_400_000;
  const total = leaves
    .filter((l) => l.staffId === staffId && l.leaveType === 'lop' && l.status === 'approved')
    .reduce((sum, l) => {
      const from = Math.max(first, Date.parse(`${l.startDate.slice(0, 10)}T00:00:00Z`));
      const to = Math.min(last, Date.parse(`${l.endDate.slice(0, 10)}T00:00:00Z`));
      return sum + Math.max(0, Math.round((to - from) / day) + 1);
    }, 0);
  return Math.min(WORKING_DAYS, total);
}

/** The same sums as calculatePayrollDeductions on the server, shown before the payslip is created. */
function preview(salary: StaffSalaryStructureItem, days: number) {
  const gross = salary.basicMinorUnits + salary.hraMinorUnits + salary.allowancesMinorUnits;
  const leave = Math.round((gross / WORKING_DAYS) * days);
  const pf = Math.round((gross * salary.pfPercentage) / 100);
  const esi = Math.round((gross * salary.esiPercentage) / 100);
  const tax = salary.taxMinorUnits;
  return { gross, leave, pf, esi, tax, net: Math.max(0, gross - leave - pf - esi - tax) };
}

export function PayrollTab({
  month,
  monthLabel,
  confirmingAll,
  onCloseConfirm,
  onAddSalary,
  canDelete,
}: {
  month: string;
  monthLabel: string;
  /** The button for this is in the page header. */
  confirmingAll: boolean;
  onCloseConfirm: () => void;
  onAddSalary: (staffId: string) => void;
  canDelete: boolean;
}) {
  const { toast } = useToast();
  const staff = useStaffList();
  const salaries = useSalaryStructures();
  const history = usePayrollHistory();
  const leaves = useHrLeaves();
  const generate = useGeneratePayroll();
  const markPaid = useMarkPayrollPaid();
  const remove = useDeletePayrollRun();

  const [pickedId, setPickedId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [daysEdits, setDaysEdits] = useState<Record<string, number>>({});
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<PayrollRecord | null>(null);

  const loadError = staff.error ?? salaries.error ?? history.error;
  if (loadError) return <AlertBanner variant="error" message={getSafeErrorMessage(loadError)} />;
  if (!staff.data || !salaries.data || !history.data || leaves.isLoading) return <SkeletonBlock className="h-[600px]" />;

  const salaryOf = new Map(salaries.data.map((s) => [s.staffId, s]));
  const slipOf = new Map(history.data.filter((p) => p.payMonth === month).map((p) => [p.staffId, p]));
  const people = staff.data
    .filter((s) => s.isActive !== false || slipOf.has(s.id))
    .map((member) => {
      const salary = salaryOf.get(member.id) ?? null;
      const slip = slipOf.get(member.id) ?? null;
      const status: Status = slip ? (slip.status === 'paid' ? 'paid' : 'ready') : salary ? 'todo' : 'none';
      const days = slip ? (slip.lopDays ?? 0) : (daysEdits[`${month}-${member.id}`] ?? unpaidDays(leaves.data ?? [], member.id, month));
      const sums = salary ? preview(salary, days) : null;
      const gross = slip?.grossMinorUnits ?? sums?.gross ?? null;
      const net = slip?.netPayMinorUnits ?? sums?.net ?? null;
      return { member, salary, slip, status, days, sums, gross, net };
    })
    .sort((a, b) => STATUS[a.status].order - STATUS[b.status].order || a.member.fullName.localeCompare(b.member.fullName));
  type Person = (typeof people)[number];

  const pages = Math.max(1, Math.ceil(people.length / PAGE_SIZE));
  const start = Math.min(page, pages - 1) * PAGE_SIZE;
  const rows = people.slice(start, start + PAGE_SIZE);
  const picked = people.find((p) => p.member.id === pickedId) ?? people[0];
  const todo = people.filter((p) => p.status === 'todo');
  const stillToPay = people.filter((p) => p.status === 'ready').reduce((sum, p) => sum + (p.net ?? 0), 0);

  const create = (person: Person) =>
    generate.mutateAsync({
      staffId: person.member.id,
      payMonth: month,
      grossRupees: person.sums!.gross / 100,
      lopDays: person.days,
      pfPercentage: person.salary!.pfPercentage,
    });
  const createOne = async (person: Person) => {
    setError(null);
    try {
      await create(person);
      setPickedId(person.member.id);
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };
  const createAll = async () => {
    const failed: string[] = [];
    setError(null);
    setProgress({ done: 0, total: todo.length });
    // One at a time: each payslip is its own request, and one failure must not stop the rest.
    for (const [index, person] of todo.entries()) {
      try {
        await create(person);
      } catch {
        failed.push(person.member.fullName);
      }
      setProgress({ done: index + 1, total: todo.length });
    }
    setProgress(null);
    onCloseConfirm();
    const made = todo.length - failed.length;
    if (made > 0) toast({ title: `${made} ${made === 1 ? 'payslip' : 'payslips'} created`, variant: 'success' });
    if (failed.length > 0) setError(`No payslip was created for ${failed.join(', ')}. Open each one to try again.`);
  };
  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5 text-sm tabular-nums">
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <section aria-label={`Totals for ${monthLabel}`} className="flex flex-wrap items-center gap-x-11 gap-y-4">
        {[
          { label: 'Payslips created', value: `${people.filter((p) => p.slip).length} of ${people.length}` },
          { label: 'Still to pay', value: formatCurrencyMinor(stillToPay) },
          { label: 'Staff paid', value: `${people.filter((p) => p.status === 'paid').length} of ${people.length}` },
        ].map((total) => (
          <div key={total.label}>
            <p className="text-slate-600">{total.label}</p>
            <p className="font-display text-2xl leading-snug font-bold">{total.value}</p>
          </div>
        ))}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(310px,1fr)]">
        <Card className="min-w-0 overflow-hidden">
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[680px] text-left">
              <thead className="bg-white text-[13px] text-slate-600 [&_th]:border-b [&_th]:border-slate-300 [&_th]:px-2 [&_th]:py-2.5 [&_th]:font-semibold">
                <tr>
                  <th scope="col" className="w-[31%] pl-6!">Name</th>
                  <th scope="col" className="w-[15%] text-right">Salary</th>
                  <th scope="col" className="w-[15%] text-right">Taken off</th>
                  <th scope="col" className="w-[16%] text-right">To pay</th>
                  <th scope="col" className="w-[23%] pl-6!">Payslip</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((person) => {
                  const { member, gross, net, status } = person;
                  const on = member.id === picked?.member.id;
                  return (
                    <tr key={member.id} className={cn('h-[62px] [&>*]:border-b [&>*]:border-hairline [&>*]:px-2', on && 'bg-brand-50/60')}>
                      <th scope="row" className="pl-6! font-normal">
                        <button type="button" aria-pressed={on} onClick={() => setPickedId(member.id)} className="min-h-12 w-full cursor-pointer text-left">
                          <strong className={cn('block font-semibold', on && 'text-brand-700')}>{member.fullName}</strong>
                          <span className="text-[13px] text-slate-600">{member.designation}</span>
                        </button>
                      </th>
                      <td className="text-right">{gross === null ? '–' : formatCurrencyMinor(gross)}</td>
                      <td className="text-right">{gross === null || net === null ? '–' : formatCurrencyMinor(gross - net)}</td>
                      <td className="text-right font-semibold">{net === null ? '–' : formatCurrencyMinor(net)}</td>
                      <td className="pl-6!">
                        <span className={cn('inline-block rounded-[7px] px-2.5 py-1 text-[13px] font-semibold whitespace-nowrap', STATUS[status].look)}>
                          {STATUS[status].label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="flex min-h-[60px] items-center justify-between gap-3 px-6 py-2.5 text-slate-600">
            <span>{people.length === 0 ? 'No staff yet' : `${start + 1} to ${start + rows.length} of ${people.length}`}</span>
            <div className="flex gap-2">
              {start > 0 ? (
                <Button variant="outline" onClick={() => setPage(start / PAGE_SIZE - 1)}>
                  Back
                </Button>
              ) : null}
              {start + PAGE_SIZE < people.length ? (
                <Button variant="outline" onClick={() => setPage(start / PAGE_SIZE + 1)}>
                  Next {Math.min(PAGE_SIZE, people.length - start - PAGE_SIZE)}
                </Button>
              ) : null}
            </div>
          </div>
        </Card>

        {picked ? (
          <Payslip
            person={picked}
            monthLabel={monthLabel}
            busy={generate.isPending || markPaid.isPending}
            onDays={(days) => setDaysEdits((prev) => ({ ...prev, [`${month}-${picked.member.id}`]: days }))}
            onCreate={() => void createOne(picked)}
            onPaid={() => void run(() => markPaid.mutateAsync(picked.slip!.id))}
            onAddSalary={() => onAddSalary(picked.member.id)}
            onDelete={canDelete && picked.slip ? () => setDeleting(picked.slip) : undefined}
          />
        ) : null}
      </div>

      <Modal
        open={confirmingAll}
        onOpenChange={(open) => !open && !progress && onCloseConfirm()}
        title={`Create ${todo.length} ${todo.length === 1 ? 'payslip' : 'payslips'}`}
        description={`For ${monthLabel}. Check unpaid leave days first: to change a payslip later you have to delete it.`}
      >
        <div className="flex items-center justify-end gap-2">
          {progress ? (
            <span role="status" className="mr-auto text-sm text-slate-700">
              {progress.done} of {progress.total} done
            </span>
          ) : null}
          <Button variant="outline" disabled={progress !== null} onClick={onCloseConfirm}>
            Cancel
          </Button>
          <Button isLoading={progress !== null} onClick={() => void createAll()}>
            Create payslips
          </Button>
        </div>
      </Modal>
      <ConfirmDeleteModal
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete payslip"
        itemName={deleting ? `${picked?.member.fullName ?? 'Staff'} payslip for ${monthLabel}` : ''}
        isLoading={remove.isPending}
        onConfirm={() =>
          run(async () => {
            await remove.mutateAsync(deleting!.id);
          }).then(() => setDeleting(null))
        }
      />
    </div>
  );
}

function Payslip({
  person,
  monthLabel,
  busy,
  onDays,
  onCreate,
  onPaid,
  onAddSalary,
  onDelete,
}: {
  person: {
    member: StaffMemberItem;
    salary: StaffSalaryStructureItem | null;
    slip: PayrollRecord | null;
    days: number;
    sums: ReturnType<typeof preview> | null;
  };
  monthLabel: string;
  busy: boolean;
  onDays: (days: number) => void;
  onCreate: () => void;
  onPaid: () => void;
  onAddSalary: () => void;
  onDelete?: () => void;
}) {
  const { member, salary, slip, days, sums } = person;
  const stepper =
    'flex size-11 cursor-pointer items-center justify-center rounded-[10px] border border-slate-400 bg-white text-brand-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';
  const header = (
    <div>
      <h2 className="text-lg leading-snug font-semibold">{member.fullName}</h2>
      <p className="mt-0.5 text-slate-600">
        {member.designation}, {monthLabel}
      </p>
    </div>
  );

  if (!slip && (!salary || !sums)) {
    return (
      <Card className="flex min-w-0 flex-col gap-[18px] p-6">
        {header}
        <p className="rounded-xl bg-amber-100 px-4 py-3.5 text-amber-800">
          No salary is saved for {member.fullName}. Add it before you create a payslip.
        </p>
        <Button className="h-12 text-[15px]" onClick={onAddSalary}>
          Add salary
        </Button>
      </Card>
    );
  }

  // A saved payslip keeps its own figures: the salary may have changed since.
  const lines: Array<{ label: string; value: number; minus?: boolean }> = slip
    ? [
        { label: `Unpaid leave, ${days} ${days === 1 ? 'day' : 'days'}`, value: slip.lopDeductionMinor, minus: true },
        { label: 'Provident fund', value: slip.pfDeductionMinor, minus: true },
        { label: 'ESI, tax and other', value: slip.otherDeductionsMinor, minus: true },
      ]
    : [
        { label: `Unpaid leave, ${days} ${days === 1 ? 'day' : 'days'}`, value: sums!.leave, minus: true },
        { label: `Provident fund, ${salary!.pfPercentage}%`, value: sums!.pf, minus: true },
        ...(sums!.esi > 0 ? [{ label: `ESI, ${salary!.esiPercentage}%`, value: sums!.esi, minus: true }] : []),
        ...(sums!.tax > 0 ? [{ label: 'Tax', value: sums!.tax, minus: true }] : []),
      ];
  const parts =
    !slip && salary
      ? [
          { label: 'Basic', value: salary.basicMinorUnits },
          { label: 'House rent', value: salary.hraMinorUnits },
          { label: 'Allowances', value: salary.allowancesMinorUnits },
        ]
      : [];

  return (
    <Card className="flex min-w-0 flex-col gap-[18px] p-6">
      <div className="print-area flex flex-col gap-[18px]">
        {header}
        <div className="flex items-center justify-between gap-3">
          <div>
            <strong className="font-semibold">Unpaid leave days</strong>
            <p className="text-[13px] text-slate-600">Out of {slip?.workingDays ?? WORKING_DAYS} working days</p>
          </div>
          {slip ? (
            <strong className="font-display text-xl font-bold">{days}</strong>
          ) : (
            <div className="flex items-center gap-1">
              <button type="button" aria-label="One day fewer" className={stepper} disabled={days <= 0} onClick={() => onDays(days - 1)}>
                <Minus className="size-[18px]" />
              </button>
              <strong aria-live="polite" className="w-9 text-center font-display text-xl font-bold">
                {days}
              </strong>
              <button type="button" aria-label="One day more" className={stepper} disabled={days >= WORKING_DAYS} onClick={() => onDays(days + 1)}>
                <Plus className="size-[18px]" />
              </button>
            </div>
          )}
        </div>
        <dl className="flex flex-col gap-2 border-y border-hairline py-3.5 [&>div]:flex [&>div]:justify-between [&>div]:gap-3">
          {parts.map((line) => (
            <div key={line.label}>
              <dt>{line.label}</dt>
              <dd>{formatCurrencyMinor(line.value)}</dd>
            </div>
          ))}
          <div className="pb-1.5 font-semibold">
            <dt>Salary</dt>
            <dd>{formatCurrencyMinor(slip?.grossMinorUnits ?? sums!.gross)}</dd>
          </div>
          {lines.map((line) => (
            <div key={line.label}>
              <dt>{line.label}</dt>
              <dd>
                {line.value > 0 ? '−' : ''}
                {formatCurrencyMinor(line.value)}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex items-baseline justify-between">
          <strong className="font-semibold">To pay</strong>
          <strong className="font-display text-[30px] leading-tight font-bold tracking-[-0.02em]">
            {formatCurrencyMinor(slip?.netPayMinorUnits ?? sums!.net)}
          </strong>
        </div>
      </div>
      {slip ? (
        <>
          <div className="flex flex-wrap gap-2">
            {slip.status !== 'paid' ? (
              <Button className="h-12 flex-[1_1_140px] text-[15px]" isLoading={busy} onClick={onPaid}>
                Mark as paid
              </Button>
            ) : null}
            <Button variant="outline" className="h-12 flex-[1_1_120px] text-[15px]" onClick={() => window.print()}>
              Print payslip
            </Button>
          </div>
          {slip.status !== 'paid' && onDelete ? (
            <button type="button" onClick={onDelete} className="min-h-11 cursor-pointer font-semibold text-rose-600 hover:underline">
              Delete payslip to change it
            </button>
          ) : null}
        </>
      ) : (
        <Button className="h-12 text-[15px]" isLoading={busy} onClick={onCreate}>
          Create payslip
        </Button>
      )}
    </Card>
  );
}
