import { useState } from 'react';
import { CreditCard, Printer, Receipt, Wallet } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import type { DigitalReceiptDTO } from '@/features/school-admin/types/schoolAdminTypes';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { ChildSwitcher } from '../components/ChildSwitcher';
import { useChildFees, useParentCheckout } from '../hooks/useParent';
import { useSelectedChild } from '../hooks/useSelectedChild';
import { parentCheckoutSchema } from '../schemas/parentSchemas';
import { parentService } from '../services/parentService';
import type { ChildFeeLedgerItem } from '../types/parentTypes';

export function ParentFeesPage() {
  const { toast } = useToast();
  const { childrenList, selectedChildId, setSelectedChildId } = useSelectedChild();
  const fees = useChildFees(selectedChildId);
  const checkout = useParentCheckout(selectedChildId);

  const [payTarget, setPayTarget] = useState<ChildFeeLedgerItem | null>(null);
  const [payMethod, setPayMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [payErr, setPayErr] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<DigitalReceiptDTO | null>(null);

  const handlePayNow = async () => {
    if (!payTarget) return;
    setPayErr(null);
    const dueMinor = Math.max(0, payTarget.amountMinorUnits - payTarget.paidMinorUnits);
    const parsed = parentCheckoutSchema.safeParse({
      ledgerId: payTarget.ledgerId,
      amountMinorUnits: dueMinor,
      paymentMethod: payMethod,
    });
    if (!parsed.success) {
      setPayErr(parsed.error.issues[0]?.message ?? 'Invalid payment details');
      return;
    }

    try {
      const res = await checkout.mutateAsync(parsed.data);
      toast({
        title: 'Payment Initiated',
        description: res.receiptNumber
          ? `Paid! Receipt ${res.receiptNumber} is ready.`
          : `Order ${res.gatewayOrderId ?? 'created'} via ${payMethod.toUpperCase()}.`,
        variant: 'success',
      });
      setPayTarget(null);
      if (res.receiptNumber) {
        const rec = await parentService.getReceipt(res.receiptNumber);
        setReceipt(rec);
      }
    } catch (err) {
      setPayErr(getSafeErrorMessage(err));
    }
  };

  const openReceipt = async (receiptNumber: string) => {
    try {
      const rec = await parentService.getReceipt(receiptNumber);
      setReceipt(rec);
    } catch (err) {
      toast({ title: 'Receipt unavailable', description: getSafeErrorMessage(err), variant: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Tracker & Online UPI/Card Pay"
        subtitle="Transparent paid history, remaining academic year dues, and instant digital PDF receipts."
        actions={
          <ChildSwitcher
            childrenList={childrenList}
            selectedId={selectedChildId}
            onSelect={setSelectedChildId}
          />
        }
      />

      {fees.error ? <AlertBanner variant="error" message={getSafeErrorMessage(fees.error)} /> : null}

      <div className="grid gap-4 sm:grid-cols-3">
        {fees.isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <SkeletonBlock key={i} className="h-24" />)
        ) : (
          <>
            <StatCard
              label="Total Paid This Year"
              value={formatCurrencyMinor(fees.data?.totalPaidMinor ?? 0)}
              icon={<Receipt className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              label="Next Scheduled Fee"
              value={formatCurrencyMinor(fees.data?.nextDueMinor ?? 0)}
              subtext={
                fees.data?.nextDueDate ? `Due ${formatDateShort(fees.data.nextDueDate)}` : 'No upcoming due'
              }
              icon={<CreditCard className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label="Remaining Year Total Due"
              value={formatCurrencyMinor(fees.data?.remainingYearDueMinor ?? 0)}
              icon={<Wallet className="h-5 w-5" />}
              tone="rose"
            />
          </>
        )}
      </div>

      <Card>
        <CardHeader title="Fee Ledgers & Digital Receipts" />
        <CardContent className="divide-y divide-slate-100 p-0">
          {(fees.data?.ledgers ?? []).length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">No fee ledgers assigned yet.</p>
          ) : (
            (fees.data?.ledgers ?? []).map((l) => {
              const remaining = Math.max(0, l.amountMinorUnits - l.paidMinorUnits);
              return (
                <div key={l.ledgerId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{l.title}</p>
                      <Badge
                        tone={
                          l.status === 'paid'
                            ? 'emerald'
                            : l.status === 'overdue'
                              ? 'rose'
                              : 'amber'
                        }
                      >
                        {l.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      Category: <span className="capitalize">{l.category}</span> • Due:{' '}
                      {formatDateShort(l.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {remaining > 0
                        ? formatCurrencyMinor(remaining)
                        : formatCurrencyMinor(l.amountMinorUnits)}
                    </span>
                    {l.status !== 'paid' && remaining > 0 ? (
                      <Button size="sm" onClick={() => { setPayTarget(l); setPayErr(null); }}>
                        Pay Now (UPI/Card)
                      </Button>
                    ) : l.receiptNumber ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void openReceipt(l.receiptNumber!)}
                      >
                        <Printer className="h-3.5 w-3.5" /> Receipt
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(payTarget)}
        onOpenChange={(o) => !o && setPayTarget(null)}
        title={`Pay Online — ${payTarget?.title ?? ''}`}
      >
        <div className="space-y-4">
          {payErr ? <AlertBanner variant="error" message={payErr} /> : null}
          <div className="rounded-xl bg-teal-50/70 p-4 text-center">
            <p className="text-xs font-medium text-teal-800">Payable Amount</p>
            <p className="mt-1 font-mono text-2xl font-bold text-teal-950">
              {payTarget
                ? formatCurrencyMinor(Math.max(0, payTarget.amountMinorUnits - payTarget.paidMinorUnits))
                : '₹0.00'}
            </p>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Payment Method</label>
            <SelectInput
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as 'upi' | 'card' | 'netbanking')}
            >
              <option value="upi">UPI (GPay / PhonePe / BHIM)</option>
              <option value="card">Debit / Credit Card</option>
              <option value="netbanking">NetBanking</option>
            </SelectInput>
          </div>
          <Button className="w-full" onClick={() => void handlePayNow()} isLoading={checkout.isPending}>
            Proceed to Secure Checkout
          </Button>
        </div>
      </Modal>

      <Modal open={Boolean(receipt)} onOpenChange={(o) => !o && setReceipt(null)} title="Official Fee Receipt">
        {receipt ? (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-teal-800">{receipt.receiptNumber}</span>
              <Badge tone="emerald">PAID</Badge>
            </div>
            <p className="text-xs text-slate-600">
              Student: <strong className="text-slate-900">{receipt.studentName}</strong>
            </p>
            <p className="text-xs text-slate-600">
              Amount: <strong className="text-slate-900">{formatCurrencyMinor(receipt.amountMinorUnits)}</strong>
            </p>
            <p className="text-xs text-slate-600">
              Date: {formatDateShort(receipt.paidAt)}
            </p>
            <Button variant="outline" className="w-full" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print / Save PDF
            </Button>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
