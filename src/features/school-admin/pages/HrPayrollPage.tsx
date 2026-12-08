import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, FileText, Printer, X } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { formatCurrencyMinor } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import {
  useApplyLeave,
  useGeneratePayroll,
  useHrLeaves,
  usePayrollHistory,
  useStaffList,
  useUpdateLeaveStatus,
} from '../hooks/useSchoolAdmin';
import {
  generatePayrollSchema,
  hrLeaveSchema,
  type GeneratePayrollInput,
  type HrLeaveInput,
} from '../schemas/schoolAdminSchemas';

export function HrPayrollPage() {
  const { toast } = useToast();
  const staff = useStaffList();
  const leaves = useHrLeaves();
  const payrollHistory = usePayrollHistory();

  const applyLeave = useApplyLeave();
  const updateLeave = useUpdateLeaveStatus();
  const generatePayroll = useGeneratePayroll();

  const [leaveErr, setLeaveErr] = useState<string | null>(null);
  const [payErr, setPayErr] = useState<string | null>(null);

  const leaveForm = useForm<HrLeaveInput>({
    resolver: zodResolver(hrLeaveSchema),
    defaultValues: { staffId: '', leaveType: 'casual', startDate: '', endDate: '', reason: '' },
  });

  const staffNameById = new Map((staff.data ?? []).map((s) => [s.id, s.fullName]));

  const payForm = useForm<GeneratePayrollInput>({
    resolver: zodResolver(generatePayrollSchema),
    defaultValues: {
      staffId: '',
      payMonth: new Date().toISOString().slice(0, 7),
      grossMinorUnits: 5000000,
      lopDays: 0,
      pfPercentage: 12,
    },
  });

  const onLeaveSubmit = async (vals: HrLeaveInput) => {
    setLeaveErr(null);
    try {
      await applyLeave.mutateAsync(vals);
      toast({ title: 'Leave Request Submitted', variant: 'success' });
      leaveForm.reset();
    } catch (err) {
      setLeaveErr(applyApiErrorsToForm(err, leaveForm.setError));
    }
  };

  const onPayrollSubmit = async (vals: GeneratePayrollInput) => {
    setPayErr(null);
    try {
      await generatePayroll.mutateAsync(vals);
      toast({
        title: 'Payslip Generated',
        description: `Payroll calculated for ${vals.payMonth} with LOP & PF deductions.`,
        variant: 'success',
      });
    } catch (err) {
      setPayErr(applyApiErrorsToForm(err, payForm.setError));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff HR & Monthly Payroll"
        subtitle="Leave approvals, LOP/PF salary deductions, and monthly PDF payslip generation."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            title="Staff Leave Requests"
            description="Submit and approve or reject staff leave applications directly against the tenant database."
          />
          <CardContent className="space-y-5">
            <form onSubmit={leaveForm.handleSubmit(onLeaveSubmit)} className="space-y-3" noValidate>
              {leaveErr ? <AlertBanner variant="error" message={leaveErr} /> : null}
              <FieldWrapper label="Staff Member" required error={leaveForm.formState.errors.staffId?.message}>
                <SelectInput {...leaveForm.register('staffId')}>
                  <option value="">Select staff member</option>
                  {(staff.data ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.employeeCode})
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
              <div className="grid grid-cols-3 gap-2">
                <FieldWrapper label="Type" required>
                  <SelectInput {...leaveForm.register('leaveType')}>
                    <option value="casual">Casual</option>
                    <option value="sick">Sick</option>
                    <option value="earned">Earned</option>
                    <option value="lop">Loss of Pay (LOP)</option>
                  </SelectInput>
                </FieldWrapper>
                <FieldWrapper label="From" required error={leaveForm.formState.errors.startDate?.message}>
                  <Input type="date" {...leaveForm.register('startDate')} />
                </FieldWrapper>
                <FieldWrapper label="To" required error={leaveForm.formState.errors.endDate?.message}>
                  <Input type="date" {...leaveForm.register('endDate')} />
                </FieldWrapper>
              </div>
              <FieldWrapper label="Reason" required error={leaveForm.formState.errors.reason?.message}>
                <Input placeholder="Medical / Family leave" {...leaveForm.register('reason')} />
              </FieldWrapper>
              <Button type="submit" size="sm" isLoading={applyLeave.isPending}>
                Submit Leave Application
              </Button>
            </form>

            <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
              {(leaves.data ?? []).map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {l.staffName ?? (l.staffId ? staffNameById.get(l.staffId) : undefined) ?? 'Staff'} •{' '}
                      <span className="capitalize">{l.leaveType}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {l.startDate} to {l.endDate} — {l.reason}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge
                      tone={
                        l.status === 'approved'
                          ? 'emerald'
                          : l.status === 'rejected'
                            ? 'rose'
                            : 'amber'
                      }
                    >
                      {l.status}
                    </Badge>
                    {l.status === 'pending' ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void updateLeave.mutateAsync({ leaveId: l.id, status: 'approved' })}
                          aria-label="Approve leave"
                        >
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void updateLeave.mutateAsync({ leaveId: l.id, status: 'rejected' })}
                          aria-label="Reject leave"
                        >
                          <X className="h-3.5 w-3.5 text-rose-700" />
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader title="One-Click Payroll & PDF Payslip" />
          <CardContent className="space-y-5">
            <form onSubmit={payForm.handleSubmit(onPayrollSubmit)} className="space-y-3" noValidate>
              {payErr ? <AlertBanner variant="error" message={payErr} /> : null}
              <FieldWrapper label="Staff Member" required error={payForm.formState.errors.staffId?.message}>
                <SelectInput {...payForm.register('staffId')}>
                  <option value="">Select staff</option>
                  {(staff.data ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.employeeCode})
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper label="Pay Month" required error={payForm.formState.errors.payMonth?.message}>
                  <Input placeholder="2026-07" {...payForm.register('payMonth')} />
                </FieldWrapper>
                <FieldWrapper label="Gross Salary (Paise)" required error={payForm.formState.errors.grossMinorUnits?.message}>
                  <Input type="number" {...payForm.register('grossMinorUnits', { valueAsNumber: true })} />
                </FieldWrapper>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper label="LOP Days" required error={payForm.formState.errors.lopDays?.message}>
                  <Input type="number" {...payForm.register('lopDays', { valueAsNumber: true })} />
                </FieldWrapper>
                <FieldWrapper label="PF %" required error={payForm.formState.errors.pfPercentage?.message}>
                  <Input type="number" {...payForm.register('pfPercentage', { valueAsNumber: true })} />
                </FieldWrapper>
              </div>
              <Button type="submit" className="w-full" isLoading={generatePayroll.isPending}>
                <FileText className="h-4 w-4" /> Generate Monthly Payslip
              </Button>
            </form>

            {(payrollHistory.data ?? []).length > 0 ? (
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-600">Generated Payslips</p>
                {(payrollHistory.data ?? []).map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {p.staffName ?? staffNameById.get(p.staffId) ?? 'Staff'} • {p.payMonth} • Net:{' '}
                        {formatCurrencyMinor(p.netPayMinorUnits)}
                      </p>
                      <p className="text-slate-500">
                        Gross: {formatCurrencyMinor(p.grossMinorUnits)} • PF: {formatCurrencyMinor(p.pfDeductionMinor)}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => window.print()}>
                      <Printer className="h-3.5 w-3.5" /> PDF
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
