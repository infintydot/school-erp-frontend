import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Calendar, FolderPlus, Plus, ReceiptText, Tag, Trash2 } from 'lucide-react';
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
  useAddExpenseCategory,
  useCreateExpense,
  useDeleteExpense,
  useExpenseCategories,
  useExpensesData,
} from '../hooks/useSchoolAdmin';
import { createExpenseSchema, type CreateExpenseInput } from '../schemas/schoolAdminSchemas';
import type { ExpenseItem } from '../types/schoolAdminTypes';

const FALLBACK_EXPENSE_CATEGORIES = [
  'electricity',
  'water',
  'maintenance',
  'fuel',
  'stationery',
  'events',
  'internet',
  'salary_misc',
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

export function ExpensesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const canDelete = canDeleteImportant(user, 'expenses', 'accounts');

  const [monthFilter, setMonthFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [addingCustomCat, setAddingCustomCat] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ExpenseItem | null>(null);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  const expensesQuery = useExpensesData({
    month: monthFilter || undefined,
    category: categoryFilter || undefined,
  });
  const categoriesQuery = useExpenseCategories();
  const createExpense = useCreateExpense();
  const addCategory = useAddExpenseCategory();
  const deleteExpense = useDeleteExpense();

  const categoryOptions = useMemo(() => {
    const merged = new Set<string>([
      ...FALLBACK_EXPENSE_CATEGORIES,
      ...(categoriesQuery.data ?? []),
      ...(expensesQuery.data?.categories ?? []),
    ]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [categoriesQuery.data, expensesQuery.data?.categories]);

  const form = useForm<CreateExpenseInput>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      title: '',
      category: 'electricity',
      amountRupees: 2500,
      incurredOn: new Date().toISOString().slice(0, 10),
      vendorName: '',
      invoiceRef: '',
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
      setSavedNotice(`Category "${formatCategoryLabel(clean)}" saved successfully and added to the dropdown.`);
      toast({
        title: 'Saved successfully',
        description: `New expense category "${formatCategoryLabel(clean)}" is now saved in the dropdown.`,
        variant: 'success',
      });
    } catch (err) {
      setFormErr(getSafeErrorMessage(err));
    }
  };

  const onSubmit = async (vals: CreateExpenseInput) => {
    setFormErr(null);
    setSavedNotice(null);
    try {
      await createExpense.mutateAsync(vals);
      const msg = `Expense "${vals.title}" (${formatCurrencyMinor(Math.round(vals.amountRupees * 100))}) saved successfully.`;
      setSavedNotice(msg);
      toast({
        title: 'Saved successfully',
        description: msg,
        variant: 'success',
      });
      form.reset({
        title: '',
        category: vals.category,
        amountRupees: 0,
        incurredOn: vals.incurredOn,
        vendorName: '',
        invoiceRef: '',
      });
    } catch (err) {
      setFormErr(getSafeErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteErr(null);
    try {
      await deleteExpense.mutateAsync(deleteTarget.id);
      toast({
        title: 'Deleted successfully',
        description: `Removed expense "${deleteTarget.title}".`,
        variant: 'success',
      });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteErr(getSafeErrorMessage(err));
    }
  };

  const items = useMemo(() => expensesQuery.data?.items ?? [], [expensesQuery.data?.items]);

  // Build monthly -> category -> items tree for clear monthly-wise category breakdown
  const monthlyGroups = useMemo(() => {
    const monthMap = new Map<
      string,
      {
        month: string;
        totalMinor: number;
        categories: Map<string, { category: string; totalMinor: number; items: ExpenseItem[] }>;
      }
    >();

    for (const item of items) {
      const month = (item.incurredOn || '').slice(0, 7) || 'Unknown';
      const cat = item.category || 'other';
      let mEntry = monthMap.get(month);
      if (!mEntry) {
        mEntry = { month, totalMinor: 0, categories: new Map() };
        monthMap.set(month, mEntry);
      }
      mEntry.totalMinor += item.amountMinorUnits;

      let cEntry = mEntry.categories.get(cat);
      if (!cEntry) {
        cEntry = { category: cat, totalMinor: 0, items: [] };
        mEntry.categories.set(cat, cEntry);
      }
      cEntry.totalMinor += item.amountMinorUnits;
      cEntry.items.push(item);
    }

    return Array.from(monthMap.values())
      .sort((a, b) => b.month.localeCompare(a.month))
      .map((m) => ({
        month: m.month,
        totalMinor: m.totalMinor,
        categories: Array.from(m.categories.values()).sort((a, b) => b.totalMinor - a.totalMinor),
      }));
  }, [items]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Finance & Operations"
        title="School Expenses"
        subtitle="Log operational expenditures with custom categories and inspect monthly category-wise summaries."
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
        <AlertBanner
          variant="success"
          title="Saved successfully"
          message={savedNotice}
        />
      ) : null}

      {expensesQuery.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(expensesQuery.error)} />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Record Expense Form */}
        <Card className="lg:col-span-4">
          <CardHeader
            title="Add New Expense"
            description="Select an existing category or add a new one — new categories are automatically saved for future use."
            action={<ReceiptText className="h-4 w-4 text-teal-700" />}
          />
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
              {formErr ? <AlertBanner variant="error" message={formErr} /> : null}

              <FieldWrapper
                label="Expense Description"
                required
                error={form.formState.errors.title?.message}
              >
                <Input
                  placeholder="e.g. Monthly Electricity Bill / Generator Diesel"
                  {...form.register('title')}
                />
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
                        placeholder="New category name (e.g. Lab Chemicals)"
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

              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper
                  label="Amount (₹)"
                  required
                  error={form.formState.errors.amountRupees?.message}
                >
                  <Input
                    type="number"
                    min={1}
                    step="0.01"
                    placeholder="2500"
                    {...form.register('amountRupees', { valueAsNumber: true })}
                  />
                </FieldWrapper>
                <FieldWrapper
                  label="Date"
                  required
                  error={form.formState.errors.incurredOn?.message}
                >
                  <Input type="date" {...form.register('incurredOn')} />
                </FieldWrapper>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper label="Vendor / Payee">
                  <Input placeholder="TNEB / Local Vendor" {...form.register('vendorName')} />
                </FieldWrapper>
                <FieldWrapper label="Bill / Invoice Ref">
                  <Input placeholder="INV-2026-01" {...form.register('invoiceRef')} />
                </FieldWrapper>
              </div>

              <Button type="submit" className="w-full" isLoading={createExpense.isPending}>
                <Plus className="h-4 w-4" /> Save Expense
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
                  Total Displayed Expenses
                </p>
                <p className="tabular-nums mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
                  {formatCurrencyMinor(expensesQuery.data?.totalMinorUnits ?? 0)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="teal">{monthlyGroups.length} Month(s)</Badge>
                <Badge tone="indigo">{items.length} Entry(ies)</Badge>
                <Badge tone="slate">{categoryOptions.length} Categories</Badge>
              </div>
            </CardContent>
          </Card>

          {expensesQuery.isLoading ? (
            <div className="space-y-3">
              <SkeletonBlock className="h-32" />
              <SkeletonBlock className="h-32" />
            </div>
          ) : monthlyGroups.length === 0 ? (
            <Card>
              <CardContent className="py-10">
                <EmptyState
                  icon={<ReceiptText className="h-5 w-5" />}
                  title="No expenses recorded yet"
                  description="Add an expense on the left. Expenses will automatically appear grouped month by month and by category."
                />
              </CardContent>
            </Card>
          ) : (
            monthlyGroups.map((mGroup) => (
              <Card key={mGroup.month}>
                <CardHeader
                  title={formatMonthHeading(mGroup.month)}
                  description={`${mGroup.categories.length} categories recorded this month`}
                  action={
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-teal-700" />
                      <span className="text-base font-bold text-teal-900">
                        {formatCurrencyMinor(mGroup.totalMinor)}
                      </span>
                    </div>
                  }
                />
                <CardContent className="space-y-4">
                  {/* Category summary pills */}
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
                          {formatCurrencyMinor(catGroup.totalMinor)}
                        </span>
                        <span className="text-[11px] text-slate-500">({catGroup.items.length})</span>
                      </div>
                    ))}
                  </div>

                  {/* Category-wise itemized blocks */}
                  <div className="space-y-3">
                    {mGroup.categories.map((catGroup) => (
                      <div
                        key={catGroup.category}
                        className="overflow-hidden rounded-xl border border-slate-200/80"
                      >
                        <div className="flex items-center justify-between bg-slate-50/90 px-4 py-2 text-xs font-semibold text-slate-700">
                          <span className="flex items-center gap-1.5">
                            <Badge tone="teal">{formatCategoryLabel(catGroup.category)}</Badge>
                            <span className="text-slate-500">{catGroup.items.length} item(s)</span>
                          </span>
                          <span className="font-mono text-slate-900">
                            Subtotal: {formatCurrencyMinor(catGroup.totalMinor)}
                          </span>
                        </div>
                        <div className="divide-y divide-slate-100">
                          {catGroup.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900">{item.title}</p>
                                <p className="text-xs text-slate-500">
                                  {formatDateShort(item.incurredOn)}
                                  {item.vendorName ? ` • ${item.vendorName}` : ''}
                                  {item.invoiceRef ? ` • Ref: ${item.invoiceRef}` : ''}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                <span className="font-mono font-semibold text-slate-900">
                                  {formatCurrencyMinor(item.amountMinorUnits)}
                                </span>
                                {canDelete ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    aria-label={`Delete ${item.title}`}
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
                          ))}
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
        title="Delete Expense"
        itemName={deleteTarget?.title ?? ''}
        error={deleteErr}
        isLoading={deleteExpense.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
