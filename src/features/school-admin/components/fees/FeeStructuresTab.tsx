import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Choice, DataTable, EmptyLine, Figure, ListFoot, NameCell, Note, Panel, RemoveButton, RemoveDialog, Row, Split } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { classLabel, plainLabel, plural, todayIso } from '@/shared/lib/labels';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import {
  useAcademicYears,
  useAssignFeeLedger,
  useClasses,
  useCreateFeeStructure,
  useDeleteFeeStructure,
  useFeeStructures,
} from '../../hooks/useSchoolAdmin';
import { createFeeStructureSchema, type CreateFeeStructureInput } from '../../schemas/schoolAdminSchemas';
import type { FeeStructureItem, StudentDirectoryItem } from '../../types/schoolAdminTypes';
import { StudentPicker } from '../people/StudentPicker';

const CATEGORIES = ['term', 'admission', 'uniform', 'book', 'transport', 'previous_due', 'other'] as const;

export function FeeStructuresTab({
  canDeleteFeeRecords,
  adding,
  onAdding,
}: {
  canDeleteFeeRecords: boolean;
  adding: boolean;
  onAdding: (open: boolean) => void;
}) {
  const structures = useFeeStructures();
  const years = useAcademicYears();
  const deleteStructure = useDeleteFeeStructure();
  const [yearId, setYearId] = useState<string | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<FeeStructureItem | null>(null);

  const year = yearId ?? years.data?.find((y) => y.isCurrent)?.id ?? '';
  const rows = (structures.data ?? []).filter((s) => !year || s.academicYearId === year);
  const picked = rows.find((s) => s.id === pickedId) ?? rows[0];

  return (
    <>
      {structures.error ? <AlertBanner variant="error" message={getSafeErrorMessage(structures.error)} /> : null}
      {structures.isLoading ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <Split>
          <Panel
            flush
            title="Fee structures"
            action={
              <div className="w-36">
                <SelectInput aria-label="Academic year" value={year} onChange={(e) => setYearId(e.target.value)}>
                  <option value="">All years</option>
                  {(years.data ?? []).map((y) => (
                    <option key={y.id} value={y.id}>
                      {y.name}
                    </option>
                  ))}
                </SelectInput>
              </div>
            }
          >
            {rows.length === 0 ? (
              <EmptyLine>No fees here yet. Add one, then give it to students.</EmptyLine>
            ) : (
              <>
                <DataTable
                  columns={[
                    { label: 'Fee', width: 40 },
                    { label: 'Type', width: 18 },
                    { label: 'Due', width: 18 },
                    { label: 'Amount', width: 24, align: 'right' },
                  ]}
                >
                  {rows.map((s) => (
                    <Row key={s.id} selected={s.id === picked?.id}>
                      <NameCell
                        name={s.name}
                        selected={s.id === picked?.id}
                        onSelect={() => {
                          setPickedId(s.id);
                          document.getElementById('give-fee')?.scrollIntoView({ block: 'nearest' });
                        }}
                      />
                      <td>{plainLabel(s.category)}</td>
                      <td>{formatDateShort(s.dueDate)}</td>
                      <td className="text-right font-semibold">{formatCurrencyMinor(s.amountMinorUnits)}</td>
                    </Row>
                  ))}
                </DataTable>
                <ListFoot>{plural(rows.length, 'fee')}</ListFoot>
              </>
            )}
          </Panel>
          {picked ? (
            <GiveFee key={picked.id} fee={picked} onDelete={canDeleteFeeRecords ? () => setDeleting(picked) : undefined} />
          ) : (
            <Button size="lg" onClick={() => onAdding(true)}>
              <Plus className="size-[18px]" /> New fee structure
            </Button>
          )}
        </Split>
      )}

      <Modal open={adding} onOpenChange={onAdding} title="New fee structure">
        {adding ? (
          <NewFeeForm
            onSaved={(feeYear) => {
              setYearId(feeYear);
              onAdding(false);
            }}
          />
        ) : null}
      </Modal>
      {deleting ? (
        <RemoveDialog title="Delete fee structure" name={deleting.name} onClose={() => setDeleting(null)} onRemove={() => deleteStructure.mutateAsync(deleting.id)} />
      ) : null}
    </>
  );
}

function GiveFee({ fee, onDelete }: { fee: FeeStructureItem; onDelete?: () => void }) {
  const { toast } = useToast();
  const classes = useClasses();
  const assign = useAssignFeeLedger();
  const [to, setTo] = useState<'classes' | 'student'>('classes');
  const [classIds, setClassIds] = useState<string[]>([]);
  const [student, setStudent] = useState<StudentDirectoryItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const options = (classes.data ?? []).filter((c) => c.academicYearId === fee.academicYearId);

  const give = async () => {
    setError(null);
    setBusy(true);
    const failed: string[] = [];
    let reason = '';
    if (to === 'student' && student) {
      try {
        await assign.mutateAsync({ feeStructureId: fee.id, classId: '', studentId: student.id });
      } catch (err) {
        failed.push(student.id);
        reason = getSafeErrorMessage(err);
      }
    } else {
      // One class at a time, so a class that fails does not stop the others.
      for (const classId of classIds) {
        try {
          await assign.mutateAsync({ feeStructureId: fee.id, classId, studentId: '' });
        } catch (err) {
          failed.push(classId);
          reason = getSafeErrorMessage(err);
        }
      }
    }
    setBusy(false);
    if (failed.length > 0) {
      const names = options.filter((c) => failed.includes(c.id)).map(classLabel);
      setError(names.length > 0 ? `Not given to ${names.join(', ')}. ${reason}` : reason);
      setClassIds((ids) => ids.filter((id) => failed.includes(id)));
      return;
    }
    toast({ title: to === 'student' ? `Fee given to ${student?.fullName}` : `Fee given to ${plural(classIds.length, 'class', 'classes')}`, variant: 'success' });
    setClassIds([]);
    setStudent(null);
  };
  const ready = to === 'student' ? student !== null : classIds.length > 0;

  return (
    <Panel id="give-fee" title="Give this fee to students">
      <Figure value={<span className="text-[28px]">{formatCurrencyMinor(fee.amountMinorUnits)}</span>}>
        {fee.name}. Due {formatDateShort(fee.dueDate)}
      </Figure>
      <Choice
        label="Give it to"
        grow
        value={to}
        onChange={setTo}
        options={[
          { value: 'classes', label: 'Whole classes' },
          { value: 'student', label: 'One student' },
        ]}
      />
      {to === 'classes' ? (
        options.length === 0 ? (
          <p className="text-slate-600">This year has no classes yet.</p>
        ) : (
          <Choice
            label="Classes"
            className="max-h-64 overflow-y-auto p-0.5"
            value={classIds}
            onChange={(id) => setClassIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))}
            options={options.map((c) => ({ value: c.id, label: classLabel(c) }))}
          />
        )
      ) : (
        <FieldWrapper label="Student" htmlFor="fee-student">
          <StudentPicker id="fee-student" value={student} onChange={setStudent} />
        </FieldWrapper>
      )}
      <Note>Anyone who already has this fee is left out.</Note>
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <Button size="lg" className="w-full" disabled={!ready} isLoading={busy} onClick={() => void give()}>
        {to === 'student' ? 'Give fee' : classIds.length > 0 ? `Give fee to ${plural(classIds.length, 'class', 'classes')}` : 'Choose classes'}
      </Button>
      {onDelete ? (
        <div className="text-center">
          <RemoveButton onClick={onDelete}>Delete this fee structure</RemoveButton>
        </div>
      ) : null}
    </Panel>
  );
}

function NewFeeForm({ onSaved }: { onSaved: (yearId: string) => void }) {
  const { toast } = useToast();
  const years = useAcademicYears();
  const create = useCreateFeeStructure();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<CreateFeeStructureInput>({
    resolver: zodResolver(createFeeStructureSchema),
    defaultValues: {
      academicYearId: years.data?.find((y) => y.isCurrent)?.id ?? years.data?.[0]?.id ?? '',
      category: 'term',
      name: '',
      dueDate: todayIso(),
    },
  });
  const { errors } = form.formState;
  const save = async (values: CreateFeeStructureInput) => {
    setError(null);
    try {
      await create.mutateAsync(values);
      toast({ title: `${values.name} added`, variant: 'success' });
      onSaved(values.academicYearId);
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError));
    }
  };
  return (
    <form onSubmit={form.handleSubmit(save)} className="space-y-3.5" noValidate>
      <FieldWrapper label="Name" htmlFor="fs-name" required error={errors.name?.message}>
        <Input id="fs-name" placeholder="Term 1 tuition, classes 6 to 8" hasError={Boolean(errors.name)} {...form.register('name')} />
      </FieldWrapper>
      <div className="grid grid-cols-2 gap-3">
        <FieldWrapper label="Amount (₹)" htmlFor="fs-amount" required error={errors.amountRupees ? 'Enter the amount' : undefined}>
          <Input id="fs-amount" type="number" min={1} hasError={Boolean(errors.amountRupees)} {...form.register('amountRupees', { valueAsNumber: true })} />
        </FieldWrapper>
        <FieldWrapper label="Due date" htmlFor="fs-due" required error={errors.dueDate?.message}>
          <Input id="fs-due" type="date" {...form.register('dueDate')} />
        </FieldWrapper>
        <FieldWrapper label="Type" htmlFor="fs-type">
          <SelectInput id="fs-type" {...form.register('category')}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {plainLabel(c)}
              </option>
            ))}
          </SelectInput>
        </FieldWrapper>
        <FieldWrapper label="Academic year" htmlFor="fs-year" required error={errors.academicYearId?.message}>
          <SelectInput id="fs-year" {...form.register('academicYearId')}>
            <option value="">Choose</option>
            {(years.data ?? []).map((y) => (
              <option key={y.id} value={y.id}>
                {y.name}
              </option>
            ))}
          </SelectInput>
        </FieldWrapper>
      </div>
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <Button type="submit" size="lg" className="w-full" isLoading={create.isPending}>
        Save fee structure
      </Button>
    </form>
  );
}
