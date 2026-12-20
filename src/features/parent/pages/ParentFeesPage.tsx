import { useState } from 'react';
import { Download } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useTenant } from '@/app/providers/TenantContext';
import { useToast } from '@/app/providers/ToastContext';
import type { DigitalReceiptDTO } from '@/features/school-admin/types/schoolAdminTypes';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Choice, Fact, Meter, Note, Panel, Split } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { plainLabel, todayIso } from '@/shared/lib/labels';
import { ChildSwitcher } from '../components/ChildSwitcher';
import { useChildFees, useParentCheckout } from '../hooks/useParent';
import { useSelectedChild } from '../hooks/useSelectedChild';
import type { ParentCheckoutInput } from '../schemas/parentSchemas';
import { parentService } from '../services/parentService';
import type { ChildFeeLedgerItem } from '../types/parentTypes';

const METHODS = [
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Card' },
  { value: 'netbanking', label: 'Net banking' },
] as const;
const leftOf = (fee: ChildFeeLedgerItem) => Math.max(0, fee.amountMinorUnits - fee.paidMinorUnits);
const isLate = (fee: ChildFeeLedgerItem) => fee.dueDate.slice(0, 10) < todayIso();

export function ParentFeesPage() {
  const { toast } = useToast();
  const { tenantInfo } = useTenant();
  const { childrenList, selectedChildId, setSelectedChildId } = useSelectedChild();
  const fees = useChildFees(selectedChildId);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<DigitalReceiptDTO | null>(null);

  const all = fees.data?.ledgers ?? [];
  const open = all.filter((f) => f.status !== 'paid' && leftOf(f) > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const paid = all.filter((f) => f.status === 'paid' || leftOf(f) === 0).sort((a, b) => b.dueDate.localeCompare(a.dueDate));
  const picked = open.find((f) => f.ledgerId === pickedId) ?? open[0];
  const paidTotal = fees.data?.totalPaidMinor ?? 0;
  const yearTotal = paidTotal + (fees.data?.remainingYearDueMinor ?? 0);

  const openReceipt = async (receiptNumber: string) => {
    try {
      setReceipt(await parentService.getReceipt(receiptNumber));
    } catch (err) {
      toast({ title: 'Could not open the receipt', description: getSafeErrorMessage(err), variant: 'error' });
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4 text-[15px]">
      <PageHeader title="Fees" />
      <ChildSwitcher
        childrenList={childrenList}
        selectedId={selectedChildId}
        onSelect={(id) => {
          setPickedId(null);
          setSelectedChildId(id);
        }}
      />
      {fees.error ? <AlertBanner variant="error" message={getSafeErrorMessage(fees.error)} /> : null}
      {fees.isLoading ? <SkeletonBlock className="h-80 rounded-[18px]" /> : null}
      {fees.data ? (
        <Split even>
          <div className="min-w-0 space-y-4">
            {picked ? (
              <PayCard key={picked.ledgerId} fee={picked} childId={selectedChildId} />
            ) : (
              <div className="rounded-[18px] bg-brand-50 p-5 text-base font-semibold text-brand-900">{all.length === 0 ? 'No fees yet.' : 'All fees are paid. Thank you!'}</div>
            )}
            {open.length > 1 ? (
              <Panel flush title="Also to pay">
                {open
                  .filter((f) => f !== picked)
                  .map((f) => (
                    <div key={f.ledgerId} className="flex min-h-16 items-center justify-between gap-3 border-t border-hairline px-5 py-2.5 sm:px-6">
                      <div>
                        <p className="font-semibold">{f.title}</p>
                        <p className={isLate(f) ? 'text-amber-800' : 'text-slate-600'}>
                          {formatCurrencyMinor(leftOf(f))}, {isLate(f) ? 'was due' : 'due'} {formatDateShort(f.dueDate)}
                        </p>
                      </div>
                      <Button size="lg" variant="outline" aria-label={`Pay ${f.title}`} onClick={() => setPickedId(f.ledgerId)}>
                        Pay
                      </Button>
                    </div>
                  ))}
              </Panel>
            ) : null}
          </div>
          <div className="min-w-0 space-y-4">
            {yearTotal > 0 ? (
              <Panel>
                <div className="flex justify-between gap-3 text-[15px]">
                  <strong className="font-semibold">Paid this year</strong>
                  <span>
                    {formatCurrencyMinor(paidTotal)} of {formatCurrencyMinor(yearTotal)}
                  </span>
                </div>
                <Meter className="h-3" percent={(paidTotal / yearTotal) * 100} label={`${Math.round((paidTotal / yearTotal) * 100)} percent of the year is paid`} />
              </Panel>
            ) : null}
            {paid.length > 0 ? (
              <Panel flush title="Paid">
                {paid.map((f) => (
                  <div key={f.ledgerId} className="flex min-h-16 items-center justify-between gap-3 border-t border-hairline px-5 py-2.5 sm:px-6">
                    <div>
                      <p className="font-semibold">{f.title}</p>
                      <p className="text-slate-600">{formatCurrencyMinor(f.amountMinorUnits)}</p>
                    </div>
                    {f.receiptNumber ? (
                      <Button size="lg" variant="outline" aria-label={`Receipt for ${f.title}`} onClick={() => void openReceipt(f.receiptNumber!)}>
                        <Download className="size-4" /> Receipt
                      </Button>
                    ) : null}
                  </div>
                ))}
              </Panel>
            ) : null}
          </div>
        </Split>
      ) : null}

      <Modal open={receipt !== null} onOpenChange={(next) => !next && setReceipt(null)} title="Receipt">
        {receipt ? (
          <div className="space-y-4 text-sm">
            <div className="print-area space-y-2.5 rounded-xl bg-slate-100 p-5">
              <p className="font-display text-base font-bold">{tenantInfo?.name ?? 'School'}</p>
              <Fact label="Receipt">{receipt.receiptNumber}</Fact>
              <Fact label="Student">{receipt.studentName}</Fact>
              {receipt.categoryName ? <Fact label="For">{plainLabel(receipt.categoryName)}</Fact> : null}
              <Fact label="Paid on">{formatDateShort(receipt.paidAt)}</Fact>
              <Fact label="Paid by">{receipt.paymentMethod === 'upi' ? 'UPI' : plainLabel(receipt.paymentMethod)}</Fact>
              <div className="flex items-baseline justify-between border-t border-slate-300 pt-2.5">
                <strong className="font-semibold">Amount</strong>
                <span className="font-display text-2xl font-bold">{formatCurrencyMinor(receipt.amountMinorUnits)}</span>
              </div>
            </div>
            <Button size="lg" className="w-full" onClick={() => window.print()}>
              Print or save as PDF
            </Button>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function PayCard({ fee, childId }: { fee: ChildFeeLedgerItem; childId: string | null }) {
  const checkout = useParentCheckout(childId);
  const [method, setMethod] = useState<ParentCheckoutInput['paymentMethod']>('upi');
  const [error, setError] = useState<string | null>(null);
  const [notReady, setNotReady] = useState<string | null>(null);
  const amount = leftOf(fee);

  const pay = async () => {
    setError(null);
    setNotReady(null);
    try {
      const result = await checkout.mutateAsync({ ledgerId: fee.ledgerId, amountMinorUnits: amount, paymentMethod: method });
      if (result.paymentLink && /^https:\/\//.test(result.paymentLink)) return window.location.assign(result.paymentLink);
      // The server only made an order and kept a receipt number for it. Without a payment page, no money has moved.
      setNotReady(result.gatewayOrderId ?? '');
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <section className="space-y-4 rounded-[18px] bg-amber-100 p-[18px] text-amber-900">
      <div>
        <h2 className="font-sans text-[15px] font-medium">
          {fee.title}, {isLate(fee) ? 'was due' : 'due'} {formatDateShort(fee.dueDate)}
        </h2>
        <p className="font-display text-[34px] leading-tight font-bold">{formatCurrencyMinor(amount)}</p>
        {fee.paidMinorUnits > 0 ? <p>{formatCurrencyMinor(fee.paidMinorUnits)} is already paid.</p> : null}
      </div>
      {notReady === null ? (
        <>
          <div>
            <p className="mb-2 font-semibold">Pay with</p>
            <Choice label="Pay with" grow options={METHODS} value={method} onChange={setMethod} />
          </div>
          {error ? <AlertBanner variant="error" message={error} /> : null}
          <Button size="lg" className="h-[52px] w-full text-base" isLoading={checkout.isPending} onClick={() => void pay()}>
            Pay {formatCurrencyMinor(amount)}
          </Button>
        </>
      ) : (
        <Note className="bg-white text-slate-900">
          <strong className="font-semibold">Online payment is not ready at this school yet.</strong> No money was taken. Please pay at the school office
          {notReady ? ` and show this number: ${notReady}` : ''}.
        </Note>
      )}
    </section>
  );
}
