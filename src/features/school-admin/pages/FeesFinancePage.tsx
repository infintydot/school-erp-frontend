import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  BellRing,
  History,
  MessageSquare,
  Phone,
  PhoneCall,
  Printer,
  Receipt,
  Search,
  Send,
  Trash2,
  Wallet,
} from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { EmptyState, PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '@/shared/components/ui/Primitives';
import { formatCurrencyMinor, formatDateShort, formatDateTime } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { canDeleteImportant } from '@/shared/types/auth';
import { FinanceSubNav } from '../components/FinanceSubNav';
import {
  useAcademicYears,
  useAssignFeeLedger,
  useClasses,
  useCreateFeeStructure,
  useDeleteFeeLedger,
  useDeleteFeeStructure,
  useDispatchDueReminder,
  useFeeDefaulters,
  useFeeReminders,
  useFeeStructures,
  useFeesOverview,
  useRecordOfflinePayment,
  useStudentsList,
} from '../hooks/useSchoolAdmin';
import {
  assignFeeLedgerSchema,
  createFeeStructureSchema,
  offlinePaymentSchema,
  type AssignFeeLedgerInput,
  type CreateFeeStructureInput,
  type OfflinePaymentValues,
} from '../schemas/schoolAdminSchemas';
import { schoolAdminService } from '../services/schoolAdminService';
import type { DigitalReceiptDTO, FeeDefaulterItem } from '../types/schoolAdminTypes';

type ReminderChannel = 'sms' | 'whatsapp' | 'ivr_call' | 'call';

const CHANNEL_OPTIONS: Array<{ key: ReminderChannel; label: string }> = [
  { key: 'sms', label: 'SMS Alert' },
  { key: 'whatsapp', label: 'WhatsApp Message' },
  { key: 'ivr_call', label: 'Auto IVR / Spam Call' },
  { key: 'call', label: 'Phone Call Reminder' },
];

export function FeesFinancePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const canDeleteFeeRecords = canDeleteImportant(user, 'accounts');

  const overview = useFeesOverview();
  const structures = useFeeStructures();
  const defaulters = useFeeDefaulters();
  const remindersLog = useFeeReminders();
  const years = useAcademicYears();
  const classes = useClasses();
  const students = useStudentsList();

  const createStructure = useCreateFeeStructure();
  const deleteStructure = useDeleteFeeStructure();
  const assignLedger = useAssignFeeLedger();
  const deleteLedger = useDeleteFeeLedger();
  const recordPayment = useRecordOfflinePayment();
  const dispatchReminder = useDispatchDueReminder();

  const [activeTab, setActiveTab] = useState<'defaulters' | 'reminders' | 'structures' | 'offline'>(
    'defaulters',
  );
  const [structErr, setStructErr] = useState<string | null>(null);
  const [assignErr, setAssignErr] = useState<string | null>(null);
  const [payErr, setPayErr] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<DigitalReceiptDTO | null>(null);
  const [receiptLookupInput, setReceiptLookupInput] = useState('');
  const [receiptLookupLoading, setReceiptLookupLoading] = useState(false);

  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkChannels, setBulkChannels] = useState<ReminderChannel[]>([
    'sms',
    'whatsapp',
    'ivr_call',
  ]);
  const [bulkMessage, setBulkMessage] = useState(
    'Dear Parent, this is a reminder from the school accounts office that your ward has a pending school fee due. Please clear the balance at the earliest.',
  );
  const [bulkErr, setBulkErr] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'structure' | 'ledger';
    id: string;
    label: string;
  } | null>(null);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  const structForm = useForm<CreateFeeStructureInput>({
    resolver: zodResolver(createFeeStructureSchema),
    defaultValues: {
      academicYearId: '',
      category: 'term',
      name: '',
      amountRupees: 15000,
      dueDate: new Date().toISOString().slice(0, 10),
    },
  });

  useEffect(() => {
    const current = years.data?.find((y) => y.isCurrent) ?? years.data?.[0];
    if (current && !structForm.getValues('academicYearId')) {
      structForm.setValue('academicYearId', current.id);
    }
  }, [years.data, structForm]);

  const assignForm = useForm<AssignFeeLedgerInput>({
    resolver: zodResolver(assignFeeLedgerSchema),
    defaultValues: { feeStructureId: '', classId: '', studentId: '' },
  });

  const payForm = useForm<OfflinePaymentValues>({
    resolver: zodResolver(offlinePaymentSchema),
    defaultValues: { ledgerId: '', amountRupees: 15000, paymentMethod: 'cash' },
  });

  const onCreateStructure = async (vals: CreateFeeStructureInput) => {
    setStructErr(null);
    try {
      await createStructure.mutateAsync(vals);
      const msg = `Fee structure "${vals.name}" saved successfully.`;
      setSavedNotice(msg);
      toast({ title: 'Saved successfully', description: msg, variant: 'success' });
      structForm.reset({ ...vals, name: '' });
    } catch (err) {
      setStructErr(applyApiErrorsToForm(err, structForm.setError));
    }
  };

  const onAssignLedger = async (vals: AssignFeeLedgerInput) => {
    setAssignErr(null);
    try {
      await assignLedger.mutateAsync(vals);
      setSavedNotice('Fee ledgers assigned successfully.');
      toast({ title: 'Saved successfully', description: 'Ledgers generated cleanly.', variant: 'success' });
      assignForm.reset();
    } catch (err) {
      setAssignErr(applyApiErrorsToForm(err, assignForm.setError));
    }
  };

  const onOfflinePayment = async (vals: OfflinePaymentValues) => {
    setPayErr(null);
    try {
      const rec = await recordPayment.mutateAsync(vals);
      setReceipt(rec);
      setSavedNotice(`Payment recorded. Receipt ${rec.receiptNumber} issued.`);
      toast({
        title: 'Payment Recorded',
        description: `Receipt ${rec.receiptNumber} issued.`,
        variant: 'success',
      });
      payForm.reset({ ledgerId: '', amountRupees: 0, paymentMethod: 'cash' });
    } catch (err) {
      setPayErr(applyApiErrorsToForm(err, payForm.setError));
    }
  };

  const handlePrefillOfflinePayment = (d: FeeDefaulterItem) => {
    payForm.reset({
      ledgerId: d.ledgerId,
      amountRupees: Math.max(1, Math.round(d.dueAmountMinorUnits / 100)),
      paymentMethod: 'cash',
    });
    setPayErr(null);
    setActiveTab('offline');
  };

  const handleSingleReminder = async (
    d: FeeDefaulterItem,
    channel: ReminderChannel,
    label: string,
  ) => {
    try {
      await dispatchReminder.mutateAsync({
        ledgerIds: [d.ledgerId],
        channels: [channel],
      });
      const msg = `${label} dispatched to ${d.parentName ?? 'Parent'} (${d.parentPhone ?? 'recorded'}) for ${d.studentName}.`;
      setSavedNotice(msg);
      toast({ title: `${label} Sent`, description: msg, variant: 'success' });
    } catch (err) {
      toast({ title: 'Dispatch Failed', description: getSafeErrorMessage(err), variant: 'error' });
    }
  };

  const handleBulkDispatch = async () => {
    setBulkErr(null);
    if (bulkChannels.length === 0) {
      setBulkErr('Select at least one reminder channel (SMS, WhatsApp, IVR Call, or Phone Call).');
      return;
    }
    try {
      const res = await dispatchReminder.mutateAsync({
        bulkAllOverdue: true,
        channels: bulkChannels,
        message: bulkMessage.trim() || undefined,
      });
      const msg = `Dispatched ${res.dispatchedCount} reminder alert(s)/call(s) across ${bulkChannels.join(', ').toUpperCase()} to parents of overdue students.`;
      setSavedNotice(msg);
      toast({ title: 'Bulk Parent Reminders Sent', description: msg, variant: 'success' });
      setBulkModalOpen(false);
    } catch (err) {
      setBulkErr(getSafeErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteErr(null);
    try {
      if (deleteTarget.kind === 'structure') {
        await deleteStructure.mutateAsync(deleteTarget.id);
      } else {
        await deleteLedger.mutateAsync(deleteTarget.id);
      }
      toast({ title: 'Deleted successfully', description: deleteTarget.label, variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteErr(getSafeErrorMessage(err));
    }
  };

  const handleLookupReceipt = async () => {
    const code = receiptLookupInput.trim();
    if (!code) return;
    setReceiptLookupLoading(true);
    try {
      const rec = await schoolAdminService.getReceipt(code);
      setReceipt(rec);
    } catch (err) {
      toast({ title: 'Receipt not found', description: getSafeErrorMessage(err), variant: 'error' });
    } finally {
      setReceiptLookupLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Accounts & Finance"
        title="Fees, Dues & Parent Reminders"
        subtitle="Configure fee structures, collect offline payments with receipts, and send automated due reminders."
        badge={<Badge tone="teal">Accounts &amp; Finance</Badge>}
        actions={
          <Button
            onClick={() => {
              setBulkErr(null);
              setBulkModalOpen(true);
            }}
            disabled={(defaulters.data ?? []).length === 0}
          >
            <BellRing className="h-4 w-4" /> Bulk Remind / Call All Due Parents
          </Button>
        }
      />

      <FinanceSubNav />

      {savedNotice ? (
        <AlertBanner variant="success" title="Saved successfully" message={savedNotice} />
      ) : null}
      {overview.error ? <AlertBanner variant="error" message={getSafeErrorMessage(overview.error)} /> : null}
      {defaulters.error ? <AlertBanner variant="error" message={getSafeErrorMessage(defaulters.error)} /> : null}

      <div className="grid gap-4 sm:grid-cols-3">
        {overview.isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <SkeletonBlock key={i} className="h-24" />)
        ) : (
          <>
            <StatCard
              label="Total Collected"
              value={formatCurrencyMinor(overview.data?.totalCollectedMinor ?? 0)}
              icon={<Wallet className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              label="Pending Dues"
              value={formatCurrencyMinor(overview.data?.pendingDuesMinor ?? 0)}
              icon={<Receipt className="h-5 w-5" />}
              tone="rose"
            />
            <StatCard
              label="Overdue Students"
              value={overview.data?.defaulterCount ?? defaulters.data?.length ?? 0}
              subtext={`${(remindersLog.data ?? []).length} reminders/calls logged`}
              icon={<PhoneCall className="h-5 w-5" />}
              tone="amber"
            />
          </>
        )}
      </div>

      <TabsRoot
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as typeof activeTab)}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="defaulters">
            <PhoneCall className="h-3.5 w-3.5" /> Student Dues &amp; Reminders ({defaulters.data?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="reminders">
            <History className="h-3.5 w-3.5" /> Reminder &amp; Call Log ({remindersLog.data?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="structures">Structures &amp; Assignment</TabsTrigger>
          <TabsTrigger value="offline">Offline Receipting</TabsTrigger>
        </TabsList>

        <TabsContent value="defaulters">
          <Card>
            <CardHeader
              title="Student Fee Dues & Parent Follow-Up"
              description="Accounts Staff, Sub Admin (Accounts), and School Admin can send SMS, WhatsApp messages, and automated IVR reminder calls directly to parents."
            />
            <CardContent className="p-0">
              {defaulters.isLoading ? (
                <div className="p-5"><SkeletonBlock className="h-24" /></div>
              ) : (defaulters.data ?? []).length === 0 ? (
                <div className="p-8">
                  <EmptyState
                    icon={<Wallet className="h-5 w-5" />}
                    title="No pending or overdue dues"
                    description="All assigned fee ledgers are currently paid up."
                  />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-hairline bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Student &amp; Parent</th>
                        <th className="px-4 py-3">Due Amount</th>
                        <th className="px-4 py-3">Due Date</th>
                        <th className="px-4 py-3">Reminder History</th>
                        <th className="px-4 py-3 text-right">Message / Call / Collect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(defaulters.data ?? []).map((d) => (
                        <tr key={d.ledgerId}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">
                              {d.studentName}{' '}
                              {d.className ? (
                                <span className="font-normal text-xs text-slate-500">({d.className})</span>
                              ) : null}
                            </p>
                            <p className="text-xs text-slate-500">
                              {d.parentName ?? 'Parent'} •{' '}
                              {d.parentPhone ? (
                                <a href={`tel:${d.parentPhone}`} className="text-teal-700 hover:underline">
                                  {d.parentPhone}
                                </a>
                              ) : (
                                'No phone'
                              )}
                            </p>
                            {d.title ? (
                              <p className="text-[11px] text-slate-400">{d.title}</p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 font-mono font-semibold text-rose-700">
                            {formatCurrencyMinor(d.dueAmountMinorUnits)}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">{formatDateShort(d.dueDate)}</td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              <Badge tone={(d.reminderCount ?? 0) > 0 ? 'teal' : 'slate'}>
                                {d.reminderCount ?? 0} sent
                              </Badge>
                              {d.lastReminderChannel ? (
                                <Badge tone="indigo">{d.lastReminderChannel.toUpperCase()}</Badge>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={dispatchReminder.isPending}
                                onClick={() => void handleSingleReminder(d, 'sms', 'SMS Reminder')}
                              >
                                <Send className="h-3 w-3" /> SMS
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={dispatchReminder.isPending}
                                onClick={() =>
                                  void handleSingleReminder(d, 'whatsapp', 'WhatsApp Reminder')
                                }
                              >
                                <MessageSquare className="h-3 w-3" /> WA
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={dispatchReminder.isPending}
                                onClick={() =>
                                  void handleSingleReminder(d, 'ivr_call', 'Automated IVR Call')
                                }
                              >
                                <PhoneCall className="h-3 w-3 text-amber-700" /> Auto Call
                              </Button>
                              <Button size="sm" onClick={() => handlePrefillOfflinePayment(d)}>
                                Collect
                              </Button>
                              {canDeleteFeeRecords ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  aria-label={`Delete ledger for ${d.studentName}`}
                                  onClick={() => {
                                    setDeleteErr(null);
                                    setDeleteTarget({
                                      kind: 'ledger',
                                      id: d.ledgerId,
                                      label: `${d.studentName} unpaid fee (${formatCurrencyMinor(d.dueAmountMinorUnits)})`,
                                    });
                                  }}
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                                </Button>
                              ) : null}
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
        </TabsContent>

        <TabsContent value="reminders">
          <Card>
            <CardHeader
              title="Parent Due Reminder & Auto-Call Audit Log"
              description="Every SMS, WhatsApp message, and automated call dispatched to parents is persisted here."
            />
            <CardContent className="p-0">
              {remindersLog.isLoading ? (
                <div className="p-5"><SkeletonBlock className="h-24" /></div>
              ) : (remindersLog.data ?? []).length === 0 ? (
                <div className="p-8">
                  <EmptyState
                    icon={<Phone className="h-5 w-5" />}
                    title="No reminders dispatched yet"
                    description="Send a single or bulk reminder from the Student Dues tab to log parent communications."
                  />
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {(remindersLog.data ?? []).map((log) => (
                    <div key={log.id} className="flex flex-wrap items-start justify-between gap-2 px-5 py-3 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">{log.studentName}</span>
                          <Badge tone="teal">{log.channel.toUpperCase()}</Badge>
                          <Badge tone="emerald">{log.status}</Badge>
                        </div>
                        <p className="mt-0.5 text-slate-600">
                          Parent: {log.parentName} ({log.parentPhone || '—'}) • {log.feeTitle}
                        </p>
                        {log.message ? (
                          <p className="mt-1 rounded-lg bg-slate-50 px-2.5 py-1.5 text-slate-700">
                            {log.message}
                          </p>
                        ) : null}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {formatDateTime(log.triggeredAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="structures" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardHeader title="Create Fee Structure" />
              <CardContent>
                <form onSubmit={structForm.handleSubmit(onCreateStructure)} className="space-y-3" noValidate>
                  {structErr ? <AlertBanner variant="error" message={structErr} /> : null}
                  <FieldWrapper label="Academic Year" required error={structForm.formState.errors.academicYearId?.message}>
                    <SelectInput {...structForm.register('academicYearId')}>
                      <option value="">Select academic year</option>
                      {(years.data ?? []).map((y) => (
                        <option key={y.id} value={y.id}>{y.name}</option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                  <div className="grid grid-cols-2 gap-3">
                    <FieldWrapper label="Category" required>
                      <SelectInput {...structForm.register('category')}>
                        <option value="admission">Admission</option>
                        <option value="term">Term</option>
                        <option value="uniform">Uniform</option>
                        <option value="book">Book</option>
                        <option value="transport">Transport / Van</option>
                        <option value="previous_due">Previous Due</option>
                        <option value="other">Other</option>
                      </SelectInput>
                    </FieldWrapper>
                    <FieldWrapper label="Due Date" required error={structForm.formState.errors.dueDate?.message}>
                      <Input type="date" {...structForm.register('dueDate')} />
                    </FieldWrapper>
                  </div>
                  <FieldWrapper label="Fee Name" required error={structForm.formState.errors.name?.message}>
                    <Input placeholder="Term 1 Tuition Fee" {...structForm.register('name')} />
                  </FieldWrapper>
                  <FieldWrapper label="Fee Amount (₹)" required error={structForm.formState.errors.amountRupees?.message}>
                    <Input type="number" min={1} {...structForm.register('amountRupees', { valueAsNumber: true })} />
                  </FieldWrapper>
                  <Button type="submit" className="w-full" isLoading={createStructure.isPending}>
                    Save Fee Structure
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardHeader title="Bulk Assign Fee Ledger" description="Assign a fee structure to an entire class or an individual student." />
              <CardContent className="space-y-4">
                <form onSubmit={assignForm.handleSubmit(onAssignLedger)} className="space-y-3" noValidate>
                  {assignErr ? <AlertBanner variant="error" message={assignErr} /> : null}
                  <FieldWrapper label="Fee Structure" required error={assignForm.formState.errors.feeStructureId?.message}>
                    <SelectInput {...assignForm.register('feeStructureId')}>
                      <option value="">Select fee structure</option>
                      {(structures.data ?? []).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({formatCurrencyMinor(s.amountMinorUnits)})
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                  <FieldWrapper label="Target Class (Optional)" error={assignForm.formState.errors.classId?.message}>
                    <SelectInput {...assignForm.register('classId')}>
                      <option value="">Select class</option>
                      {(classes.data ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          Grade {c.gradeName}-{c.section}
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                  <FieldWrapper label="Or Specific Student (Optional)">
                    <SelectInput {...assignForm.register('studentId')}>
                      <option value="">Select student</option>
                      {(students.data ?? []).map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.fullName} ({st.admissionNumber})
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                  <Button type="submit" className="w-full" isLoading={assignLedger.isPending}>
                    Assign Fee Ledger
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader title="Configured Fee Structures" />
            <CardContent className="divide-y divide-slate-100 p-0">
              {(structures.data ?? []).length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">No fee structures created yet.</p>
              ) : (
                (structures.data ?? []).map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                    <div>
                      <p className="font-semibold text-slate-900">{s.name}</p>
                      <p className="text-xs text-slate-500">
                        Category: <span className="capitalize">{s.category.replace('_', ' ')}</span> • Due:{' '}
                        {formatDateShort(s.dueDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-teal-900">
                        {formatCurrencyMinor(s.amountMinorUnits)}
                      </span>
                      {canDeleteFeeRecords ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${s.name}`}
                          onClick={() => {
                            setDeleteErr(null);
                            setDeleteTarget({
                              kind: 'structure',
                              id: s.id,
                              label: s.name,
                            });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="offline" className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader title="Record Offline Cash / Cheque / UPI Payment" description="Auto-generates an immutable digital receipt." />
            <CardContent>
              <form onSubmit={payForm.handleSubmit(onOfflinePayment)} className="space-y-3" noValidate>
                {payErr ? <AlertBanner variant="error" message={payErr} /> : null}
                <FieldWrapper label="Fee Ledger" required error={payForm.formState.errors.ledgerId?.message}>
                  {(defaulters.data ?? []).length > 0 ? (
                    <SelectInput {...payForm.register('ledgerId')}>
                      <option value="">Select overdue ledger</option>
                      {(defaulters.data ?? []).map((d) => (
                        <option key={d.ledgerId} value={d.ledgerId}>
                          {d.studentName} — {formatCurrencyMinor(d.dueAmountMinorUnits)}
                        </option>
                      ))}
                    </SelectInput>
                  ) : (
                    <Input placeholder="Paste student ledger UUID" {...payForm.register('ledgerId')} />
                  )}
                </FieldWrapper>
                <FieldWrapper label="Payment Amount (₹)" required error={payForm.formState.errors.amountRupees?.message}>
                  <Input type="number" min={1} {...payForm.register('amountRupees', { valueAsNumber: true })} />
                </FieldWrapper>
                <FieldWrapper label="Payment Method" required>
                  <SelectInput {...payForm.register('paymentMethod')}>
                    <option value="cash">Cash</option>
                    <option value="cheque">Cheque</option>
                    <option value="upi">UPI</option>
                    <option value="card">Card</option>
                    <option value="netbanking">NetBanking / Bank Transfer</option>
                  </SelectInput>
                </FieldWrapper>
                <Button type="submit" className="w-full" isLoading={recordPayment.isPending}>
                  Record Payment &amp; Issue Receipt
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader title="Digital Receipt Lookup" description="Verify or reprint any fee receipt by receipt number." />
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Input
                  value={receiptLookupInput}
                  onChange={(e) => setReceiptLookupInput(e.target.value)}
                  placeholder="Enter Receipt Number (e.g. RCPT-2026-0001)"
                />
                <Button
                  type="button"
                  variant="outline"
                  isLoading={receiptLookupLoading}
                  onClick={() => void handleLookupReceipt()}
                >
                  <Search className="h-4 w-4" /> Find
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </TabsRoot>

      {/* Bulk Parent Due Reminders & Auto-Call Modal */}
      <Modal
        open={bulkModalOpen}
        onOpenChange={setBulkModalOpen}
        title="Bulk Remind / Call All Due Parents"
        description={`Send due reminders and automated calls to all ${(defaulters.data ?? []).length} pending/overdue student ledgers.`}
      >
        <div className="space-y-4">
          {bulkErr ? <AlertBanner variant="error" message={bulkErr} /> : null}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-700">Select Communication Channels</p>
            <div className="grid grid-cols-2 gap-2">
              {CHANNEL_OPTIONS.map((ch) => {
                const checked = bulkChannels.includes(ch.key);
                return (
                  <label
                    key={ch.key}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      checked
                        ? 'border-teal-600 bg-teal-50 text-teal-950'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setBulkChannels((prev) =>
                          prev.includes(ch.key)
                            ? prev.filter((c) => c !== ch.key)
                            : [...prev, ch.key],
                        )
                      }
                      className="h-4 w-4 accent-teal-700"
                    />
                    {ch.label}
                  </label>
                );
              })}
            </div>
          </div>
          <FieldWrapper label="Message / Voice Script">
            <Textarea
              rows={3}
              value={bulkMessage}
              onChange={(e) => setBulkMessage(e.target.value)}
            />
          </FieldWrapper>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setBulkModalOpen(false)}>
              Cancel
            </Button>
            <Button isLoading={dispatchReminder.isPending} onClick={() => void handleBulkDispatch()}>
              <BellRing className="h-4 w-4" /> Dispatch Reminders &amp; Calls
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(receipt)} onOpenChange={(o) => !o && setReceipt(null)} title="Digital Fee Receipt">
        {receipt ? (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-teal-800">{receipt.receiptNumber}</span>
              <Badge tone="emerald">PAID</Badge>
            </div>
            <div className="space-y-1 text-xs text-slate-600">
              <p>Student: <strong className="text-slate-900">{receipt.studentName}</strong></p>
              <p>Amount: <strong className="text-slate-900">{formatCurrencyMinor(receipt.amountMinorUnits)}</strong></p>
              <p>Method: <strong className="text-slate-900 uppercase">{receipt.paymentMethod}</strong></p>
              <p>Date: {formatDateShort(receipt.paidAt)}</p>
            </div>
            <Button variant="outline" className="w-full" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print / Save PDF Receipt
            </Button>
          </div>
        ) : null}
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={deleteTarget?.kind === 'structure' ? 'Delete Fee Structure' : 'Delete Unpaid Fee Ledger'}
        itemName={deleteTarget?.label ?? ''}
        error={deleteErr}
        isLoading={deleteStructure.isPending || deleteLedger.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
