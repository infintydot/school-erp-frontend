import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input } from '@/shared/components/ui/FormControls';
import { DataTable, EmptyLine, Figure, ListFoot, Meter, NameCell, Panel, RemoveButton, RemoveDialog, Row, Split } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { cn } from '@/shared/lib/cn';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { addMonths, monthLabel, plainLabel, plural, todayIso } from '@/shared/lib/labels';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { canDeleteImportant } from '@/shared/types/auth';
import { CategoryField } from '../components/CategoryField';
import { useAddExpenseCategory, useCreateExpense, useDeleteExpense, useExpenseCategories, useExpensesData } from '../hooks/useSchoolAdmin';
import { createExpenseSchema, type CreateExpenseInput } from '../schemas/schoolAdminSchemas';
import type { ExpenseItem } from '../types/schoolAdminTypes';

const COMMON_CATEGORIES = ['electricity', 'water', 'maintenance', 'fuel', 'stationery', 'events', 'internet', 'salary_misc', 'other'];
const sum = (items: ExpenseItem[]) => items.reduce((total, item) => total + item.amountMinorUnits, 0);

export function ExpensesPage() {
  const { user } = useAuth();
  const canDelete = canDeleteImportant(user, 'expenses', 'accounts');
  const [month, setMonth] = useState(() => todayIso().slice(0, 7));
  const [category, setCategory] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<ExpenseItem | null>(null);
  // An empty month shows every month.
  const expenses = useExpensesData({ month: month || undefined });
  const before = useExpensesData({ month: addMonths(month || todayIso(), -1) });
  const remove = useDeleteExpense();

  const items = expenses.data?.items ?? [];
  const total = sum(items);
  const groups = [...new Set(items.map((i) => i.category || 'other'))]
    .map((name) => ({ name, total: sum(items.filter((i) => (i.category || 'other') === name)) }))
    .sort((a, b) => b.total - a.total);
  const text = search.trim().toLowerCase();
  const shown = items
    .filter((i) => !category || (i.category || 'other') === category)
    .filter((i) => !text || [i.title, i.vendorName, i.invoiceRef].some((v) => v?.toLowerCase().includes(text)))
    .sort((a, b) => b.incurredOn.localeCompare(a.incurredOn));
  const change = month && before.data ? total - before.data.totalMinorUnits : null;
  const lastMonth = monthLabel(addMonths(month || todayIso(), -1)).split(' ')[0];
  const move = (next: string) => {
    setMonth(next);
    setCategory(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Expenses"
        actions={
          <>
            {month ? (
              <Button size="lg" variant="outline" className="px-3" aria-label="Month before" onClick={() => move(addMonths(month, -1))}>
                <ChevronLeft className="size-5" />
              </Button>
            ) : null}
            <Input type="month" aria-label="Month. Leave empty for all months." className="h-11 w-44" value={month} onChange={(e) => move(e.target.value)} />
            {month ? (
              <Button size="lg" variant="outline" className="px-3" aria-label="Next month" onClick={() => move(addMonths(month, 1))}>
                <ChevronRight className="size-5" />
              </Button>
            ) : null}
            <Button size="lg" onClick={() => setAdding(true)}>
              <Plus className="size-[18px]" /> Add expense
            </Button>
          </>
        }
      />
      {expenses.error ? <AlertBanner variant="error" message={getSafeErrorMessage(expenses.error)} /> : null}
      {expenses.isLoading ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <Split className="lg:grid-cols-[minmax(300px,1fr)_minmax(0,1.8fr)]">
          <Panel title={month ? `Spent in ${monthLabel(month)}` : 'Spent in all months'}>
            <Figure value={formatCurrencyMinor(total)}>
              {change === null
                ? null
                : change === 0
                  ? `The same as in ${lastMonth}`
                  : `${formatCurrencyMinor(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than in ${lastMonth}`}
            </Figure>
            {groups.length > 0 ? (
              <>
                <div className="-mx-2">
                  {groups.map((group) => {
                    const on = group.name === category;
                    return (
                      <button
                        key={group.name}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setCategory(on ? null : group.name)}
                        className={cn(
                          'grid min-h-11 w-full cursor-pointer grid-cols-[104px_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 text-left',
                          on ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-50',
                        )}
                      >
                        <span className="truncate">{plainLabel(group.name)}</span>
                        <Meter percent={(group.total / groups[0]!.total) * 100} label={`${Math.round((group.total / total) * 100)} percent of the total`} />
                        <strong className="font-semibold">{formatCurrencyMinor(group.total)}</strong>
                      </button>
                    );
                  })}
                </div>
                <p className="text-slate-600">{category ? 'Select it again to see every bill.' : 'Select a category to see only its bills.'}</p>
              </>
            ) : null}
          </Panel>
          <Panel
            flush
            title={category ? `${plainLabel(category)} bills` : 'Bills'}
            action={<Input type="search" aria-label="Find a bill" placeholder="Find a bill" className="w-48" value={search} onChange={(e) => setSearch(e.target.value)} />}
          >
            {shown.length === 0 ? (
              <EmptyLine>{items.length === 0 ? 'No expenses here yet.' : 'No bill matches this search.'}</EmptyLine>
            ) : (
              <>
                <DataTable
                  columns={[
                    { label: 'Expense', width: 42 },
                    { label: 'Category', width: 20 },
                    { label: 'Date', width: 18 },
                    { label: 'Amount', width: 20, align: 'right' },
                    ...(canDelete ? [{ label: '', width: 10, align: 'right' as const }] : []),
                  ]}
                >
                  {shown.map((item) => (
                    <Row key={item.id}>
                      <NameCell name={item.title} detail={[item.vendorName, item.invoiceRef].filter(Boolean).join(', ')} />
                      <td>{plainLabel(item.category || 'other')}</td>
                      <td className="whitespace-nowrap">{formatDateShort(item.incurredOn)}</td>
                      <td className="text-right font-semibold">{formatCurrencyMinor(item.amountMinorUnits)}</td>
                      {canDelete ? (
                        <td className="text-right">
                          <RemoveButton label={`Delete ${item.title}`} onClick={() => setDeleting(item)} />
                        </td>
                      ) : null}
                    </Row>
                  ))}
                </DataTable>
                <ListFoot action={<strong className="font-semibold text-slate-900">{formatCurrencyMinor(sum(shown))}</strong>}>{plural(shown.length, 'expense')}</ListFoot>
              </>
            )}
          </Panel>
        </Split>
      )}

      <Modal open={adding} onOpenChange={setAdding} title="Add an expense">
        {adding ? (
          <ExpenseForm
            usedCategories={expenses.data?.categories ?? []}
            onSaved={(day) => {
              if (month) move(day.slice(0, 7));
              setAdding(false);
            }}
          />
        ) : null}
      </Modal>
      {deleting ? (
        <RemoveDialog title="Delete expense" name={deleting.title} onClose={() => setDeleting(null)} onRemove={() => remove.mutateAsync(deleting.id)} />
      ) : null}
    </div>
  );
}

function ExpenseForm({ usedCategories, onSaved }: { usedCategories: string[]; onSaved: (day: string) => void }) {
  const { toast } = useToast();
  const create = useCreateExpense();
  const addCategory = useAddExpenseCategory();
  const categories = useExpenseCategories();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<CreateExpenseInput>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: { title: '', category: 'electricity', incurredOn: todayIso(), vendorName: '', invoiceRef: '' },
  });
  const { errors } = form.formState;
  const category = useWatch({ control: form.control, name: 'category' });
  const options = [...new Set([...COMMON_CATEGORIES, ...(categories.data ?? []), ...usedCategories])].sort();

  const save = async (values: CreateExpenseInput) => {
    setError(null);
    try {
      await create.mutateAsync(values);
      toast({ title: `${values.title} saved`, variant: 'success' });
      onSaved(values.incurredOn);
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError));
    }
  };
  return (
    <form onSubmit={form.handleSubmit(save)} className="space-y-3.5" noValidate>
      <FieldWrapper label="What was it for?" htmlFor="xp-title" required error={errors.title?.message}>
        <Input id="xp-title" placeholder="Electricity bill, November" hasError={Boolean(errors.title)} {...form.register('title')} />
      </FieldWrapper>
      <div className="grid grid-cols-2 gap-3">
        <FieldWrapper label="Amount (₹)" htmlFor="xp-amount" required error={errors.amountRupees ? 'Enter the amount' : undefined}>
          <Input id="xp-amount" type="number" min={1} step="0.01" hasError={Boolean(errors.amountRupees)} {...form.register('amountRupees', { valueAsNumber: true })} />
        </FieldWrapper>
        <FieldWrapper label="Date" htmlFor="xp-date" required error={errors.incurredOn?.message}>
          <Input id="xp-date" type="date" {...form.register('incurredOn')} />
        </FieldWrapper>
      </div>
      <CategoryField
        id="xp-category"
        options={options}
        value={category}
        onChange={(value) => form.setValue('category', value, { shouldValidate: true })}
        onAdd={(name) => addCategory.mutateAsync(name)}
      />
      <div className="grid grid-cols-2 gap-3">
        <FieldWrapper label="Paid to" htmlFor="xp-vendor">
          <Input id="xp-vendor" {...form.register('vendorName')} />
        </FieldWrapper>
        <FieldWrapper label="Bill number" htmlFor="xp-bill">
          <Input id="xp-bill" {...form.register('invoiceRef')} />
        </FieldWrapper>
      </div>
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <Button type="submit" size="lg" className="w-full" isLoading={create.isPending}>
        Save expense
      </Button>
    </form>
  );
}
