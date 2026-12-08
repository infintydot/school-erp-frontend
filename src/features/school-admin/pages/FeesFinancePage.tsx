import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MessageSquare, PhoneCall, Printer, Receipt, Search, Wallet } from 'lucide-react';
import { useTenant } from '@/app/providers/TenantContext';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '@/shared/components/ui/Primitives';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import {
  useAcademicYears,
  useAssignFeeLedger,
  useClasses,
  useCreateFeeStructure,
  useDispatchDueReminder,
  useFeeDefaulters,
  useFeeStructures,
  useFeesOverview,
  useRecordOfflinePayment,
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

export function FeesFinancePage() {
  const { toast } = useToast();
  const { hasFeature } = useTenant();

  const overview = useFeesOverview();
  const structures = useFeeStructures();
  const defaulters = useFeeDefaulters();
  const years = useAcademicYears();
  const classes = useClasses();

  const createStructure = useCreateFeeStructure();
  const assignLedger = useAssignFeeLedger();
  const recordPayment = useRecordOfflinePayment();
  const dispatchReminder = useDispatchDueReminder();

  const [activeTab, setActiveTab] = useState<'defaulters' | 'structures' | 'offline'>('defaulters');
  const [structErr, setStructErr] = useState<string | null>(null);
  const [assignErr, setAssignErr] = useState<string | null>(null);
  const [payErr, setPayErr] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<DigitalReceiptDTO | null>(null);
  const [receiptLookupInput, setReceiptLookupInput] = useState('');
  const [receiptLookupLoading, setReceiptLookupLoading] = useState(false);

  const structForm = useForm<CreateFeeStructureInput>({
    resolver: zodResolver(createFeeStructureSchema),
    defaultValues: {
      academicYearId: '',
      category: 'term',
      name: '',
      amountMinorUnits: 1500000,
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
    defaultValues: { ledgerId: '', amountMinorUnits: 1500000, paymentMethod: 'cash' },
  });

  const onCreateStructure = async (vals: CreateFeeStructureInput) => {
    setStructErr(null);
    try {
      await createStructure.mutateAsync(vals);
      toast({ title: 'Fee Structure Saved', description: vals.name, variant: 'success' });
      structForm.reset({ ...vals, name: '' });
    } catch (err) {
      setStructErr(applyApiErrorsToForm(err, structForm.setError));
    }
  };

  const onAssignLedger = async (vals: AssignFeeLedgerInput) => {
    setAssignErr(null);
    try {
      await assignLedger.mutateAsync(vals);
      toast({ title: 'Fees Assigned', description: 'Ledgers generated cleanly.', variant: 'success' });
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
      toast({
        title: 'Payment Recorded',
        description: `Receipt ${rec.receiptNumber} issued.`,
        variant: 'success',
      });
      payForm.reset();
    } catch (err) {
      setPayErr(applyApiErrorsToForm(err, payForm.setError));
    }
  };

  const handlePrefillOfflinePayment = (d: FeeDefaulterItem) => {
    payForm.reset({
      ledgerId: d.ledgerId,
      amountMinorUnits: d.dueAmountMinorUnits,
      paymentMethod: 'cash',
    });
    setPayErr(null);
    setActiveTab('offline');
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
        title="Fee Management & Auto Reminders"
        subtitle="Admin-exclusive finance workspace: fee structures, offline reconciliation, receipts, and IVR/WhatsApp follow-ups."
        badge={<Badge tone="teal">Admin Exclusive</Badge>}
      />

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
              label="Overdue Defaulters"
              value={overview.data?.defaulterCount ?? defaulters.data?.length ?? 0}
              subtext="Eligible for IVR & WhatsApp"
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
          <TabsTrigger value="defaulters">Defaulters &amp; IVR/WhatsApp</TabsTrigger>
          <TabsTrigger value="structures">Structures &amp; Assignment</TabsTrigger>
          <TabsTrigger value="offline">Offline Receipting</TabsTrigger>
        </TabsList>

        <TabsContent value="defaulters">
          <Card>
            <CardHeader
              title="Overdue Fee Defaulters & Auto Follow-Up"
              description="Dispatch automated IVR voice calls or WhatsApp UPI payment reminders (TODO: wire backend reminder dispatch endpoint)."
            />
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Student &amp; Parent</th>
                      <th className="px-5 py-3">Due Amount</th>
                      <th className="px-5 py-3">Due Date</th>
                      <th className="px-5 py-3">Reminder Status</th>
                      <th className="px-5 py-3 text-right">Follow-Up</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(defaulters.data ?? []).map((d) => (
                      <tr key={d.ledgerId}>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900">{d.studentName}</p>
                          <p className="text-xs text-slate-500">
                            {d.parentName ?? 'Parent'} • {d.parentPhone ?? 'No phone'}
                          </p>
                        </td>
                        <td className="px-5 py-3 font-mono font-semibold text-rose-700">
                          {formatCurrencyMinor(d.dueAmountMinorUnits)}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600">{formatDateShort(d.dueDate)}</td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap gap-1">
                            <Badge tone={d.ivrStatus === 'queued' ? 'teal' : 'slate'}>
                              IVR: {d.ivrStatus ?? 'pending'}
                            </Badge>
                            <Badge tone={d.whatsappStatus === 'delivered' ? 'emerald' : 'slate'}>
                              WA: {d.whatsappStatus ?? 'pending'}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex gap-1.5">
                            {hasFeature('ivr_calls') ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  void dispatchReminder.mutateAsync({ ledgerId: d.ledgerId, channel: 'ivr' });
                                  toast({ title: 'IVR Call Queued', description: d.studentName, variant: 'info' });
                                }}
                              >
                                <PhoneCall className="h-3.5 w-3.5" /> IVR
                              </Button>
                            ) : null}
                            {hasFeature('whatsapp_alerts') ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => {
                                  void dispatchReminder.mutateAsync({ ledgerId: d.ledgerId, channel: 'whatsapp' });
                                  toast({ title: 'WhatsApp Pay Link Sent', description: d.studentName, variant: 'success' });
                                }}
                              >
                                <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
                              </Button>
                            ) : null}
                            <Button
                              size="sm"
                              onClick={() => handlePrefillOfflinePayment(d)}
                            >
                              Collect Fee
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="structures" className="grid gap-6 lg:grid-cols-12">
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
                      <option value="previous_due">Previous Due</option>
                    </SelectInput>
                  </FieldWrapper>
                  <FieldWrapper label="Due Date" required error={structForm.formState.errors.dueDate?.message}>
                    <Input type="date" {...structForm.register('dueDate')} />
                  </FieldWrapper>
                </div>
                <FieldWrapper label="Fee Name" required error={structForm.formState.errors.name?.message}>
                  <Input placeholder="Term 1 Tuition Fee" {...structForm.register('name')} />
                </FieldWrapper>
                <FieldWrapper label="Amount (Paise)" required error={structForm.formState.errors.amountMinorUnits?.message}>
                  <Input type="number" {...structForm.register('amountMinorUnits', { valueAsNumber: true })} />
                </FieldWrapper>
                <Button type="submit" className="w-full" isLoading={createStructure.isPending}>
                  Save Fee Structure
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader title="Bulk Assign Fee Ledger" description="Assign a fee structure to an entire class or student." />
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
                <FieldWrapper label="Or Specific Student UUID">
                  <Input placeholder="Optional student UUID" {...assignForm.register('studentId')} />
                </FieldWrapper>
                <Button type="submit" className="w-full" isLoading={assignLedger.isPending}>
                  Assign Fee Ledger
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="offline" className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader title="Record Offline Cash / Cheque Payment" description="Auto-generates an immutable digital receipt." />
            <CardContent>
              <form onSubmit={payForm.handleSubmit(onOfflinePayment)} className="space-y-3" noValidate>
                {payErr ? <AlertBanner variant="error" message={payErr} /> : null}
                <FieldWrapper label="Fee Ledger" required error={payForm.formState.errors.ledgerId?.message}>
                  {(defaulters.data ?? []).length > 0 ? (
                    <SelectInput {...payForm.register('ledgerId')}>
                      <option value="">Select overdue ledger or enter below</option>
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
                <FieldWrapper label="Amount (Paise)" required error={payForm.formState.errors.amountMinorUnits?.message}>
                  <Input type="number" {...payForm.register('amountMinorUnits', { valueAsNumber: true })} />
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
    </div>
  );
}
