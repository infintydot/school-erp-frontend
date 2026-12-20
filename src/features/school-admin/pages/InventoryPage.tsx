import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Minus, Plus, Printer } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input } from '@/shared/components/ui/FormControls';
import { DataTable, EmptyLine, Figure, Meter, NameCell, Panel, RemoveButton, RemoveDialog, Row, Split } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { cn } from '@/shared/lib/cn';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { plainLabel, plural, todayIso } from '@/shared/lib/labels';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { canDeleteImportant } from '@/shared/types/auth';
import { CategoryField } from '../components/CategoryField';
import {
  useAddInventoryCategory,
  useAdjustInventoryStock,
  useCreateInventoryItem,
  useDeleteInventoryItem,
  useInventoryCategories,
  useInventorySummary,
} from '../hooks/useSchoolAdmin';
import { createInventorySchema, type CreateInventoryInput } from '../schemas/schoolAdminSchemas';
import type { InventoryItem } from '../types/schoolAdminTypes';

const COMMON_CATEGORIES = ['uniform', 'book', 'lab_equipment', 'sports', 'furniture', 'stationery', 'electronics', 'other'];
const valueOf = (items: InventoryItem[]) => items.reduce((total, i) => total + i.quantity * i.unitPriceMinorUnits, 0);
const isLow = (item: InventoryItem) => item.quantity <= item.reorderLevel;

export function InventoryPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const canDelete = canDeleteImportant(user, 'expenses', 'accounts');
  const [month, setMonth] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<InventoryItem | null>(null);
  const inventory = useInventorySummary({ month: month || undefined });
  const adjust = useAdjustInventoryStock();
  const remove = useDeleteInventoryItem();

  const items = inventory.data?.items ?? [];
  const groups = [...new Set(items.map((i) => i.category || 'other'))]
    .map((name) => ({ name, value: valueOf(items.filter((i) => (i.category || 'other') === name)) }))
    .sort((a, b) => b.value - a.value);
  const text = search.trim().toLowerCase();
  const shown = items
    .filter((i) => !category || (i.category || 'other') === category)
    .filter((i) => !text || `${i.name} ${i.sku}`.toLowerCase().includes(text))
    .sort((a, b) => a.name.localeCompare(b.name));
  const low = shown.filter(isLow);
  const enough = shown.filter((i) => !isLow(i));

  const change = async (item: InventoryItem, delta: number) => {
    if (item.quantity + delta < 0) return;
    try {
      await adjust.mutateAsync({ itemId: item.id, delta });
    } catch (err) {
      toast({ title: `Could not change ${item.name}`, description: getSafeErrorMessage(err), variant: 'error' });
    }
  };

  const table = (rows: InventoryItem[]) => (
    <DataTable
      min={640}
      columns={[
        { label: 'Item', width: 30 },
        { label: 'In stock', width: 28 },
        { label: 'Order at', width: 11, align: 'right' },
        { label: 'Value', width: 13, align: 'right' },
        { label: 'Change', width: 18, align: 'right' },
      ]}
    >
      {rows.map((item) => {
        const scale = Math.max(item.quantity, item.reorderLevel * 2, 1) * 1.1;
        return (
          <Row key={item.id}>
            <NameCell
              name={item.name}
              detail={[item.sku, plainLabel(item.category || 'other'), item.purchaseDate ? `bought ${formatDateShort(item.purchaseDate)}` : null].filter(Boolean).join(', ')}
            />
            <td>
              <div className="flex items-center gap-3">
                <strong className="w-12 text-right font-semibold">{item.quantity.toLocaleString('en-IN')}</strong>
                <Meter
                  percent={(item.quantity / scale) * 100}
                  mark={(item.reorderLevel / scale) * 100}
                  warn={isLow(item)}
                  label={`${item.quantity} in stock, order more at ${item.reorderLevel}`}
                />
              </div>
            </td>
            <td className="text-right">{item.reorderLevel}</td>
            <td className="text-right">{formatCurrencyMinor(item.quantity * item.unitPriceMinorUnits)}</td>
            <td>
              <div className="flex items-center justify-end gap-1.5 print:hidden">
                <Button variant="outline" className="px-2.5" aria-label={`Take out one ${item.name}`} disabled={item.quantity <= 0 || adjust.isPending} onClick={() => void change(item, -1)}>
                  <Minus className="size-4" />
                </Button>
                <Button variant="outline" className="px-2.5" aria-label={`Add one ${item.name}`} disabled={adjust.isPending} onClick={() => void change(item, 1)}>
                  <Plus className="size-4" />
                </Button>
                {canDelete ? <RemoveButton label={`Delete ${item.name}`} onClick={() => setDeleting(item)} /> : null}
              </div>
            </td>
          </Row>
        );
      })}
    </DataTable>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Inventory"
        actions={
          <>
            <Input type="search" aria-label="Find an item" placeholder="Find an item" className="h-11 w-52" value={search} onChange={(e) => setSearch(e.target.value)} />
            <Button size="lg" onClick={() => setAdding(true)}>
              <Plus className="size-[18px]" /> Add item
            </Button>
          </>
        }
      />
      {inventory.error ? <AlertBanner variant="error" message={getSafeErrorMessage(inventory.error)} /> : null}
      {inventory.isLoading ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <Split className="lg:grid-cols-[minmax(0,2.2fr)_minmax(260px,1fr)]">
          <div className="min-w-0 space-y-6">
            {low.length > 0 ? (
              <Panel
                flush
                className="print-area"
                title={`${plural(low.length, 'item')} ${low.length === 1 ? 'is' : 'are'} running low`}
                action={
                  <Button variant="outline" className="print:hidden" onClick={() => window.print()}>
                    <Printer className="size-4" /> Print this list
                  </Button>
                }
              >
                {table(low)}
              </Panel>
            ) : null}
            <Panel flush title="Enough in stock">
              {enough.length > 0 ? table(enough) : <EmptyLine>{items.length === 0 ? 'Nothing in stock yet. Add the first item.' : 'Nothing to show here.'}</EmptyLine>}
            </Panel>
          </div>
          <Panel title="Stock">
            <Figure value={formatCurrencyMinor(valueOf(items))}>Value of everything in stock</Figure>
            {groups.length > 0 ? (
              <div className="-mx-2 space-y-1">
                {groups.map((group) => {
                  const on = group.name === category;
                  return (
                    <button
                      key={group.name}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setCategory(on ? null : group.name)}
                      className={cn('block w-full cursor-pointer rounded-lg px-2 py-2 text-left', on ? 'bg-brand-50 text-brand-700' : 'hover:bg-slate-50')}
                    >
                      <span className="mb-1.5 flex justify-between gap-3">
                        <span>{plainLabel(group.name)}</span>
                        <span>{formatCurrencyMinor(group.value)}</span>
                      </span>
                      <Meter percent={groups[0]!.value > 0 ? (group.value / groups[0]!.value) * 100 : 0} label={`Value of ${plainLabel(group.name)}`} />
                    </button>
                  );
                })}
              </div>
            ) : null}
            <p className="text-slate-600">Select a category to see only its items. The dark line on a bar is when to order more.</p>
            <FieldWrapper label="Bought in" htmlFor="iv-month" hint="Leave empty for any month.">
              <Input id="iv-month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
            </FieldWrapper>
          </Panel>
        </Split>
      )}

      <Modal open={adding} onOpenChange={setAdding} title="Add an item">
        {adding ? <ItemForm usedCategories={inventory.data?.categories ?? []} onSaved={() => setAdding(false)} /> : null}
      </Modal>
      {deleting ? (
        <RemoveDialog title="Delete item" name={`${deleting.name} (${deleting.sku})`} onClose={() => setDeleting(null)} onRemove={() => remove.mutateAsync(deleting.id)} />
      ) : null}
    </div>
  );
}

function ItemForm({ usedCategories, onSaved }: { usedCategories: string[]; onSaved: () => void }) {
  const { toast } = useToast();
  const create = useCreateInventoryItem();
  const addCategory = useAddInventoryCategory();
  const categories = useInventoryCategories();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<CreateInventoryInput>({
    resolver: zodResolver(createInventorySchema),
    defaultValues: { sku: '', name: '', category: 'uniform', reorderLevel: 5, purchaseDate: todayIso() },
  });
  const { errors } = form.formState;
  const category = useWatch({ control: form.control, name: 'category' });
  const options = [...new Set([...COMMON_CATEGORIES, ...(categories.data ?? []), ...usedCategories])].sort();

  const save = async (values: CreateInventoryInput) => {
    setError(null);
    try {
      await create.mutateAsync(values);
      toast({ title: `${values.name} added`, variant: 'success' });
      onSaved();
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError));
    }
  };
  return (
    <form onSubmit={form.handleSubmit(save)} className="space-y-3.5" noValidate>
      <FieldWrapper label="Item" htmlFor="iv-name" required error={errors.name?.message}>
        <Input id="iv-name" placeholder="Uniform shirt, size M" hasError={Boolean(errors.name)} {...form.register('name')} />
      </FieldWrapper>
      <div className="grid grid-cols-2 gap-3">
        <FieldWrapper label="Item code" htmlFor="iv-sku" required error={errors.sku ? 'Enter a code' : undefined}>
          <Input id="iv-sku" placeholder="UNI-M-01" hasError={Boolean(errors.sku)} {...form.register('sku')} />
        </FieldWrapper>
        <FieldWrapper label="Bought on" htmlFor="iv-date" required error={errors.purchaseDate?.message}>
          <Input id="iv-date" type="date" {...form.register('purchaseDate')} />
        </FieldWrapper>
      </div>
      <CategoryField
        id="iv-category"
        options={options}
        value={category}
        onChange={(value) => form.setValue('category', value, { shouldValidate: true })}
        onAdd={(name) => addCategory.mutateAsync(name)}
      />
      <div className="grid grid-cols-3 gap-3">
        <FieldWrapper label="How many" htmlFor="iv-qty" required error={errors.quantity ? 'Enter a number' : undefined}>
          <Input id="iv-qty" type="number" min={0} hasError={Boolean(errors.quantity)} {...form.register('quantity', { valueAsNumber: true })} />
        </FieldWrapper>
        <FieldWrapper label="Order more at" htmlFor="iv-low" required error={errors.reorderLevel ? 'Enter a number' : undefined}>
          <Input id="iv-low" type="number" min={0} hasError={Boolean(errors.reorderLevel)} {...form.register('reorderLevel', { valueAsNumber: true })} />
        </FieldWrapper>
        <FieldWrapper label="Price each (₹)" htmlFor="iv-price" required error={errors.unitPriceRupees ? 'Enter a price' : undefined}>
          <Input id="iv-price" type="number" min={0} step="0.01" hasError={Boolean(errors.unitPriceRupees)} {...form.register('unitPriceRupees', { valueAsNumber: true })} />
        </FieldWrapper>
      </div>
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <Button type="submit" size="lg" className="w-full" isLoading={create.isPending}>
        Add item
      </Button>
    </form>
  );
}
