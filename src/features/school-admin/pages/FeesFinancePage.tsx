import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Printer, Search, Wallet } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, Textarea } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '@/shared/components/ui/Primitives';
import { formatCurrencyMinor, formatDateShort, formatDateTime } from '@/shared/lib/formatters';
import { canDeleteImportant } from '@/shared/types/auth';
import { CollectPanel } from '../components/fees/CollectPanel';
import { CHANNEL_LABELS, daysOverdue, plainClass, type ReminderChannel } from '../components/fees/dues';
import { DuesTable } from '../components/fees/DuesTable';
import { FeesBar } from '../components/fees/FeesBar';
import { FeeStructuresTab } from '../components/fees/FeeStructuresTab';
import { usePaidFees } from '../hooks/usePaidFees';
import {
  useDeleteFeeLedger,
  useDispatchDueReminder,
  useFeeDefaulters,
  useFeeReminders,
  useFeesOverview,
} from '../hooks/useSchoolAdmin';
import { schoolAdminService } from '../services/schoolAdminService';
import type { DigitalReceiptDTO, FeeDefaulterItem } from '../types/schoolAdminTypes';

const DEFAULT_MESSAGE =
  'Dear Parent, this is a reminder from the school accounts office that your ward has a pending school fee due. Please clear the balance at the earliest.';
const TABS = ['overdue', 'soon', 'paid', 'reminders', 'structures'] as const;
type Tab = (typeof TABS)[number];

export function FeesFinancePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.find((t) => t === params.get('tab')) ?? 'overdue';
  const setTab = (next: string) => {
    const query = new URLSearchParams(params);
    query.set('tab', next);
    setParams(query, { replace: true });
  };

  const overview = useFeesOverview();
  const dues = useFeeDefaulters();
  const paid = usePaidFees(tab === 'paid');
  const log = useFeeReminders();
  const remind = useDispatchDueReminder();
  const deleteLedger = useDeleteFeeLedger();
  const canDelete = canDeleteImportant(user, 'accounts');

  const [addingFee, setAddingFee] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [collectId, setCollectId] = useState<string | null>(null);
  const [reminder, setReminder] = useState<{ channel: ReminderChannel; ids: string[] } | null>(null);
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<DigitalReceiptDTO | null>(null);
  const [finding, setFinding] = useState(false);
  const [deleting, setDeleting] = useState<FeeDefaulterItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const all = dues.data ?? [];
  const overdue = all.filter((d) => daysOverdue(d.dueDate) > 0);
  const soon = all.filter((d) => daysOverdue(d.dueDate) <= 0);
  const list = tab === 'soon' ? soon : overdue;
  const collecting = list.find((d) => d.ledgerId === collectId) ?? list[0] ?? null;
  const overdueMinor = overdue.reduce((sum, d) => sum + d.dueAmountMinorUnits, 0);
  const overdueStudents = new Set(overdue.map((d) => d.studentId)).size;
  const collectedMinor = overview.data?.totalCollectedMinor ?? 0;
  const laterMinor = Math.max(0, (overview.data?.pendingDuesMinor ?? 0) - overdueMinor);

  const select = (ids: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  const sendReminder = async () => {
    if (!reminder) return;
    setReminderError(null);
    try {
      const result = await remind.mutateAsync({
        ledgerIds: reminder.ids,
        channels: [reminder.channel],
        message: message.trim() || undefined,
      });
      toast({ title: `${result.dispatchedCount} ${result.dispatchedCount === 1 ? 'reminder' : 'reminders'} sent by ${CHANNEL_LABELS[reminder.channel]}`, variant: 'success' });
      setSelected(new Set());
      setReminder(null);
    } catch (err) {
      setReminderError(getSafeErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteError(null);
    try {
      await deleteLedger.mutateAsync(deleting.ledgerId);
      toast({ title: 'Fee deleted', variant: 'success' });
      setDeleting(null);
    } catch (err) {
      setDeleteError(getSafeErrorMessage(err));
    }
  };

  const onReceipt = (next: DigitalReceiptDTO) => {
    setReceipt(next);
    // The receipt has to be on the page before the print window opens.
    window.setTimeout(() => window.print(), 300);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Fees & reminders"
        actions={
          <>
            <Button size="lg" variant="outline" onClick={() => setFinding(true)}>
              <Search className="size-[18px]" /> Find a receipt
            </Button>
            <Button size="lg" variant="outline" 
              onClick={() => {
                setTab('structures');
                setAddingFee(true);
              }}
            >
              <Plus className="size-[18px]" /> New fee structure
            </Button>
          </>
        }
      />
      {overview.error ? <AlertBanner variant="error" message={getSafeErrorMessage(overview.error)} /> : null}
      {dues.error ? <AlertBanner variant="error" message={getSafeErrorMessage(dues.error)} /> : null}

      {overview.isLoading || dues.isLoading ? (
        <SkeletonBlock className="h-16" />
      ) : (
        <section aria-label="Totals" className="flex flex-wrap items-center gap-x-10 gap-y-4 tabular-nums">
          <Total swatch="bg-brand-600" label="Collected" value={collectedMinor} />
          <Total swatch="bg-amber-500" label={`Overdue, ${overdueStudents} ${overdueStudents === 1 ? 'student' : 'students'}`} value={overdueMinor} />
          <Total swatch="bg-slate-300" label="Not due yet" value={laterMinor} />
          <FeesBar collected={collectedMinor} overdue={overdueMinor} later={laterMinor} className="h-4 flex-[1_1_240px]" />
        </section>
      )}

      <TabsRoot value={tab} onValueChange={setTab} className="space-y-5">
        <TabsList>
          <TabsTrigger value="overdue">
            Overdue <span className="font-normal">{overdue.length || ''}</span>
          </TabsTrigger>
          <TabsTrigger value="soon">Due soon</TabsTrigger>
          <TabsTrigger value="paid">Paid</TabsTrigger>
          <TabsTrigger value="reminders">Reminder log</TabsTrigger>
          <TabsTrigger value="structures">Fee structures</TabsTrigger>
        </TabsList>

        {(['overdue', 'soon'] as const).map((mode) => (
          <TabsContent key={mode} value={mode}>
            {dues.isLoading ? (
              <SkeletonBlock className="h-96" />
            ) : list.length === 0 ? (
              <EmptyState
                icon={<Wallet className="size-5" />}
                title={mode === 'overdue' ? 'No overdue fees' : 'No fees due soon'}
                description={mode === 'overdue' ? 'Every fee that was due has been paid.' : 'Fees that are due later will show here.'}
              />
            ) : (
              <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
                <DuesTable
                  items={list}
                  mode={mode}
                  selected={selected}
                  onSelect={select}
                  activeId={collecting?.ledgerId ?? null}
                  onCollect={(item) => {
                    setCollectId(item.ledgerId);
                    // On a narrow screen the panel is below the list.
                    document.getElementById('collect')?.scrollIntoView({ block: 'nearest' });
                  }}
                  onRemind={(channel) => {
                    setReminderError(null);
                    setReminder({ channel, ids: list.filter((d) => selected.has(d.ledgerId)).map((d) => d.ledgerId) });
                  }}
                />
                <div id="collect">
                  {collecting ? (
                    <CollectPanel
                      key={`${collecting.ledgerId}-${collecting.dueAmountMinorUnits}`}
                      item={collecting}
                      onReceipt={onReceipt}
                      onDelete={
                        canDelete
                          ? () => {
                              setDeleteError(null);
                              setDeleting(collecting);
                            }
                          : undefined
                      }
                    />
                  ) : null}
                </div>
              </div>
            )}
          </TabsContent>
        ))}

        <TabsContent value="paid">
          {paid.error ? (
            <AlertBanner variant="error" message={getSafeErrorMessage(paid.error)} />
          ) : !paid.data ? (
            <SkeletonBlock className="h-64" />
          ) : (
            <Card className="divide-y divide-slate-200 text-sm">
              {paid.data.length === 0 ? <p className="p-6 text-slate-600">No fees have been paid in full yet.</p> : null}
              {paid.data.map((fee) => (
                <div key={fee.ledgerId} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div>
                    <strong className="font-semibold">{fee.studentName}</strong>{' '}
                    <span className="text-slate-600">{plainClass(fee.className)}</span>
                    <p className="text-[13px] text-slate-600">
                      {fee.title}, due {formatDateShort(fee.dueDate)}
                    </p>
                  </div>
                  <strong className="font-semibold tabular-nums">{formatCurrencyMinor(fee.amountPaidMinorUnits)}</strong>
                </div>
              ))}
            </Card>
          )}
        </TabsContent>

        <TabsContent value="reminders">
          {log.error ? (
            <AlertBanner variant="error" message={getSafeErrorMessage(log.error)} />
          ) : log.isLoading ? (
            <SkeletonBlock className="h-64" />
          ) : (
            <Card className="divide-y divide-slate-200 text-sm">
              {(log.data ?? []).length === 0 ? <p className="p-6 text-slate-600">No reminders sent yet.</p> : null}
              {(log.data ?? []).map((entry) => (
                <div key={entry.id} className="flex flex-wrap items-start justify-between gap-2 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <strong className="font-semibold">{entry.studentName}</strong>
                    <p className="text-slate-600">
                      {CHANNEL_LABELS[entry.channel as ReminderChannel] ?? entry.channel} to {entry.parentName} {entry.parentPhone}, {entry.feeTitle}
                    </p>
                    {entry.message ? <p className="mt-1 text-[13px] text-slate-600">{entry.message}</p> : null}
                  </div>
                  <div className="text-right text-[13px] text-slate-600">
                    <Badge className="capitalize">{entry.status}</Badge>
                    <p className="mt-1">{formatDateTime(entry.triggeredAt)}</p>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </TabsContent>

        <TabsContent value="structures">
          <FeeStructuresTab canDeleteFeeRecords={canDelete} adding={addingFee} onAdding={setAddingFee} />
        </TabsContent>
      </TabsRoot>

      <Modal
        open={reminder !== null}
        onOpenChange={(open) => !open && setReminder(null)}
        title={reminder ? `Remind by ${CHANNEL_LABELS[reminder.channel]}` : 'Remind'}
        description={reminder ? `For ${reminder.ids.length} unpaid ${reminder.ids.length === 1 ? 'fee' : 'fees'}` : undefined}
      >
        <div className="space-y-4">
          {reminderError ? <AlertBanner variant="error" message={reminderError} /> : null}
          <FieldWrapper label="Message" htmlFor="reminder-message">
            <Textarea id="reminder-message" rows={4} value={message} onChange={(event) => setMessage(event.target.value)} />
          </FieldWrapper>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setReminder(null)}>
              Cancel
            </Button>
            <Button isLoading={remind.isPending} onClick={() => void sendReminder()}>
              Send to {reminder?.ids.length}
            </Button>
          </div>
        </div>
      </Modal>

      <FindReceiptModal open={finding} onOpenChange={setFinding} onFound={setReceipt} />

      <Modal open={receipt !== null} onOpenChange={(open) => !open && setReceipt(null)} title="Fee receipt">
        {receipt ? (
          <div className="space-y-4">
            <div className="print-area space-y-3 rounded-xl bg-slate-100 p-5 text-sm">
              <p className="font-display text-lg font-bold">Receipt {receipt.receiptNumber}</p>
              <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">
                <dt className="text-slate-600">Student</dt>
                <dd className="font-semibold">{receipt.studentName}</dd>
                <dt className="text-slate-600">Amount</dt>
                <dd className="font-semibold">{formatCurrencyMinor(receipt.amountMinorUnits)}</dd>
                <dt className="text-slate-600">Paid by</dt>
                <dd className="font-semibold capitalize">{receipt.paymentMethod}</dd>
                <dt className="text-slate-600">Date</dt>
                <dd className="font-semibold">{formatDateShort(receipt.paidAt)}</dd>
              </dl>
            </div>
            <Button variant="outline" className="w-full" onClick={() => window.print()}>
              <Printer className="size-4" /> Print receipt
            </Button>
          </div>
        ) : null}
      </Modal>

      <ConfirmDeleteModal
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this fee"
        itemName={deleting ? `${deleting.studentName}, ${deleting.title ?? 'fee'} (${formatCurrencyMinor(deleting.dueAmountMinorUnits)})` : ''}
        error={deleteError}
        isLoading={deleteLedger.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

function Total({ swatch, label, value }: { swatch: string; label: string; value: number }) {
  return (
    <div>
      <p className="flex items-center gap-2 text-sm text-slate-600">
        <i aria-hidden="true" className={`size-2.5 rounded-[3px] ${swatch}`} />
        {label}
      </p>
      <p className="font-display text-[22px] leading-snug font-bold">{formatCurrencyMinor(value)}</p>
    </div>
  );
}

function FindReceiptModal({
  open,
  onOpenChange,
  onFound,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFound: (receipt: DigitalReceiptDTO) => void;
}) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const find = async (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setError(null);
    try {
      onFound(await schoolAdminService.getReceipt(code.trim()));
      onOpenChange(false);
      setCode('');
    } catch (err) {
      setError(getSafeErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Find a receipt">
      <form onSubmit={(event) => void find(event)} className="space-y-4">
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <FieldWrapper label="Receipt number" htmlFor="receipt-number">
          <Input id="receipt-number" value={code} onChange={(event) => setCode(event.target.value)} placeholder="RCPT-2026-0001" />
        </FieldWrapper>
        <Button type="submit" className="w-full" isLoading={busy}>
          Find receipt
        </Button>
      </form>
    </Modal>
  );
}
