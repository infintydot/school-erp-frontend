import { useState, type FormEvent } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { useApplyLeave, useDeleteLeave, useMyLeaveBalance, useMyLeaves } from '@/features/school-admin/hooks/useSchoolAdmin';
import type { HrLeaveInput } from '@/features/school-admin/schemas/schoolAdminSchemas';
import type { HrLeaveItem } from '@/features/school-admin/types/schoolAdminTypes';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input } from '@/shared/components/ui/FormControls';
import { Chip, Choice, EmptyLine, Note, Panel, RemoveButton, RemoveDialog, Split, type ChipTone } from '@/shared/components/ui/Kit';
import { formatDay } from '@/shared/lib/formatters';
import { plural, todayIso } from '@/shared/lib/labels';

const TYPES = [
  { value: 'casual', label: 'Casual' },
  { value: 'sick', label: 'Sick' },
  { value: 'earned', label: 'Earned' },
  { value: 'lop', label: 'Unpaid' },
] as const;
const STATUS: Record<HrLeaveItem['status'], { label: string; tone: ChipTone }> = {
  pending: { label: 'Waiting', tone: 'amber' },
  approved: { label: 'Approved', tone: 'blue' },
  rejected: { label: 'Rejected', tone: 'grey' },
};
const daysOf = (l: HrLeaveItem) => (l.startDate === l.endDate ? formatDay(l.startDate) : `${formatDay(l.startDate)} to ${formatDay(l.endDate)}`);

export function MyLeavesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const staffId = user?.staffId ?? '';
  const leaves = useMyLeaves(Boolean(staffId));
  const balance = useMyLeaveBalance(new Date().getFullYear(), Boolean(staffId));
  const apply = useApplyLeave();
  const withdraw = useDeleteLeave();
  const [type, setType] = useState<HrLeaveInput['leaveType']>('casual');
  const [from, setFrom] = useState(todayIso);
  const [to, setTo] = useState(todayIso);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<HrLeaveItem | null>(null);
  const b = balance.data;
  const left = [
    { label: 'casual left', value: b ? Math.max(0, b.casualQuota - b.casualUsed) : null },
    { label: 'sick left', value: b ? Math.max(0, b.sickQuota - b.sickUsed) : null },
    { label: 'earned left', value: b ? Math.max(0, b.earnedQuota - b.earnedUsed) : null },
  ];

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!from || !to) return setError('Choose the dates.');
    if (to < from) return setError('The last day is before the first day.');
    if (reason.trim().length < 3) return setError('Write a short reason.');
    try {
      await apply.mutateAsync({ staffId, leaveType: type, startDate: from, endDate: to, reason: reason.trim() });
      toast({ title: 'Request sent to the school office', variant: 'success' });
      setReason('');
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="My leaves" />
      {!staffId ? (
        <Note tone="amber">Your login is not connected to a staff record yet. Ask the school office to connect it, then you can ask for leave.</Note>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 sm:max-w-xl sm:gap-3">
            {left.map((item) => (
              <div key={item.label} className="rounded-[14px] border border-hairline bg-white px-4 py-3">
                <p className="font-display text-2xl font-bold">{item.value ?? '–'}</p>
                <p className="text-[13px] text-slate-600">{item.label}</p>
              </div>
            ))}
          </div>
          {b && b.lopDays > 0 ? <p className="text-sm text-slate-600">{plural(b.lopDays, 'unpaid day')} this year.</p> : null}
          <Split even>
            <Panel title="Ask for leave">
              <form onSubmit={(event) => void send(event)} className="space-y-3.5">
                <Choice label="Type" grow options={TYPES} value={type} onChange={setType} />
                <div className="grid grid-cols-2 gap-3">
                  <FieldWrapper label="From" htmlFor="lv-from" required>
                    <Input
                      id="lv-from"
                      type="date"
                      className="h-12"
                      value={from}
                      onChange={(e) => {
                        setFrom(e.target.value);
                        if (to < e.target.value) setTo(e.target.value);
                      }}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="To" htmlFor="lv-to" required>
                    <Input id="lv-to" type="date" className="h-12" min={from} value={to} onChange={(e) => setTo(e.target.value)} />
                  </FieldWrapper>
                </div>
                <FieldWrapper label="Reason" htmlFor="lv-reason" required>
                  <Input id="lv-reason" className="h-12" value={reason} placeholder="Family function" onChange={(e) => setReason(e.target.value)} />
                </FieldWrapper>
                {error ? <AlertBanner variant="error" message={error} /> : null}
                <Button type="submit" size="lg" className="h-12 w-full text-base" isLoading={apply.isPending}>
                  Send request
                </Button>
              </form>
            </Panel>
            <Panel flush title="Your requests">
              {leaves.error ? (
                <div className="p-5">
                  <AlertBanner variant="error" message={getSafeErrorMessage(leaves.error)} />
                </div>
              ) : null}
              {leaves.isLoading ? <SkeletonBlock className="m-5 h-24" /> : null}
              {leaves.data?.length === 0 ? <EmptyLine>You have not asked for leave yet.</EmptyLine> : null}
              {(leaves.data ?? []).map((l) => (
                <div key={l.id} className="flex items-center gap-3 border-t border-hairline px-5 py-3 sm:px-6">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{daysOf(l)}</p>
                    <p className="text-slate-600">
                      {TYPES.find((t) => t.value === l.leaveType)?.label ?? l.leaveType}
                      {l.daysCount ? `, ${plural(l.daysCount, 'day')}` : ''}
                      {l.reason ? `. ${l.reason}` : ''}
                    </p>
                  </div>
                  <Chip tone={STATUS[l.status].tone}>{STATUS[l.status].label}</Chip>
                  {l.status === 'pending' ? (
                    <RemoveButton label={`Take back the request for ${daysOf(l)}`} onClick={() => setRemoving(l)}>
                      Take back
                    </RemoveButton>
                  ) : null}
                </div>
              ))}
            </Panel>
          </Split>
        </>
      )}
      {removing ? (
        <RemoveDialog title="Take back this request" name={daysOf(removing)} onClose={() => setRemoving(null)} onRemove={() => withdraw.mutateAsync(removing.id)} />
      ) : null}
    </div>
  );
}
