import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarDays, Send, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import {
  useApplyLeave,
  useDeleteLeave,
  useMyLeaveBalance,
  useMyLeaves,
} from '@/features/school-admin/hooks/useSchoolAdmin';
import { hrLeaveSchema, type HrLeaveInput } from '@/features/school-admin/schemas/schoolAdminSchemas';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { applyApiErrorsToForm } from '@/shared/lib/validation';

export function MyLeavesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const myStaffId = user?.staffId ?? '';

  const myLeaves = useMyLeaves(Boolean(myStaffId));
  const myBalance = useMyLeaveBalance(new Date().getFullYear(), Boolean(myStaffId));
  const applyLeave = useApplyLeave();
  const deleteLeave = useDeleteLeave();

  const [formErr, setFormErr] = useState<string | null>(null);
  const todayIso = new Date().toISOString().slice(0, 10);

  const form = useForm<HrLeaveInput>({
    resolver: zodResolver(hrLeaveSchema),
    defaultValues: {
      staffId: myStaffId,
      leaveType: 'casual',
      startDate: todayIso,
      endDate: todayIso,
      reason: '',
    },
  });

  useEffect(() => {
    if (myStaffId && !form.getValues('staffId')) {
      form.setValue('staffId', myStaffId);
    }
  }, [myStaffId, form]);

  const onSubmit = async (vals: HrLeaveInput) => {
    setFormErr(null);
    if (!myStaffId) {
      setFormErr('Your account is not linked to a staff profile yet.');
      return;
    }
    try {
      await applyLeave.mutateAsync({ ...vals, staffId: myStaffId });
      toast({
        title: 'Leave Request Submitted',
        description: 'Your leave application has been sent for HR / Admin approval.',
        variant: 'success',
      });
      form.reset({
        staffId: myStaffId,
        leaveType: 'casual',
        startDate: todayIso,
        endDate: todayIso,
        reason: '',
      });
    } catch (err) {
      setFormErr(applyApiErrorsToForm(err, form.setError));
    }
  };

  const bal = myBalance.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Staff Self-Service"
        title="My Leaves & Applications"
        subtitle="Check your annual leave balances and submit leave requests for HR / School Admin approval."
      />

      {!myStaffId ? (
        <AlertBanner
          variant="warning"
          title="Staff Profile Not Linked"
          message="Your login account is not linked to a staff profile yet. Ask your School Admin to link your staff record before applying for leave."
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Casual Leave"
          value={`${Math.max(0, (bal?.casualQuota ?? 12) - (bal?.casualUsed ?? 0))} left`}
          subtext={`${bal?.casualUsed ?? 0} of ${bal?.casualQuota ?? 12} used`}
          icon={<CalendarDays className="h-5 w-5" />}
          tone="teal"
        />
        <StatCard
          label="Sick Leave"
          value={`${Math.max(0, (bal?.sickQuota ?? 10) - (bal?.sickUsed ?? 0))} left`}
          subtext={`${bal?.sickUsed ?? 0} of ${bal?.sickQuota ?? 10} used`}
          icon={<CalendarDays className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Earned Leave"
          value={`${Math.max(0, (bal?.earnedQuota ?? 15) - (bal?.earnedUsed ?? 0))} left`}
          subtext={`${bal?.earnedUsed ?? 0} of ${bal?.earnedQuota ?? 15} used`}
          icon={<CalendarDays className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          label="Loss of Pay (LOP)"
          value={bal?.lopDays ?? 0}
          subtext="Approved LOP days this year"
          icon={<CalendarDays className="h-5 w-5" />}
          tone="rose"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title="Apply for Leave"
            description="Submit a casual, sick, earned, or LOP leave request."
          />
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
              {formErr ? <AlertBanner variant="error" message={formErr} /> : null}
              <div className="grid grid-cols-3 gap-2">
                <FieldWrapper label="Type" required>
                  <SelectInput {...form.register('leaveType')}>
                    <option value="casual">Casual</option>
                    <option value="sick">Sick</option>
                    <option value="earned">Earned</option>
                    <option value="lop">Loss of Pay (LOP)</option>
                  </SelectInput>
                </FieldWrapper>
                <FieldWrapper label="From" required error={form.formState.errors.startDate?.message}>
                  <Input type="date" {...form.register('startDate')} />
                </FieldWrapper>
                <FieldWrapper label="To" required error={form.formState.errors.endDate?.message}>
                  <Input type="date" {...form.register('endDate')} />
                </FieldWrapper>
              </div>
              <FieldWrapper label="Reason" required error={form.formState.errors.reason?.message}>
                <Input placeholder="Medical / Family leave" {...form.register('reason')} />
              </FieldWrapper>
              <Button
                type="submit"
                className="w-full"
                isLoading={applyLeave.isPending}
                disabled={!myStaffId}
              >
                <Send className="h-4 w-4" /> Submit Leave Request
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="My Leave History"
            description="Track approval status or withdraw pending leave applications."
          />
          <CardContent className="divide-y divide-slate-100 p-0">
            {myLeaves.isLoading ? (
              <div className="p-5">
                <SkeletonBlock className="h-28" />
              </div>
            ) : (myLeaves.data ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">
                You have not submitted any leave requests yet.
              </p>
            ) : (
              (myLeaves.data ?? []).map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-2 px-5 py-3">
                  <div>
                    <p className="text-sm font-semibold capitalize text-slate-900">
                      {l.leaveType} Leave ({l.daysCount ?? 1} day(s))
                    </p>
                    <p className="text-xs text-slate-500">
                      {l.startDate} to {l.endDate} — {l.reason}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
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
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Withdraw pending leave"
                        onClick={async () => {
                          try {
                            await deleteLeave.mutateAsync(l.id);
                            toast({
                              title: 'Leave Withdrawn',
                              description: 'Pending leave request removed.',
                              variant: 'success',
                            });
                          } catch (err) {
                            toast({
                              title: 'Action Failed',
                              description: getSafeErrorMessage(err),
                              variant: 'error',
                            });
                          }
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
