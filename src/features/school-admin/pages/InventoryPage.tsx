import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertTriangle,
  Boxes,
  Calendar,
  FolderPlus,
  Minus,
  Plus,
  Tag,
  Trash2,
} from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { canDeleteImportant } from '@/shared/types/auth';
import { FinanceSubNav } from '../components/FinanceSubNav';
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

const FALLBACK_INVENTORY_CATEGORIES = [
  'uniform',
  'book',
  'lab_equipment',
  'sports',
  'furniture',
  'stationery',
  'electronics',
  'other',
];

function formatMonthHeading(ym: string): string {
  if (!/^\d{4}-\d{2}$/.test(ym)) return ym;
  const [y, m] = ym.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

function formatCategoryLabel(cat: string): string {
  return cat
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function InventoryPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const canDelete = canDeleteImportant(user, 'expenses', 'accounts');

  const [monthFilter, setMonthFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [addingCustomCat, setAddingCustomCat] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  const inventoryQuery = useInventorySummary({
    month: monthFilter || undefined,
    category: categoryFilter || undefined,
  });
  const categoriesQuery = useInventoryCategories();
  const createItem = useCreateInventoryItem();
  const addCategory = useAddInventoryCategory();
  const adjustStock = useAdjustInventoryStock();
  const deleteItem = useDeleteInventoryItem();

  const categoryOptions = useMemo(() => {
    const merged = new Set<string>([
      ...FALLBACK_INVENTORY_CATEGORIES,
      ...(categoriesQuery.data ?? []),
      ...(inventoryQuery.data?.categories ?? []),
    ]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [categoriesQuery.data, inventoryQuery.data?.categories]);

  const form = useForm<CreateInventoryInput>({
    resolver: zodResolver(createInventorySchema),
    defaultValues: {
      sku: '',
      name: '',
      category: 'uniform',
      quantity: 20,
      reorderLevel: 5,
      unitPriceRupees: 450,
      purchaseDate: new Date().toISOString().slice(0, 10),
    },
  });

  const handleAddCategory = async () => {
    const clean = newCategoryName.trim();
    if (clean.length < 2) {
      setFormErr('Enter a category name with at least 2 characters.');
      return;
    }
    setFormErr(null);
    try {
      await addCategory.mutateAsync(clean);
      form.setValue('category', clean, { shouldValidate: true });
      setNewCategoryName('');
      setAddingCustomCat(false);
      setSavedNotice(
        `Category "${formatCategoryLabel(clean)}" saved successfully and added to the dropdown.`,
      );
      toast({
        title: 'Saved successfully',
        description: `New inventory category "${formatCategoryLabel(clean)}" is now saved in the dropdown.`,
        variant: 'success',
      });
    } catch (err) {
      setFormErr(getSafeErrorMessage(err));
    }
  };

  const onSubmit = async (vals: CreateInventoryInput) => {
    setFormErr(null);
    setSavedNotice(null);
    try {
      await createItem.mutateAsync(vals);
      const msg = `Inventory item "${vals.name}" (${vals.quantity} units) saved successfully.`;
      setSavedNotice(msg);
      toast({
        title: 'Saved successfully',
        description: msg,
        variant: 'success',
      });
      form.reset({
        sku: '',
        name: '',
        category: vals.category,
        quantity: 10,
        reorderLevel: 5,
        unitPriceRupees: 0,
        purchaseDate: vals.purchaseDate,
      });
    } catch (err) {
      setFormErr(getSafeErrorMessage(err));
    }
  };

  const handleAdjustStock = async (item: InventoryItem, delta: number) => {
    if (item.quantity + delta < 0) return;
    try {
      await adjustStock.mutateAsync({ itemId: item.id, delta });
      toast({
        title: 'Saved successfully',
        description: `${item.name} stock updated to ${item.quantity + delta}.`,
        variant: 'success',
      });
    } catch (err) {
      toast({ title: 'Update Failed', description: getSafeErrorMessage(err), variant: 'error' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteErr(null);
    try {
      await deleteItem.mutateAsync(deleteTarget.id);
      toast({
        title: 'Deleted successfully',
        description: `Removed "${deleteTarget.name}" (${deleteTarget.sku}) from inventory.`,
        variant: 'success',
      });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteErr(getSafeErrorMessage(err));
    }
  };

  const items = useMemo(() => inventoryQuery.data?.items ?? [], [inventoryQuery.data?.items]);

  const totalInventoryValueMinor = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity * i.unitPriceMinorUnits, 0),
    [items],
  );
  const lowStockCount = useMemo(
    () => items.filter((i) => i.quantity <= i.reorderLevel).length,
    [items],
  );

  const monthlyGroups = useMemo(() => {
    const monthMap = new Map<
      string,
      {
        month: string;
        totalValueMinor: number;
        totalQty: number;
        categories: Map<
          string,
          { category: string; totalValueMinor: number; totalQty: number; items: InventoryItem[] }
        >;
      }
    >();

    for (const item of items) {
      const dateStr = item.purchaseDate || item.createdAt || '';
      const month = dateStr.slice(0, 7) || 'Unknown';
      const cat = item.category || 'other';
      const itemVal = item.quantity * item.unitPriceMinorUnits;

      let mEntry = monthMap.get(month);
      if (!mEntry) {
        mEntry = { month, totalValueMinor: 0, totalQty: 0, categories: new Map() };
        monthMap.set(month, mEntry);
      }
      mEntry.totalValueMinor += itemVal;
      mEntry.totalQty += item.quantity;

      let cEntry = mEntry.categories.get(cat);
      if (!cEntry) {
        cEntry = { category: cat, totalValueMinor: 0, totalQty: 0, items: [] };
        mEntry.categories.set(cat, cEntry);
      }
      cEntry.totalValueMinor += itemVal;
      cEntry.totalQty += item.quantity;
      cEntry.items.push(item);
    }

    return Array.from(monthMap.values())
      .sort((a, b) => b.month.localeCompare(a.month))
      .map((m) => ({
        month: m.month,
        totalValueMinor: m.totalValueMinor,
        totalQty: m.totalQty,
        categories: Array.from(m.categories.values()).sort(
          (a, b) => b.totalValueMinor - a.totalValueMinor,
        ),
      }));
  }, [items]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finance & Operations"
        title="Inventory & Stock Ledger"
        subtitle="Monitor uniforms, books, lab equipment, and campus stock across monthly category totals."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="w-40"
              aria-label="Filter by month"
            />
            <SelectInput
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-44"
              aria-label="Filter by category"
            >
              <option value="">All Categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {formatCategoryLabel(cat)}
                </option>
              ))}
            </SelectInput>
            {monthFilter || categoryFilter ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setMonthFilter('');
                  setCategoryFilter('');
                }}
              >
                Clear Filters
              </Button>
            ) : null}
          </div>
        }
      />

      <FinanceSubNav />

      {savedNotice ? (
        <AlertBanner variant="success" title="Saved successfully" message={savedNotice} />
      ) : null}

      {inventoryQuery.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(inventoryQuery.error)} />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Add Inventory Item Form */}
        <Card className="lg:col-span-4">
          <CardHeader
            title="Add Inventory Item"
            description="Create a new stock item or add a custom category that will stay in the dropdown next time."
            action={<Boxes className="h-4 w-4 text-teal-700" />}
          />
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
              {formErr ? <AlertBanner variant="error" message={formErr} /> : null}

              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper label="SKU / Code" required error={form.formState.errors.sku?.message}>
                  <Input placeholder="UNI-M-01" {...form.register('sku')} />
                </FieldWrapper>
                <FieldWrapper
                  label="Purchase Date"
                  required
                  error={form.formState.errors.purchaseDate?.message}
                >
                  <Input type="date" {...form.register('purchaseDate')} />
                </FieldWrapper>
              </div>

              <FieldWrapper label="Item Name" required error={form.formState.errors.name?.message}>
                <Input placeholder="e.g. Science Lab Beaker Set" {...form.register('name')} />
              </FieldWrapper>

              <FieldWrapper
                label="Category"
                required
                error={form.formState.errors.category?.message}
              >
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <SelectInput {...form.register('category')} className="flex-1">
                      {categoryOptions.map((cat) => (
                        <option key={cat} value={cat}>
                          {formatCategoryLabel(cat)}
                        </option>
                      ))}
                    </SelectInput>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setAddingCustomCat((v) => !v)}
                      title="Add a new custom category"
                    >
                      <FolderPlus className="h-4 w-4" />
                    </Button>
                  </div>

                  {addingCustomCat ? (
                    <div className="flex gap-2 rounded-xl border border-teal-200 bg-teal-50/50 p-2">
                      <Input
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="New category (e.g. Musical Instruments)"
                        className="h-9 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        isLoading={addCategory.isPending}
                        onClick={() => void handleAddCategory()}
                      >
                        Add
                      </Button>
                    </div>
                  ) : null}
                </div>
              </FieldWrapper>

              <div className="grid grid-cols-3 gap-2">
                <FieldWrapper
                  label="Quantity"
                  required
                  error={form.formState.errors.quantity?.message}
                >
                  <Input
                    type="number"
                    min={0}
                    {...form.register('quantity', { valueAsNumber: true })}
                  />
                </FieldWrapper>
                <FieldWrapper
                  label="Reorder At"
                  required
                  error={form.formState.errors.reorderLevel?.message}
                >
                  <Input
                    type="number"
                    min={0}
                    {...form.register('reorderLevel', { valueAsNumber: true })}
                  />
                </FieldWrapper>
                <FieldWrapper
                  label="Unit Cost (₹)"
                  required
                  error={form.formState.errors.unitPriceRupees?.message}
                >
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    {...form.register('unitPriceRupees', { valueAsNumber: true })}
                  />
                </FieldWrapper>
              </div>

              <Button type="submit" className="w-full" isLoading={createItem.isPending}>
                <Plus className="h-4 w-4" /> Save Inventory Item
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right: Monthly-Wise Category Breakdown */}
        <div className="space-y-4 lg:col-span-8">
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total Inventory Value
                </p>
                <p className="tabular-nums mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
                  {formatCurrencyMinor(totalInventoryValueMinor)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="teal">{items.length} SKU(s)</Badge>
                <Badge tone="indigo">{categoryOptions.length} Categories</Badge>
                {lowStockCount > 0 ? (
                  <Badge tone="rose">
                    <AlertTriangle className="h-3 w-3" /> {lowStockCount} Low Stock
                  </Badge>
                ) : (
                  <Badge tone="emerald">Stock Healthy</Badge>
                )}
              </div>
            </CardContent>
          </Card>

          {inventoryQuery.isLoading ? (
            <div className="space-y-3">
              <SkeletonBlock className="h-32" />
              <SkeletonBlock className="h-32" />
            </div>
          ) : monthlyGroups.length === 0 ? (
            <Card>
              <CardContent className="py-10">
                <EmptyState
                  icon={<Boxes className="h-5 w-5" />}
                  title="No inventory items recorded"
                  description="Add stock items on the left. Items will be grouped month by month and by category."
                />
              </CardContent>
            </Card>
          ) : (
            monthlyGroups.map((mGroup) => (
              <Card key={mGroup.month}>
                <CardHeader
                  title={formatMonthHeading(mGroup.month)}
                  description={`${mGroup.categories.length} categories • ${mGroup.totalQty} total units`}
                  action={
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-teal-700" />
                      <span className="text-base font-bold text-teal-900">
                        {formatCurrencyMinor(mGroup.totalValueMinor)}
                      </span>
                    </div>
                  }
                />
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {mGroup.categories.map((catGroup) => (
                      <div
                        key={catGroup.category}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                      >
                        <Tag className="h-3 w-3 text-teal-700" />
                        <span className="font-semibold text-slate-700">
                          {formatCategoryLabel(catGroup.category)}:
                        </span>
                        <span className="font-mono font-bold text-slate-900">
                          {catGroup.totalQty} units ({formatCurrencyMinor(catGroup.totalValueMinor)})
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3">
                    {mGroup.categories.map((catGroup) => (
                      <div
                        key={catGroup.category}
                        className="overflow-hidden rounded-xl border border-slate-200/80"
                      >
                        <div className="flex items-center justify-between bg-slate-50/90 px-4 py-2 text-xs font-semibold text-slate-700">
                          <span className="flex items-center gap-1.5">
                            <Badge tone="teal">{formatCategoryLabel(catGroup.category)}</Badge>
                            <span className="text-slate-500">
                              {catGroup.items.length} SKU(s) • {catGroup.totalQty} units
                            </span>
                          </span>
                          <span className="font-mono text-slate-900">
                            Value: {formatCurrencyMinor(catGroup.totalValueMinor)}
                          </span>
                        </div>
                        <div className="divide-y divide-slate-100">
                          {catGroup.items.map((item) => {
                            const isLow = item.quantity <= item.reorderLevel;
                            return (
                              <div
                                key={item.id}
                                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-sm"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="font-semibold text-slate-900">{item.name}</p>
                                    <span className="font-mono text-xs text-slate-500">
                                      {item.sku}
                                    </span>
                                    {isLow ? (
                                      <Badge tone="rose">Low Stock (≤ {item.reorderLevel})</Badge>
                                    ) : null}
                                  </div>
                                  <p className="text-xs text-slate-500">
                                    Unit: {formatCurrencyMinor(item.unitPriceMinorUnits)} • Total:{' '}
                                    {formatCurrencyMinor(item.quantity * item.unitPriceMinorUnits)}
                                    {item.purchaseDate
                                      ? ` • Date: ${formatDateShort(item.purchaseDate)}`
                                      : ''}
                                  </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={item.quantity <= 0 || adjustStock.isPending}
                                    onClick={() => void handleAdjustStock(item, -1)}
                                    aria-label={`Decrease stock for ${item.name}`}
                                  >
                                    <Minus className="h-3 w-3" />
                                  </Button>
                                  <Badge tone={isLow ? 'rose' : 'emerald'} className="min-w-14 justify-center font-mono">
                                    {item.quantity} qty
                                  </Badge>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={adjustStock.isPending}
                                    onClick={() => void handleAdjustStock(item, 1)}
                                    aria-label={`Increase stock for ${item.name}`}
                                  >
                                    <Plus className="h-3 w-3" />
                                  </Button>
                                  {canDelete ? (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      aria-label={`Delete ${item.name}`}
                                      onClick={() => {
                                        setDeleteErr(null);
                                        setDeleteTarget(item);
                                      }}
                                    >
                                      <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                                    </Button>
                                  ) : null}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Inventory Item"
        itemName={deleteTarget ? `${deleteTarget.name} (${deleteTarget.sku})` : ''}
        error={deleteErr}
        isLoading={deleteItem.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
