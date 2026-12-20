import { useState, type FormEvent } from 'react';
import { Banknote, CreditCard, FileText, Landmark, QrCode } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { formatCurrencyMinor } from '@/shared/lib/formatters';
import { useRecordOfflinePayment } from '../../hooks/useSchoolAdmin';
import type { OfflinePaymentValues } from '../../schemas/schoolAdminSchemas';
import type { DigitalReceiptDTO, FeeDefaulterItem } from '../../types/schoolAdminTypes';
import { plainClass } from './dues';

const METHODS: Array<{ value: OfflinePaymentValues['paymentMethod']; label: string; icon: typeof Banknote }> = [
  { value: 'cash', label: 'Cash', icon: Banknote },
  { value: 'upi', label: 'UPI', icon: QrCode },
  { value: 'cheque', label: 'Cheque', icon: FileText },
  { value: 'card', label: 'Card', icon: CreditCard },
  { value: 'netbanking', label: 'Bank transfer', icon: Landmark },
];

/** Records one payment for one fee. Use the ledger id as the key, so each fee starts fresh. */
export function CollectPanel({
  item,
  onReceipt,
  onDelete,
}: {
  item: FeeDefaulterItem;
  onReceipt: (receipt: DigitalReceiptDTO) => void;
  onDelete?: () => void;
}) {
  const record = useRecordOfflinePayment();
  const [amount, setAmount] = useState(String(item.dueAmountMinorUnits / 100));
  const [method, setMethod] = useState<OfflinePaymentValues['paymentMethod']>('cash');
  const [error, setError] = useState<string | null>(null);

  const rupees = Number(amount.replace(/[₹,\s]/g, ''));
  const valid = Number.isFinite(rupees) && rupees >= 1 && Math.round(rupees * 100) <= item.dueAmountMinorUnits;
  const problem = amount.trim() === '' || !(rupees >= 1) ? 'Enter an amount of ₹1 or more.' : valid ? null : 'This is more than the amount due.';
  const paid = item.amountPaidMinorUnits ?? 0;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (problem) {
      setError(problem);
      return;
    }
    try {
      onReceipt(await record.mutateAsync({ ledgerId: item.ledgerId, amountRupees: rupees, paymentMethod: method }));
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <Card className="min-w-0 p-5 text-sm tabular-nums sm:p-6">
      <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-[18px]" noValidate>
        <div>
          <h2 className="text-lg leading-snug font-semibold">Collect from {item.studentName}</h2>
          <p className="mt-0.5 text-slate-600">
            {plainClass(item.className)}
            {item.parentName ? `, parent ${item.parentName}` : ''}
          </p>
          {item.parentPhone ? (
            <a href={`tel:${item.parentPhone}`} className="font-semibold text-brand-700 hover:underline">
              {item.parentPhone}
            </a>
          ) : null}
        </div>
        <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 border-y border-hairline py-3.5 [&_dd]:text-right">
          <dt>{item.title ?? 'Fee'}</dt>
          <dd>{formatCurrencyMinor(item.amountDueMinorUnits ?? item.dueAmountMinorUnits + paid)}</dd>
          {paid > 0 ? (
            <>
              <dt>Already paid</dt>
              <dd>−{formatCurrencyMinor(paid)}</dd>
            </>
          ) : null}
          <dt className="font-semibold">Total due</dt>
          <dd className="font-semibold">{formatCurrencyMinor(item.dueAmountMinorUnits)}</dd>
        </dl>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="collect-amount" className="font-semibold">
            Amount received
          </label>
          <div className="flex h-[52px] items-center gap-1 rounded-[10px] border border-slate-400 bg-white px-3.5 font-display text-[22px] font-bold focus-within:border-brand-700 focus-within:ring-2 focus-within:ring-brand-700/20">
            <span aria-hidden="true">₹</span>
            <input
              id="collect-amount"
              inputMode="decimal"
              autoComplete="off"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              aria-describedby="collect-hint"
              className="w-full min-w-0 bg-transparent outline-none"
            />
          </div>
          <span id="collect-hint" className="text-[13px] text-slate-600">
            Enter less to record a part payment.
          </span>
        </div>
        <fieldset>
          <legend className="mb-1.5 font-semibold">Paid by</legend>
          <div className="flex flex-wrap gap-2">
            {METHODS.map(({ value, label, icon: Icon }) => (
              <label
                key={value}
                className="relative flex min-h-16 flex-[1_1_84px] cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border border-slate-300 bg-white text-[13px] font-semibold text-brand-700 has-checked:border-2 has-checked:border-brand-700 has-checked:bg-brand-50 has-focus-visible:ring-2 has-focus-visible:ring-brand-700/40"
              >
                <input
                  type="radio"
                  name="collect-method"
                  value={value}
                  checked={method === value}
                  onChange={() => setMethod(value)}
                  className="absolute opacity-0"
                />
                <Icon className="size-[18px]" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <Button type="submit" className="h-12 text-[15px]" isLoading={record.isPending}>
          {valid ? `Record ${formatCurrencyMinor(Math.round(rupees * 100))} and print receipt` : 'Record payment'}
        </Button>
        {onDelete && paid === 0 ? (
          <button type="button" onClick={onDelete} className="min-h-10 cursor-pointer font-semibold text-rose-600 hover:underline">
            Delete this fee
          </button>
        ) : null}
      </form>
    </Card>
  );
}
