import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '@/shared/components/ui/Primitives';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { canDeleteImportant } from '@/shared/types/auth';
import { HolidaysTab } from '../components/hr/HolidaysTab';
import { LeaveBalancesTab } from '../components/hr/LeaveBalancesTab';
import { PayrollTab } from '../components/hr/PayrollTab';
import { SalariesTab } from '../components/hr/SalariesTab';
import { StaffTodayTab } from '../components/hr/StaffTodayTab';
import {
  useApplyLeave,
  usePayrollHistory,
  useRecordStaffAttendance,
  useSalaryStructures,
  useStaffAttendance,
  useStaffList,
} from '../hooks/useSchoolAdmin';
import { hrLeaveSchema, type HrLeaveInput } from '../schemas/schoolAdminSchemas';
import type { StaffAttendanceItem } from '../types/schoolAdminTypes';

const TABS = ['attendance', 'payroll', 'leaves', 'holidays', 'salaries'] as const;
const pad = (value: number) => String(value).padStart(2, '0');
const monthLabelOf = (month: string) =>
  new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T00:00:00Z`));

export function HrPayrollPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const canDeletePayroll = canDeleteImportant(user, 'hr');
  const canSubmitOnBehalf =
    Boolean(user?.effectiveRoles.includes('HR')) ||
    (Boolean(user?.effectiveRoles.includes('SUB_ADMIN')) &&
      !user?.effectiveRoles.includes('SCHOOL_ADMIN'));

  const activeTab = TABS.find((tab) => tab === searchParams.get('tab')) ?? 'attendance';
  const handleTabChange = (nextTab: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  };

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const [attendanceDate, setAttendanceDate] = useState(todayIso);
  const [month, setMonth] = useState(todayIso.slice(0, 7));
  const [timeFor, setTimeFor] = useState<string | null>(null);
  const [addingLeave, setAddingLeave] = useState(false);
  const [confirmingAll, setConfirmingAll] = useState(false);
  const [salaryFor, setSalaryFor] = useState('');

  const staff = useStaffList();
  const salaries = useSalaryStructures();
  const history = usePayrollHistory();
  const withSlip = new Set((history.data ?? []).filter((p) => p.payMonth === month).map((p) => p.staffId));
  const withSalary = new Set((salaries.data ?? []).map((s) => s.staffId));
  const missingSlips =
    salaries.data && history.data
      ? (staff.data ?? []).filter((s) => s.isActive !== false && withSalary.has(s.id) && !withSlip.has(s.id)).length
      : 0;
  const months = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(Date.UTC(now.getFullYear(), now.getMonth() - i, 1));
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="HR & payroll"
        actions={
          activeTab === 'attendance' ? (
            <>
              <label htmlFor="hr-date" className="text-sm font-semibold">
                Date
              </label>
              <Input
                id="hr-date"
                type="date"
                className="h-11 w-auto"
                value={attendanceDate}
                max={todayIso}
                onChange={(e) => setAttendanceDate(e.target.value || todayIso)}
              />
              <Button size="lg" variant="outline" onClick={() => setTimeFor('')}>
                Enter a time by hand
              </Button>
            </>
          ) : activeTab === 'payroll' ? (
            <>
              <label htmlFor="hr-month" className="text-sm font-semibold">
                Month
              </label>
              <SelectInput id="hr-month" className="h-11" value={month} onChange={(e) => setMonth(e.target.value)}>
                {months.map((m) => (
                  <option key={m} value={m}>
                    {monthLabelOf(m)}
                  </option>
                ))}
              </SelectInput>
              {missingSlips > 0 ? (
                <Button size="lg" onClick={() => setConfirmingAll(true)}>
                  Create {missingSlips} {missingSlips === 1 ? 'payslip' : 'payslips'}
                </Button>
              ) : null}
            </>
          ) : null
        }
      />
      <TabsRoot value={activeTab} onValueChange={handleTabChange} className="space-y-5">
        <TabsList>
          <TabsTrigger value="attendance">Staff today</TabsTrigger>
          <TabsTrigger value="payroll">Payroll</TabsTrigger>
          <TabsTrigger value="leaves">Leave balances</TabsTrigger>
          <TabsTrigger value="holidays">Holidays</TabsTrigger>
          <TabsTrigger value="salaries">Salaries &amp; documents</TabsTrigger>
        </TabsList>
        <TabsContent value="attendance">
          <StaffTodayTab
            key={attendanceDate}
            date={attendanceDate}
            isToday={attendanceDate === todayIso}
            onAddLeave={canSubmitOnBehalf ? () => setAddingLeave(true) : undefined}
            onEditTime={setTimeFor}
          />
        </TabsContent>
        <TabsContent value="payroll">
          <PayrollTab
            key={month}
            month={month}
            monthLabel={monthLabelOf(month)}
            confirmingAll={confirmingAll}
            onCloseConfirm={() => setConfirmingAll(false)}
            onAddSalary={(staffId) => {
              setSalaryFor(staffId);
              handleTabChange('salaries');
            }}
            canDelete={canDeletePayroll}
          />
        </TabsContent>
        <TabsContent value="leaves">
          <LeaveBalancesTab onAnswer={() => handleTabChange('attendance')} />
        </TabsContent>
        <TabsContent value="holidays">
          <HolidaysTab />
        </TabsContent>
        <TabsContent value="salaries">
          <SalariesTab staffId={salaryFor} onStaffId={setSalaryFor} canDelete={canDeletePayroll} />
        </TabsContent>
      </TabsRoot>

      <Modal open={timeFor !== null} onOpenChange={(open) => !open && setTimeFor(null)} title="Enter a time by hand">
        {timeFor !== null ? <TimeForm initialDate={attendanceDate} staffId={timeFor} onDone={() => setTimeFor(null)} /> : null}
      </Modal>
      <Modal open={addingLeave} onOpenChange={setAddingLeave} title="Add leave">
        <LeaveForm today={todayIso} onDone={() => setAddingLeave(false)} />
      </Modal>
    </div>
  );
}

function TimeForm({ initialDate, staffId, onDone }: { initialDate: string; staffId: string; onDone: () => void }) {
  const { toast } = useToast();
  const staff = useStaffList();
  const recordAttendance = useRecordStaffAttendance();
  const [attendanceDate, setAttendanceDate] = useState(initialDate);
  const records = useStaffAttendance({ date: attendanceDate });
  const staffList = useMemo(() => staff.data ?? [], [staff.data]);
  const staffNameById = useMemo(() => new Map(staffList.map((s) => [s.id, s.fullName])), [staffList]);
  const saved = (records.data ?? []).find((r) => r.staffId === staffId);
  const [attStaffId, setAttStaffId] = useState(staffId);
  const [attCheckIn, setAttCheckIn] = useState(saved?.checkInTime ?? '08:45');
  const [attCheckOut, setAttCheckOut] = useState(saved?.checkOutTime ?? '');
  const [attStatus, setAttStatus] = useState<StaffAttendanceItem['status']>(saved?.status ?? 'present');
  const [attRemarks, setAttRemarks] = useState(saved?.remarks ?? '');
  const [attErr, setAttErr] = useState<string | null>(null);

  const handleAttendanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAttErr(null);
    if (!attStaffId) {
      setAttErr('Choose a staff member first.');
      return;
    }
    try {
      await recordAttendance.mutateAsync({
        staffId: attStaffId,
        attendanceDate,
        checkInTime: attStatus === 'absent' || attStatus === 'on_leave' ? null : attCheckIn || null,
        checkOutTime: attStatus === 'absent' || attStatus === 'on_leave' ? null : attCheckOut || null,
        status: attStatus,
        remarks: attRemarks.trim() || null,
      });
      toast({ title: `Saved for ${staffNameById.get(attStaffId) ?? 'staff member'}`, variant: 'success' });
      onDone();
    } catch (err) {
      setAttErr(getSafeErrorMessage(err));
    }
  };

  return (
                <form onSubmit={handleAttendanceSubmit} className="space-y-3">
                  {attErr ? <AlertBanner variant="error" message={attErr} /> : null}
                  <div className="grid grid-cols-2 gap-3">
                    <FieldWrapper label="Date" required>
                      <Input
                        type="date"
                        value={attendanceDate}
                        onChange={(e) => setAttendanceDate(e.target.value)}
                      />
                    </FieldWrapper>
                    <FieldWrapper label="Status" required>
                      <SelectInput
                        value={attStatus}
                        onChange={(e) => setAttStatus(e.target.value as StaffAttendanceItem['status'])}
                      >
                        <option value="present">Present</option>
                        <option value="late">Late</option>
                        <option value="half_day">Half Day</option>
                        <option value="absent">Absent</option>
                        <option value="on_leave">On Leave</option>
                      </SelectInput>
                    </FieldWrapper>
                  </div>
                  <FieldWrapper label="Staff member" required>
                    <SelectInput value={attStaffId} onChange={(e) => setAttStaffId(e.target.value)}>
                      <option value="">Select staff member</option>
                      {staffList.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.fullName} ({s.employeeCode})
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                  <div className="grid grid-cols-2 gap-3">
                    <FieldWrapper label="In">
                      <Input
                        type="time"
                        value={attCheckIn}
                        onChange={(e) => setAttCheckIn(e.target.value)}
                      />
                    </FieldWrapper>
                    <FieldWrapper label="Out">
                      <Input
                        type="time"
                        value={attCheckOut}
                        onChange={(e) => setAttCheckOut(e.target.value)}
                      />
                    </FieldWrapper>
                  </div>
                  <FieldWrapper label="Note (optional)">
                    <Input
                      value={attRemarks}
                      onChange={(e) => setAttRemarks(e.target.value)}
                      placeholder="e.g. On time / Morning bus duty"
                    />
                  </FieldWrapper>
                  <Button type="submit" className="w-full" isLoading={recordAttendance.isPending}>
                    Save
                  </Button>
                </form>
  );
}

function LeaveForm({ today: todayIso, onDone }: { today: string; onDone: () => void }) {
  const { toast } = useToast();
  const staff = useStaffList();
  const applyLeave = useApplyLeave();
  const staffList = staff.data ?? [];
  const [leaveErr, setLeaveErr] = useState<string | null>(null);
  const leaveForm = useForm<HrLeaveInput>({
    resolver: zodResolver(hrLeaveSchema),
    defaultValues: { staffId: '', leaveType: 'casual', startDate: todayIso, endDate: todayIso, reason: '' },
  });

  const onLeaveSubmit = async (vals: HrLeaveInput) => {
    setLeaveErr(null);
    try {
      await applyLeave.mutateAsync(vals);
      toast({ title: 'Leave request added', variant: 'success' });
      onDone();
    } catch (err) {
      setLeaveErr(applyApiErrorsToForm(err, leaveForm.setError));
    }
  };

  return (
                  <form onSubmit={leaveForm.handleSubmit(onLeaveSubmit)} className="space-y-3" noValidate>
                    {leaveErr ? <AlertBanner variant="error" message={leaveErr} /> : null}
                    <FieldWrapper label="Staff member" required error={leaveForm.formState.errors.staffId?.message}>
                      <SelectInput {...leaveForm.register('staffId')}>
                        <option value="">Select staff member</option>
                        {staffList.map((s) => (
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
                          <option value="lop">Unpaid</option>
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
                    <Button type="submit" className="w-full" isLoading={applyLeave.isPending}>
                      Add leave
                    </Button>
                  </form>
  );
}
