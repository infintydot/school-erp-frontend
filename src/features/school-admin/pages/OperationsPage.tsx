import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Package, Receipt } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import {
  useCreateExpense,
  useCreateInventoryItem,
  useExpensesList,
  useInventoryList,
} from '../hooks/useSchoolAdmin';
import {
  createExpenseSchema,
  createInventorySchema,
  type CreateExpenseInput,
  type CreateInventoryInput,
} from '../schemas/schoolAdminSchemas';

export function OperationsPage() {
  const { toast } = useToast();
  const expenses = useExpensesList();
  const inventory = useInventoryList();
  const createExpense = useCreateExpense();
  const createInventory = useCreateInventoryItem();

  const [expErr, setExpErr] = useState<string | null>(null);
  const [invErr, setInvErr] = useState<string | null>(null);

  const expForm = useForm<CreateExpenseInput>({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: {
      title: '',
      category: 'electricity',
      amountMinorUnits: 500000,
      incurredOn: new Date().toISOString().slice(0, 10),
      notes: '',
    },
  });

  const invForm = useForm<CreateInventoryInput>({
    resolver: zodResolver(createInventorySchema),
    defaultValues: {
      sku: '',
      name: '',
      category: 'uniform',
      quantity: 50,
      reorderLevel: 10,
      unitPriceMinorUnits: 85000,
    },
  });

  const onExpSubmit = async (vals: CreateExpenseInput) => {
    setExpErr(null);
    try {
      await createExpense.mutateAsync(vals);
      toast({ title: 'Expense Recorded', description: vals.title, variant: 'success' });
      expForm.reset({ ...vals, title: '', notes: '' });
    } catch (err) {
      setExpErr(applyApiErrorsToForm(err, expForm.setError));
    }
  };

  const onInvSubmit = async (vals: CreateInventoryInput) => {
    setInvErr(null);
    try {
      await createInventory.mutateAsync(vals);
      toast({ title: 'Inventory SKU Added', description: vals.name, variant: 'success' });
      invForm.reset({ ...vals, sku: '', name: '' });
    } catch (err) {
      setInvErr(applyApiErrorsToForm(err, invForm.setError));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expenses & Inventory"
        subtitle="Track EB/fuel/repair maintenance expenses and uniform, book, library & sports stock levels."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader title="Maintenance Expenses" action={<Receipt className="h-4 w-4 text-teal-700" />} />
          <CardContent className="space-y-4">
            <form onSubmit={expForm.handleSubmit(onExpSubmit)} className="space-y-3" noValidate>
              {expErr ? <AlertBanner variant="error" message={expErr} /> : null}
              <FieldWrapper label="Title" required error={expForm.formState.errors.title?.message}>
                <Input placeholder="EB Monthly Bill" {...expForm.register('title')} />
              </FieldWrapper>
              <div className="grid grid-cols-3 gap-2">
                <FieldWrapper label="Category" required>
                  <SelectInput {...expForm.register('category')}>
                    <option value="electricity">Electricity</option>
                    <option value="bus_fuel">Bus Fuel</option>
                    <option value="maintenance">Maintenance &amp; Repairs</option>
                    <option value="supplies">Supplies &amp; Stationery</option>
                    <option value="other">Other</option>
                  </SelectInput>
                </FieldWrapper>
                <FieldWrapper label="Amount (Paise)" required error={expForm.formState.errors.amountMinorUnits?.message}>
                  <Input type="number" {...expForm.register('amountMinorUnits', { valueAsNumber: true })} />
                </FieldWrapper>
                <FieldWrapper label="Date" required>
                  <Input type="date" {...expForm.register('incurredOn')} />
                </FieldWrapper>
              </div>
              <Button type="submit" size="sm" isLoading={createExpense.isPending}>
                Record Expense
              </Button>
            </form>

            <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
              {(expenses.data ?? []).map((e) => (
                <div key={e.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{e.title}</p>
                    <p className="text-xs text-slate-500 capitalize">
                      {e.category.replace('_', ' ')} • {formatDateShort(e.incurredOn)}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-slate-800">
                    {formatCurrencyMinor(e.amountMinorUnits)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader title="Uniform, Book & Asset Inventory" action={<Package className="h-4 w-4 text-teal-700" />} />
          <CardContent className="space-y-4">
            <form onSubmit={invForm.handleSubmit(onInvSubmit)} className="space-y-3" noValidate>
              {invErr ? <AlertBanner variant="error" message={invErr} /> : null}
              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper label="SKU" required error={invForm.formState.errors.sku?.message}>
                  <Input placeholder="UNI-M-01" {...invForm.register('sku')} />
                </FieldWrapper>
                <FieldWrapper label="Item Name" required error={invForm.formState.errors.name?.message}>
                  <Input placeholder="School Blazer (M)" {...invForm.register('name')} />
                </FieldWrapper>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <FieldWrapper label="Category" required>
                  <SelectInput {...invForm.register('category')}>
                    <option value="uniform">Uniform</option>
                    <option value="book">Book</option>
                    <option value="library_asset">Library Asset</option>
                    <option value="sports_asset">Sports Asset</option>
                    <option value="lab_equipment">Lab Equipment</option>
                  </SelectInput>
                </FieldWrapper>
                <FieldWrapper label="Qty" required>
                  <Input type="number" {...invForm.register('quantity', { valueAsNumber: true })} />
                </FieldWrapper>
                <FieldWrapper label="Reorder Level" required>
                  <Input type="number" {...invForm.register('reorderLevel', { valueAsNumber: true })} />
                </FieldWrapper>
              </div>
              <Button type="submit" size="sm" isLoading={createInventory.isPending}>
                Add Inventory SKU
              </Button>
            </form>

            <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
              {(inventory.data ?? []).map((item) => {
                const isLow = item.quantity <= item.reorderLevel;
                return (
                  <div key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="font-mono text-xs text-slate-500">
                        {item.sku} • {item.category}
                      </p>
                    </div>
                    <Badge tone={isLow ? 'rose' : 'emerald'}>
                      Qty: {item.quantity} {isLow ? '(Low Stock)' : ''}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
