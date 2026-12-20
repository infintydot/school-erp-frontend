import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Input } from '@/shared/components/ui/FormControls';
import { Chip, DataTable, EmptyLine, ListFoot, Meter, NameCell, Panel, RemoveButton, RemoveDialog, Row, Split, type ChipTone } from '@/shared/components/ui/Kit';
import { formatDay } from '@/shared/lib/formatters';
import { plainLabel } from '@/shared/lib/labels';
import { useDeleteLeave, useHrLeaveBalances, useHrLeaves, useStaffList } from '../../hooks/useSchoolAdmin';
import type { HrLeaveItem } from '../../types/schoolAdminTypes';

const PAGE_SIZE = 10;
const STATUS: Record<HrLeaveItem['status'], { label: string; tone: ChipTone }> = {
  pending: { label: 'Waiting', tone: 'amber' },
  approved: { label: 'Approved', tone: 'blue' },
  rejected: { label: 'Rejected', tone: 'grey' },
};
const days = (l: HrLeaveItem) => (l.startDate === l.endDate ? formatDay(l.startDate) : `${formatDay(l.startDate)} to ${formatDay(l.endDate)}`);
const kind = (type: string) => (type === 'lop' ? 'Unpaid' : plainLabel(type));

function Used({ used, of }: { used: number; of: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="w-16 whitespace-nowrap">
        {used} of {of}
      </span>
      <Meter className="h-2" percent={of > 0 ? (used / of) * 100 : 0} warn={of > 0 && used / of >= 0.9} label={`${used} of ${of} days used`} />
    </div>
  );
}

export function LeaveBalancesTab({ onAnswer }: { onAnswer: () => void }) {
  const staff = useStaffList();
  const leaves = useHrLeaves();
  const balances = useHrLeaveBalances();
  const deleteLeave = useDeleteLeave();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<{ leave: HrLeaveItem; name: string } | null>(null);

  const people = new Map((staff.data ?? []).map((s) => [s.id, s]));
  const text = search.trim().toLowerCase();
  const found = (balances.data ?? []).filter((b) => `${b.staffName} ${b.employeeCode}`.toLowerCase().includes(text));
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const start = current * PAGE_SIZE;
  const rows = found.slice(start, start + PAGE_SIZE);
  const picked = rows.find((b) => b.staffId === pickedId) ?? rows[0];
  const theirs = (leaves.data ?? []).filter((l) => l.staffId === picked?.staffId).sort((a, b) => b.startDate.localeCompare(a.startDate));

  if (balances.error) return <AlertBanner variant="error" message={getSafeErrorMessage(balances.error)} />;
  if (balances.isLoading) return <SkeletonBlock className="h-96" />;
  return (
    <Split className="lg:grid-cols-[minmax(0,2.2fr)_minmax(290px,1fr)]">
      <Panel
        flush
        title="Days used this year"
        action={
          <Input
            type="search"
            aria-label="Find staff"
            placeholder="Find staff"
            className="w-52"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        }
      >
        {rows.length === 0 ? (
          <EmptyLine>{text ? 'No one matches this search.' : 'No staff yet.'}</EmptyLine>
        ) : (
          <>
            <DataTable
              min={720}
              columns={[
                { label: 'Name', width: 28 },
                { label: 'Casual', width: 20 },
                { label: 'Sick', width: 20 },
                { label: 'Earned', width: 20 },
                { label: 'Unpaid', width: 12, align: 'right' },
              ]}
            >
              {rows.map((b) => (
                <Row key={b.staffId} selected={b.staffId === picked?.staffId}>
                  <NameCell
                    name={b.staffName}
                    detail={people.get(b.staffId)?.designation ?? b.employeeCode}
                    selected={b.staffId === picked?.staffId}
                    onSelect={() => {
                      setPickedId(b.staffId);
                      document.getElementById('leaves')?.scrollIntoView({ block: 'nearest' });
                    }}
                  />
                  <td>
                    <Used used={b.casualUsed} of={b.casualQuota} />
                  </td>
                  <td>
                    <Used used={b.sickUsed} of={b.sickQuota} />
                  </td>
                  <td>
                    <Used used={b.earnedUsed} of={b.earnedQuota} />
                  </td>
                  <td className={b.lopDays > 0 ? 'text-right font-semibold' : 'text-right'}>{b.lopDays}</td>
                </Row>
              ))}
            </DataTable>
            <ListFoot
              action={
                <>
                  {current > 0 ? (
                    <Button variant="outline" onClick={() => setPage(current - 1)}>
                      Back
                    </Button>
                  ) : null}
                  {current < pages - 1 ? (
                    <Button variant="outline" onClick={() => setPage(current + 1)}>
                      Next {Math.min(PAGE_SIZE, found.length - start - PAGE_SIZE)}
                    </Button>
                  ) : null}
                </>
              }
            >
              {start + 1} to {start + rows.length} of {found.length}
            </ListFoot>
          </>
        )}
      </Panel>
      {picked ? (
        <Panel flush id="leaves" title={picked.staffName} sub="Leave requests">
          {theirs.length === 0 ? <EmptyLine>No leave requests yet.</EmptyLine> : null}
          {theirs.map((l) => (
            <div key={l.id} className="border-t border-hairline px-5 py-3 sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{days(l)}</p>
                  <p className="text-slate-600">
                    {kind(l.leaveType)}
                    {l.reason ? `, ${l.reason}` : ''}
                  </p>
                </div>
                <Chip tone={STATUS[l.status].tone}>{STATUS[l.status].label}</Chip>
              </div>
              <div className="flex gap-4">
                {l.status === 'pending' ? (
                  <button type="button" onClick={onAnswer} className="min-h-10 cursor-pointer font-semibold text-brand-700 hover:underline">
                    Answer it
                  </button>
                ) : null}
                <RemoveButton label={`Delete leave of ${days(l)}`} onClick={() => setDeleting({ leave: l, name: picked.staffName })} />
              </div>
            </div>
          ))}
        </Panel>
      ) : null}
      {deleting ? (
        <RemoveDialog
          title="Delete leave"
          name={`${deleting.name}, ${days(deleting.leave)}`}
          onClose={() => setDeleting(null)}
          onRemove={() => deleteLeave.mutateAsync(deleting.leave.id)}
        />
      ) : null}
    </Split>
  );
}
