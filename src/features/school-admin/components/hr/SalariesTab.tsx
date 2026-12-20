import { useState, type FormEvent } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input } from '@/shared/components/ui/FormControls';
import { Chip, DataTable, EmptyLine, Fact, ListFoot, NameCell, Note, Panel, Row, Split } from '@/shared/components/ui/Kit';
import { formatCurrencyMinor } from '@/shared/lib/formatters';
import { plural } from '@/shared/lib/labels';
import { useSalaryStructures, useStaffList, useUpsertSalaryStructure } from '../../hooks/useSchoolAdmin';
import type { StaffMemberItem, StaffSalaryStructureItem } from '../../types/schoolAdminTypes';
import { StaffDocumentsModal } from '../StaffDocumentsModal';

const PAGE_SIZE = 10;
const gross = (s: StaffSalaryStructureItem) => s.basicMinorUnits + s.hraMinorUnits + s.allowancesMinorUnits;

export function SalariesTab({ staffId, onStaffId, canDelete }: { staffId: string; onStaffId: (id: string) => void; canDelete: boolean }) {
  const staff = useStaffList();
  const salaries = useSalaryStructures();
  const [docsStaff, setDocsStaff] = useState<StaffMemberItem | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);

  if (staff.isLoading || salaries.isLoading) return <SkeletonBlock className="h-96" />;
  const failed = staff.error ?? salaries.error;
  if (failed) return <AlertBanner variant="error" message={getSafeErrorMessage(failed)} />;

  const byStaff = new Map((salaries.data ?? []).map((s) => [s.staffId, s]));
  // People without a salary come first, because they cannot be paid.
  const people = [...(staff.data ?? [])].sort((a, b) => Number(byStaff.has(a.id)) - Number(byStaff.has(b.id)) || a.fullName.localeCompare(b.fullName));
  const missing = people.filter((s) => !byStaff.has(s.id)).length;
  const text = search.trim().toLowerCase();
  const found = people.filter((s) => `${s.fullName} ${s.employeeCode} ${s.designation}`.toLowerCase().includes(text));
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const start = current * PAGE_SIZE;
  const rows = found.slice(start, start + PAGE_SIZE);
  const picked = people.find((s) => s.id === staffId) ?? rows[0];
  const saved = picked ? byStaff.get(picked.id) : undefined;

  return (
    <Split className="lg:grid-cols-[minmax(0,1.7fr)_minmax(340px,1fr)]">
      <Panel flush>
        {missing > 0 ? (
          <div className="flex flex-wrap justify-between gap-x-4 bg-amber-100 px-5 py-4 text-amber-800 sm:px-6">
            <strong className="font-semibold">
              {missing === 1 ? '1 person has' : `${missing} people have`} no salary saved
            </strong>
            <span>They cannot get a payslip.</span>
          </div>
        ) : null}
        <div className="px-5 py-3.5 sm:px-6">
          <Input
            type="search"
            aria-label="Find staff"
            placeholder="Find staff"
            className="h-11 max-w-xs"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </div>
        {rows.length === 0 ? (
          <EmptyLine>{text ? 'No one matches this search.' : 'No staff yet.'}</EmptyLine>
        ) : (
          <>
            <DataTable
              min={580}
              columns={[
                { label: 'Name', width: 36 },
                { label: 'Monthly salary', width: 22, align: 'right' },
                { label: 'Bank account', width: 22 },
                { label: 'Documents', width: 20, align: 'right' },
              ]}
            >
              {rows.map((s) => {
                const salary = byStaff.get(s.id);
                const count = s.documentsCount ?? s.documents?.length ?? 0;
                return (
                  <Row key={s.id} selected={s.id === picked?.id}>
                    <NameCell
                      name={s.fullName}
                      detail={`${s.designation}, ${s.employeeCode}`}
                      selected={s.id === picked?.id}
                      onSelect={() => {
                        onStaffId(s.id);
                        document.getElementById('salary-form')?.scrollIntoView({ block: 'nearest' });
                      }}
                    />
                    <td className="text-right">{salary ? formatCurrencyMinor(gross(salary)) : <Chip tone="amber">Not saved</Chip>}</td>
                    <td className="pl-4!">{salary?.bankAccountNumber ? `Ends in ${salary.bankAccountNumber.slice(-4)}` : '–'}</td>
                    <td className="text-right">
                      <Button variant="outline" aria-label={`${count > 0 ? 'Open' : 'Add'} documents of ${s.fullName}`} onClick={() => setDocsStaff(s)}>
                        {count > 0 ? `Open ${count}` : 'Add'}
                      </Button>
                    </td>
                  </Row>
                );
              })}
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
              {start + 1} to {start + rows.length} of {plural(found.length, 'person', 'people')}
            </ListFoot>
          </>
        )}
      </Panel>
      {picked ? <SalaryForm key={`${picked.id}-${saved?.updatedAt ?? ''}`} person={picked} existing={saved} /> : null}
      <StaffDocumentsModal staff={docsStaff} onOpenChange={(open) => !open && setDocsStaff(null)} canManage canDelete={canDelete} />
    </Split>
  );
}

/** Use the staff id as the key, so each person starts with their own saved salary. */
function SalaryForm({ person, existing }: { person: StaffMemberItem; existing: StaffSalaryStructureItem | undefined }) {
  const { toast } = useToast();
  const upsert = useUpsertSalaryStructure();
  const rupees = (minor: number | undefined) => (minor ? String(minor / 100) : '');
  const [values, setValues] = useState({
    basic: rupees(existing?.basicMinorUnits),
    hra: rupees(existing?.hraMinorUnits),
    allowances: rupees(existing?.allowancesMinorUnits),
    pf: String(existing?.pfPercentage ?? 12),
    esi: String(existing?.esiPercentage ?? 0),
    tax: rupees(existing?.taxMinorUnits),
    account: existing?.bankAccountNumber ?? '',
    ifsc: existing?.bankIfsc ?? '',
    pan: existing?.panNumber ?? '',
  });
  const [error, setError] = useState<string | null>(null);
  const set = (key: keyof typeof values) => (event: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: event.target.value }));
  const num = (text: string) => Number(text) || 0;

  // The same sums as on the payslip, for a month without unpaid leave.
  const salary = Math.round((num(values.basic) + num(values.hra) + num(values.allowances)) * 100);
  const off = Math.round((salary * num(values.pf)) / 100) + Math.round((salary * num(values.esi)) / 100) + Math.round(num(values.tax) * 100);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (salary <= 0) return setError('Enter the basic salary.');
    try {
      await upsert.mutateAsync({
        staffId: person.id,
        payload: {
          basicRupees: num(values.basic),
          hraRupees: num(values.hra),
          allowancesRupees: num(values.allowances),
          pfPercentage: num(values.pf),
          esiPercentage: num(values.esi),
          taxRupees: num(values.tax),
          bankAccountNumber: values.account.trim() || undefined,
          bankIfsc: values.ifsc.trim().toUpperCase() || undefined,
          panNumber: values.pan.trim().toUpperCase() || undefined,
        },
      });
      toast({ title: `Salary saved for ${person.fullName}`, variant: 'success' });
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <Panel id="salary-form" title={person.fullName} sub={person.designation}>
      <form onSubmit={(event) => void save(event)} className="space-y-3.5">
        <div className="grid grid-cols-3 gap-3">
          <FieldWrapper label="Basic (₹)" htmlFor="sal-basic" required>
            <Input id="sal-basic" type="number" min={0} step="any" value={values.basic} onChange={set('basic')} />
          </FieldWrapper>
          <FieldWrapper label="Rent (₹)" htmlFor="sal-hra">
            <Input id="sal-hra" type="number" min={0} step="any" value={values.hra} onChange={set('hra')} />
          </FieldWrapper>
          <FieldWrapper label="Extra (₹)" htmlFor="sal-extra">
            <Input id="sal-extra" type="number" min={0} step="any" value={values.allowances} onChange={set('allowances')} />
          </FieldWrapper>
          <FieldWrapper label="PF %" htmlFor="sal-pf">
            <Input id="sal-pf" type="number" min={0} max={25} step="any" value={values.pf} onChange={set('pf')} />
          </FieldWrapper>
          <FieldWrapper label="ESI %" htmlFor="sal-esi">
            <Input id="sal-esi" type="number" min={0} max={10} step="any" value={values.esi} onChange={set('esi')} />
          </FieldWrapper>
          <FieldWrapper label="Tax (₹)" htmlFor="sal-tax">
            <Input id="sal-tax" type="number" min={0} step="any" value={values.tax} onChange={set('tax')} />
          </FieldWrapper>
        </div>
        <Note className="space-y-1">
          <Fact label="Monthly salary">{formatCurrencyMinor(salary)}</Fact>
          <Fact label="PF, ESI and tax">−{formatCurrencyMinor(off)}</Fact>
          <div className="mt-2 flex items-baseline justify-between border-t border-slate-300 pt-2 text-slate-900">
            <strong className="font-semibold">Take home</strong>
            <span className="font-display text-2xl font-bold">{formatCurrencyMinor(Math.max(0, salary - off))}</span>
          </div>
        </Note>
        <FieldWrapper label="Account number" htmlFor="sal-account">
          <Input id="sal-account" autoComplete="off" value={values.account} onChange={set('account')} />
        </FieldWrapper>
        <div className="grid grid-cols-2 gap-3">
          <FieldWrapper label="IFSC code" htmlFor="sal-ifsc">
            <Input id="sal-ifsc" className="uppercase" value={values.ifsc} onChange={set('ifsc')} />
          </FieldWrapper>
          <FieldWrapper label="PAN" htmlFor="sal-pan">
            <Input id="sal-pan" className="uppercase" value={values.pan} onChange={set('pan')} />
          </FieldWrapper>
        </div>
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <Button type="submit" size="lg" className="w-full" isLoading={upsert.isPending}>
          Save salary
        </Button>
      </form>
    </Panel>
  );
}
