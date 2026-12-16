import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Banknote,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  FolderOpen,
  LogIn,
  LogOut,
  Plus,
  Printer,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '@/shared/components/ui/Primitives';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { canDeleteImportant, getRoleLabel } from '@/shared/types/auth';
import { StaffDocumentsModal } from '../components/StaffDocumentsModal';
import {
  useApplyLeave,
  useCreateHoliday,
  useDeleteHoliday,
  useDeleteLeave,
  useDeletePayrollRun,
  useDeleteStaffAttendance,
  useGeneratePayroll,
  useHolidays,
  useHrLeaveBalances,
  useHrLeaves,
  useMarkPayrollPaid,
  usePayrollHistory,
  useRecordStaffAttendance,
  useSalaryStructures,
  useStaffAttendance,
  useStaffList,
  useUpdateLeaveStatus,
  useUpsertSalaryStructure,
} from '../hooks/useSchoolAdmin';
import {
  generatePayrollSchema,
  hrLeaveSchema,
  type GeneratePayrollInput,
  type HrLeaveInput,
} from '../schemas/schoolAdminSchemas';
import type { StaffAttendanceItem, StaffMemberItem } from '../types/schoolAdminTypes';

function getCurrentHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function HrPayrollPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const canDeletePayroll = canDeleteImportant(user, 'hr');
  const canSubmitOnBehalf =
    Boolean(user?.effectiveRoles.includes('HR')) ||
    (Boolean(user?.effectiveRoles.includes('SUB_ADMIN')) &&
      !user?.effectiveRoles.includes('SCHOOL_ADMIN'));

  const rawTab = searchParams.get('tab');
  const activeTab: 'attendance' | 'leaves' | 'payroll' | 'holidays' =
    rawTab === 'leaves' || rawTab === 'payroll' || rawTab === 'holidays' ? rawTab : 'attendance';
  const handleTabChange = (nextTab: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  };

  const todayIso = new Date().toISOString().slice(0, 10);
  const [attendanceDate, setAttendanceDate] = useState(todayIso);
  const [attStaffId, setAttStaffId] = useState('');
  const [attCheckIn, setAttCheckIn] = useState('08:45');
  const [attCheckOut, setAttCheckOut] = useState('16:30');
  const [attStatus, setAttStatus] = useState<StaffAttendanceItem['status']>('present');
  const [attRemarks, setAttRemarks] = useState('');
  const [attErr, setAttErr] = useState<string | null>(null);

  const [salStaffId, setSalStaffId] = useState('');
  const [basicRupees, setBasicRupees] = useState(30000);
  const [hraRupees, setHraRupees] = useState(12000);
  const [allowancesRupees, setAllowancesRupees] = useState(8000);
  const [salPfPct, setSalPfPct] = useState(12);
  const [salEsiPct, setSalEsiPct] = useState(0);
  const [salTaxRupees, setSalTaxRupees] = useState(0);
  const [bankAccount, setBankAccount] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [salErr, setSalErr] = useState<string | null>(null);

  const [holidayName, setHolidayName] = useState('');
  const [holidayDate, setHolidayDate] = useState(todayIso);
  const [holidayType, setHolidayType] = useState<'public' | 'school' | 'optional'>('school');
  const [holidayDesc, setHolidayDesc] = useState('');
  const [holidayErr, setHolidayErr] = useState<string | null>(null);

  const [leaveErr, setLeaveErr] = useState<string | null>(null);
  const [payErr, setPayErr] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'attendance' | 'leave' | 'payroll' | 'holiday';
    id: string;
    label: string;
  } | null>(null);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);
  const [docsStaff, setDocsStaff] = useState<StaffMemberItem | null>(null);

  const staff = useStaffList();
  const attendanceQuery = useStaffAttendance({ date: attendanceDate });
  const leaves = useHrLeaves();
  const leaveBalances = useHrLeaveBalances();
  const salaryStructures = useSalaryStructures();
  const holidays = useHolidays();
  const payrollHistory = usePayrollHistory();

  const recordAttendance = useRecordStaffAttendance();
  const deleteAttendance = useDeleteStaffAttendance();
  const applyLeave = useApplyLeave();
  const updateLeave = useUpdateLeaveStatus();
  const deleteLeave = useDeleteLeave();
  const upsertSalary = useUpsertSalaryStructure();
  const generatePayroll = useGeneratePayroll();
  const markPayrollPaid = useMarkPayrollPaid();
  const deletePayroll = useDeletePayrollRun();
  const createHoliday = useCreateHoliday();
  const deleteHoliday = useDeleteHoliday();

  const staffList = useMemo(() => staff.data ?? [], [staff.data]);
  const staffNameById = useMemo(
    () => new Map(staffList.map((s) => [s.id, s.fullName])),
    [staffList],
  );
  const salaryByStaffId = useMemo(
    () => new Map((salaryStructures.data ?? []).map((s) => [s.staffId, s])),
    [salaryStructures.data],
  );
  const attendanceByStaffId = useMemo(
    () => new Map((attendanceQuery.data ?? []).map((a) => [a.staffId, a])),
    [attendanceQuery.data],
  );

  const leaveForm = useForm<HrLeaveInput>({
    resolver: zodResolver(hrLeaveSchema),
    defaultValues: { staffId: '', leaveType: 'casual', startDate: todayIso, endDate: todayIso, reason: '' },
  });

  const payForm = useForm<GeneratePayrollInput>({
    resolver: zodResolver(generatePayrollSchema),
    defaultValues: {
      staffId: '',
      payMonth: new Date().toISOString().slice(0, 7),
      grossRupees: 50000,
      lopDays: 0,
      pfPercentage: 12,
    },
  });

  const handleSelectSalaryStaff = (staffId: string) => {
    setSalStaffId(staffId);
    const existing = salaryByStaffId.get(staffId);
    if (existing) {
      setBasicRupees(Math.round(existing.basicMinorUnits / 100));
      setHraRupees(Math.round(existing.hraMinorUnits / 100));
      setAllowancesRupees(Math.round(existing.allowancesMinorUnits / 100));
      setSalPfPct(existing.pfPercentage);
      setSalEsiPct(existing.esiPercentage);
      setSalTaxRupees(Math.round(existing.taxMinorUnits / 100));
      setBankAccount(existing.bankAccountNumber ?? '');
      setBankIfsc(existing.bankIfsc ?? '');
      setPanNumber(existing.panNumber ?? '');
    }
  };

  const handlePayrollStaffChange = (staffId: string) => {
    payForm.setValue('staffId', staffId);
    const structure = salaryByStaffId.get(staffId);
    if (structure) {
      const grossMinor =
        structure.basicMinorUnits + structure.hraMinorUnits + structure.allowancesMinorUnits;
      payForm.setValue('grossRupees', Math.round(grossMinor / 100));
      payForm.setValue('pfPercentage', structure.pfPercentage);
    }
  };

  const handleQuickPunch = async (staffId: string, type: 'in' | 'out') => {
    const now = getCurrentHHMM();
    const existing = attendanceByStaffId.get(staffId);
    try {
      await recordAttendance.mutateAsync({
        staffId,
        attendanceDate,
        checkInTime: type === 'in' ? now : existing?.checkInTime ?? now,
        checkOutTime: type === 'out' ? now : existing?.checkOutTime ?? null,
        status: existing?.status ?? 'present',
        remarks: existing?.remarks ?? null,
      });
      const label = `${staffNameById.get(staffId) ?? 'Staff'} ${type === 'in' ? 'Checked In' : 'Checked Out'} at ${now}`;
      setSavedNotice(label);
      toast({ title: 'Saved successfully', description: label, variant: 'success' });
    } catch (err) {
      toast({ title: 'Attendance Error', description: getSafeErrorMessage(err), variant: 'error' });
    }
  };

  const handleAttendanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAttErr(null);
    if (!attStaffId) {
      setAttErr('Please select a staff member.');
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
      const msg = `Attendance saved for ${staffNameById.get(attStaffId) ?? 'Staff'} on ${attendanceDate}.`;
      setSavedNotice(msg);
      toast({ title: 'Saved successfully', description: msg, variant: 'success' });
      setAttRemarks('');
    } catch (err) {
      setAttErr(getSafeErrorMessage(err));
    }
  };

  const onLeaveSubmit = async (vals: HrLeaveInput) => {
    setLeaveErr(null);
    try {
      await applyLeave.mutateAsync(vals);
      const msg = `Leave application submitted for ${staffNameById.get(vals.staffId) ?? 'Staff'}.`;
      setSavedNotice(msg);
      toast({ title: 'Saved successfully', description: msg, variant: 'success' });
      leaveForm.reset({ staffId: '', leaveType: 'casual', startDate: todayIso, endDate: todayIso, reason: '' });
    } catch (err) {
      setLeaveErr(applyApiErrorsToForm(err, leaveForm.setError));
    }
  };

  const handleSaveSalaryStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalErr(null);
    if (!salStaffId) {
      setSalErr('Select a staff member to configure salary structure.');
      return;
    }
    try {
      await upsertSalary.mutateAsync({
        staffId: salStaffId,
        payload: {
          basicRupees,
          hraRupees,
          allowancesRupees,
          pfPercentage: salPfPct,
          esiPercentage: salEsiPct,
          taxRupees: salTaxRupees,
          bankAccountNumber: bankAccount.trim() || undefined,
          bankIfsc: bankIfsc.trim().toUpperCase() || undefined,
          panNumber: panNumber.trim().toUpperCase() || undefined,
        },
      });
      const msg = `Salary structure saved for ${staffNameById.get(salStaffId) ?? 'Staff'}.`;
      setSavedNotice(msg);
      toast({ title: 'Saved successfully', description: msg, variant: 'success' });
    } catch (err) {
      setSalErr(getSafeErrorMessage(err));
    }
  };

  const onPayrollSubmit = async (vals: GeneratePayrollInput) => {
    setPayErr(null);
    try {
      await generatePayroll.mutateAsync(vals);
      const msg = `Payroll generated for ${staffNameById.get(vals.staffId) ?? 'Staff'} (${vals.payMonth}).`;
      setSavedNotice(msg);
      toast({ title: 'Saved successfully', description: msg, variant: 'success' });
    } catch (err) {
      setPayErr(applyApiErrorsToForm(err, payForm.setError));
    }
  };

  const handleCreateHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    setHolidayErr(null);
    if (holidayName.trim().length < 2) {
      setHolidayErr('Enter a holiday name.');
      return;
    }
    try {
      await createHoliday.mutateAsync({
        name: holidayName.trim(),
        holidayDate,
        holidayType,
        description: holidayDesc.trim() || undefined,
      });
      const msg = `Holiday "${holidayName.trim()}" saved successfully.`;
      setSavedNotice(msg);
      toast({ title: 'Saved successfully', description: msg, variant: 'success' });
      setHolidayName('');
      setHolidayDesc('');
    } catch (err) {
      setHolidayErr(getSafeErrorMessage(err));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteErr(null);
    try {
      if (deleteTarget.kind === 'attendance') {
        await deleteAttendance.mutateAsync(deleteTarget.id);
      } else if (deleteTarget.kind === 'leave') {
        await deleteLeave.mutateAsync(deleteTarget.id);
      } else if (deleteTarget.kind === 'payroll') {
        await deletePayroll.mutateAsync(deleteTarget.id);
      } else {
        await deleteHoliday.mutateAsync(deleteTarget.id);
      }
      toast({ title: 'Deleted successfully', description: deleteTarget.label, variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteErr(getSafeErrorMessage(err));
    }
  };

  const presentTodayCount = (attendanceQuery.data ?? []).filter(
    (a) => a.status === 'present' || a.status === 'late' || a.status === 'half_day',
  ).length;
  const pendingLeavesCount = (leaves.data ?? []).filter((l) => l.status === 'pending').length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="People Operations"
        title="HR, Attendance & Payroll"
        subtitle="Track staff check-in/out hours, leave balances, salary profiles, holidays, and monthly payslips."
      />

      {savedNotice ? (
        <AlertBanner variant="success" title="Saved successfully" message={savedNotice} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Active Staff"
          value={staffList.length}
          icon={<Users className="h-5 w-5" />}
          tone="teal"
        />
        <StatCard
          label={`Present (${formatDateShort(attendanceDate)})`}
          value={presentTodayCount}
          subtext={`${(attendanceQuery.data ?? []).length} entries logged`}
          icon={<Clock className="h-5 w-5" />}
          tone="emerald"
        />
        <StatCard
          label="Pending Leave Requests"
          value={pendingLeavesCount}
          subtext={`${(leaves.data ?? []).length} total leaves`}
          icon={<Calendar className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Payroll Runs"
          value={(payrollHistory.data ?? []).length}
          subtext={`${(salaryStructures.data ?? []).length} salary profiles set`}
          icon={<Banknote className="h-5 w-5" />}
          tone="indigo"
        />
      </div>

      <TabsRoot value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="attendance">
              <Clock className="h-3.5 w-3.5" /> In &amp; Out Attendance
            </TabsTrigger>
            <TabsTrigger value="leaves">
              <Calendar className="h-3.5 w-3.5" /> Leaves &amp; Balances ({pendingLeavesCount})
            </TabsTrigger>
            <TabsTrigger value="payroll">
              <Banknote className="h-3.5 w-3.5" /> Salary &amp; Payroll
            </TabsTrigger>
            <TabsTrigger value="holidays">
              <Users className="h-3.5 w-3.5" /> Holidays &amp; HR Roster
            </TabsTrigger>
          </TabsList>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => navigate('/school-admin/directory?tab=staff')}
          >
            Staff &amp; Role Directory →
          </Button>
        </div>

        {/* TAB 1: Staff In & Out Attendance */}
        <TabsContent value="attendance" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader
                title="Record Staff In & Out"
                description="Log manual check-in / check-out times or status for any staff member."
              />
              <CardContent>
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
                  <FieldWrapper label="Staff Member" required>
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
                    <FieldWrapper label="Check-In Time">
                      <Input
                        type="time"
                        value={attCheckIn}
                        onChange={(e) => setAttCheckIn(e.target.value)}
                      />
                    </FieldWrapper>
                    <FieldWrapper label="Check-Out Time">
                      <Input
                        type="time"
                        value={attCheckOut}
                        onChange={(e) => setAttCheckOut(e.target.value)}
                      />
                    </FieldWrapper>
                  </div>
                  <FieldWrapper label="Remarks (Optional)">
                    <Input
                      value={attRemarks}
                      onChange={(e) => setAttRemarks(e.target.value)}
                      placeholder="e.g. On time / Morning bus duty"
                    />
                  </FieldWrapper>
                  <Button type="submit" className="w-full" isLoading={recordAttendance.isPending}>
                    <Clock className="h-4 w-4" /> Save In / Out Attendance
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader
                title={`Quick In / Out Punch Board — ${formatDateShort(attendanceDate)}`}
                description="One-click Mark In or Mark Out for every staff member with automatic working-hours calculation."
              />
              <CardContent className="p-0">
                {staff.isLoading || attendanceQuery.isLoading ? (
                  <div className="p-5"><SkeletonBlock className="h-32" /></div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-hairline bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Staff</th>
                          <th className="px-4 py-3">In / Out</th>
                          <th className="px-4 py-3">Hours</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Quick Punch</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {staffList.map((st) => {
                          const rec = attendanceByStaffId.get(st.id);
                          return (
                            <tr key={st.id}>
                              <td className="px-4 py-2.5">
                                <p className="font-semibold text-slate-900">{st.fullName}</p>
                                <p className="font-mono text-[11px] text-slate-500">
                                  {st.employeeCode} • {getRoleLabel(st.primaryRole)}
                                </p>
                              </td>
                              <td className="px-4 py-2.5 font-mono text-xs text-slate-700">
                                {rec?.checkInTime ?? '--:--'} → {rec?.checkOutTime ?? '--:--'}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-xs text-slate-700">
                                {rec?.workingHours != null ? `${rec.workingHours}h` : '—'}
                              </td>
                              <td className="px-4 py-2.5">
                                <Badge
                                  tone={
                                    rec?.status === 'present'
                                      ? 'emerald'
                                      : rec?.status === 'late' || rec?.status === 'half_day'
                                        ? 'amber'
                                        : rec?.status === 'absent'
                                          ? 'rose'
                                          : 'slate'
                                  }
                                >
                                  {rec ? rec.status.replace('_', ' ') : 'Not marked'}
                                </Badge>
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <div className="inline-flex items-center gap-1">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => void handleQuickPunch(st.id, 'in')}
                                    disabled={recordAttendance.isPending}
                                  >
                                    <LogIn className="h-3 w-3 text-emerald-700" /> In
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => void handleQuickPunch(st.id, 'out')}
                                    disabled={recordAttendance.isPending}
                                  >
                                    <LogOut className="h-3 w-3 text-indigo-700" /> Out
                                  </Button>
                                  {rec ? (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      aria-label={`Delete attendance for ${st.fullName}`}
                                      onClick={() => {
                                        setDeleteErr(null);
                                        setDeleteTarget({
                                          kind: 'attendance',
                                          id: rec.id,
                                          label: `${st.fullName} attendance on ${rec.attendanceDate}`,
                                        });
                                      }}
                                    >
                                      <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                                    </Button>
                                  ) : null}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 2: Leaves & Balances */}
        <TabsContent value="leaves" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            {canSubmitOnBehalf ? (
              <Card className="lg:col-span-5">
                <CardHeader
                  title="Submit Leave Request"
                  description="Apply casual, sick, earned, or LOP leave on behalf of staff."
                />
                <CardContent>
                  <form onSubmit={leaveForm.handleSubmit(onLeaveSubmit)} className="space-y-3" noValidate>
                    {leaveErr ? <AlertBanner variant="error" message={leaveErr} /> : null}
                    <FieldWrapper label="Staff Member" required error={leaveForm.formState.errors.staffId?.message}>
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
                    <Button type="submit" className="w-full" isLoading={applyLeave.isPending}>
                      Submit Leave Application
                    </Button>
                  </form>
                </CardContent>
              </Card>
            ) : null}

            <Card className={canSubmitOnBehalf ? 'lg:col-span-7' : 'lg:col-span-12'}>
              <CardHeader
                title="Leave Applications & Approvals"
                description={
                  canSubmitOnBehalf
                    ? 'Approve, reject, or delete mistaken leave requests.'
                    : 'Review staff-submitted leave applications — approve, reject, or remove entries.'
                }
              />
              <CardContent className="divide-y divide-slate-100 p-0">
                {(leaves.data ?? []).length === 0 ? (
                  <p className="p-6 text-center text-sm text-slate-500">No leave requests yet.</p>
                ) : (
                  (leaves.data ?? []).map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-2 px-5 py-3">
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
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Delete leave"
                          onClick={() => {
                            setDeleteErr(null);
                            setDeleteTarget({
                              kind: 'leave',
                              id: l.id,
                              label: `${l.staffName ?? 'Staff'} leave (${l.startDate})`,
                            });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Staff Leave Balances"
              description="Annual leave quota usage across Casual (12), Sick (10), Earned (15), and Loss of Pay (LOP)."
            />
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Staff</th>
                      <th className="px-5 py-3">Casual</th>
                      <th className="px-5 py-3">Sick</th>
                      <th className="px-5 py-3">Earned</th>
                      <th className="px-5 py-3">LOP Days</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(leaveBalances.data ?? []).map((b) => (
                      <tr key={b.staffId}>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900">{b.staffName}</p>
                          <p className="font-mono text-xs text-slate-500">{b.employeeCode}</p>
                        </td>
                        <td className="px-5 py-3 font-mono text-xs">
                          {b.casualUsed} / {b.casualQuota}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs">
                          {b.sickUsed} / {b.sickQuota}
                        </td>
                        <td className="px-5 py-3 font-mono text-xs">
                          {b.earnedUsed} / {b.earnedQuota}
                        </td>
                        <td className="px-5 py-3">
                          <Badge tone={b.lopDays > 0 ? 'rose' : 'emerald'}>{b.lopDays} days</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: Salary Structures & Monthly Payroll */}
        <TabsContent value="payroll" className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader
              title="Staff Salary Structure"
              description="Configure Basic, HRA, Allowances, PF %, ESI %, Tax, and Bank/PAN details per staff member."
            />
            <CardContent>
              <form onSubmit={handleSaveSalaryStructure} className="space-y-3">
                {salErr ? <AlertBanner variant="error" message={salErr} /> : null}
                <FieldWrapper label="Staff Member" required>
                  <SelectInput
                    value={salStaffId}
                    onChange={(e) => handleSelectSalaryStaff(e.target.value)}
                  >
                    <option value="">Select staff member</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({s.employeeCode})
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>
                <div className="grid grid-cols-3 gap-2">
                  <FieldWrapper label="Basic (₹)" required>
                    <Input
                      type="number"
                      min={0}
                      value={basicRupees}
                      onChange={(e) => setBasicRupees(Number(e.target.value) || 0)}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="HRA (₹)" required>
                    <Input
                      type="number"
                      min={0}
                      value={hraRupees}
                      onChange={(e) => setHraRupees(Number(e.target.value) || 0)}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Allowances (₹)" required>
                    <Input
                      type="number"
                      min={0}
                      value={allowancesRupees}
                      onChange={(e) => setAllowancesRupees(Number(e.target.value) || 0)}
                    />
                  </FieldWrapper>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <FieldWrapper label="PF %">
                    <Input
                      type="number"
                      min={0}
                      max={25}
                      value={salPfPct}
                      onChange={(e) => setSalPfPct(Number(e.target.value) || 0)}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="ESI %">
                    <Input
                      type="number"
                      min={0}
                      max={10}
                      step="0.25"
                      value={salEsiPct}
                      onChange={(e) => setSalEsiPct(Number(e.target.value) || 0)}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Tax / TDS (₹)">
                    <Input
                      type="number"
                      min={0}
                      value={salTaxRupees}
                      onChange={(e) => setSalTaxRupees(Number(e.target.value) || 0)}
                    />
                  </FieldWrapper>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <FieldWrapper label="Bank Account">
                    <Input
                      placeholder="Account No."
                      value={bankAccount}
                      onChange={(e) => setBankAccount(e.target.value)}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="IFSC Code">
                    <Input
                      placeholder="SBIN0001234"
                      className="uppercase"
                      value={bankIfsc}
                      onChange={(e) => setBankIfsc(e.target.value)}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="PAN Number">
                    <Input
                      placeholder="ABCDE1234F"
                      className="uppercase"
                      value={panNumber}
                      onChange={(e) => setPanNumber(e.target.value)}
                    />
                  </FieldWrapper>
                </div>
                <div className="rounded-xl border border-teal-100 bg-teal-50/50 px-3 py-2 text-xs text-teal-900">
                  Monthly Gross:{' '}
                  <strong>
                    {formatCurrencyMinor((basicRupees + hraRupees + allowancesRupees) * 100)}
                  </strong>
                </div>
                <Button type="submit" className="w-full" isLoading={upsertSalary.isPending}>
                  Save Salary Structure
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader
              title="Generate Monthly Payroll & Payslips"
              description="Selecting a staff member auto-loads their saved salary structure."
            />
            <CardContent className="space-y-5">
              <form onSubmit={payForm.handleSubmit(onPayrollSubmit)} className="space-y-3" noValidate>
                {payErr ? <AlertBanner variant="error" message={payErr} /> : null}
                <FieldWrapper label="Staff Member" required error={payForm.formState.errors.staffId?.message}>
                  <SelectInput
                    value={payForm.watch('staffId')}
                    onChange={(e) => handlePayrollStaffChange(e.target.value)}
                  >
                    <option value="">Select staff</option>
                    {staffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.fullName} ({s.employeeCode})
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>
                <div className="grid grid-cols-2 gap-3">
                  <FieldWrapper label="Pay Month" required error={payForm.formState.errors.payMonth?.message}>
                    <Input type="month" {...payForm.register('payMonth')} />
                  </FieldWrapper>
                  <FieldWrapper label="Gross Salary (₹)" required error={payForm.formState.errors.grossRupees?.message}>
                    <Input type="number" min={1} {...payForm.register('grossRupees', { valueAsNumber: true })} />
                  </FieldWrapper>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <FieldWrapper label="LOP Days" required error={payForm.formState.errors.lopDays?.message}>
                    <Input type="number" min={0} max={31} {...payForm.register('lopDays', { valueAsNumber: true })} />
                  </FieldWrapper>
                  <FieldWrapper label="PF %" required error={payForm.formState.errors.pfPercentage?.message}>
                    <Input type="number" min={0} max={25} {...payForm.register('pfPercentage', { valueAsNumber: true })} />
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
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-semibold text-slate-900">
                            {p.staffName ?? staffNameById.get(p.staffId) ?? 'Staff'} • {p.payMonth}
                          </p>
                          <Badge tone={p.status === 'paid' ? 'emerald' : 'amber'}>
                            {p.status ?? 'finalized'}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-slate-600">
                          Net: <strong className="text-teal-900">{formatCurrencyMinor(p.netPayMinorUnits)}</strong> •
                          Gross: {formatCurrencyMinor(p.grossMinorUnits)} • PF: {formatCurrencyMinor(p.pfDeductionMinor)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {p.status !== 'paid' ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            isLoading={markPayrollPaid.isPending}
                            onClick={async () => {
                              try {
                                await markPayrollPaid.mutateAsync(p.id);
                                toast({ title: 'Marked as Paid', variant: 'success' });
                              } catch (err) {
                                toast({
                                  title: 'Failed',
                                  description: getSafeErrorMessage(err),
                                  variant: 'error',
                                });
                              }
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Mark Paid
                          </Button>
                        ) : null}
                        <Button size="sm" variant="outline" onClick={() => window.print()}>
                          <Printer className="h-3.5 w-3.5" /> PDF
                        </Button>
                        {canDeletePayroll ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label="Delete payroll run"
                            onClick={() => {
                              setDeleteErr(null);
                              setDeleteTarget({
                                kind: 'payroll',
                                id: p.id,
                                label: `${p.staffName ?? 'Staff'} payroll (${p.payMonth})`,
                              });
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: Holidays & HR Roster */}
        <TabsContent value="holidays" className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader
              title="School Holiday Calendar"
              description="Publish public, school, or optional holidays."
            />
            <CardContent className="space-y-4">
              <form onSubmit={handleCreateHoliday} className="space-y-3">
                {holidayErr ? <AlertBanner variant="error" message={holidayErr} /> : null}
                <FieldWrapper label="Holiday Name" required>
                  <Input
                    value={holidayName}
                    onChange={(e) => setHolidayName(e.target.value)}
                    placeholder="e.g. Pongal / Independence Day"
                  />
                </FieldWrapper>
                <div className="grid grid-cols-2 gap-3">
                  <FieldWrapper label="Date" required>
                    <Input
                      type="date"
                      value={holidayDate}
                      onChange={(e) => setHolidayDate(e.target.value)}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Type" required>
                    <SelectInput
                      value={holidayType}
                      onChange={(e) =>
                        setHolidayType(e.target.value as 'public' | 'school' | 'optional')
                      }
                    >
                      <option value="public">Public Holiday</option>
                      <option value="school">School Holiday</option>
                      <option value="optional">Optional Holiday</option>
                    </SelectInput>
                  </FieldWrapper>
                </div>
                <FieldWrapper label="Description (Optional)">
                  <Input
                    value={holidayDesc}
                    onChange={(e) => setHolidayDesc(e.target.value)}
                    placeholder="Notes for staff & parents"
                  />
                </FieldWrapper>
                <Button type="submit" className="w-full" isLoading={createHoliday.isPending}>
                  <Plus className="h-4 w-4" /> Add Holiday
                </Button>
              </form>

              <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
                {(holidays.data ?? []).length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500">No holidays added yet.</p>
                ) : (
                  (holidays.data ?? []).map((h) => (
                    <div key={h.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">{h.name}</p>
                        <p className="text-slate-500">
                          {formatDateShort(h.holidayDate)}
                          {h.description ? ` • ${h.description}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge tone="indigo">{h.holidayType}</Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${h.name}`}
                          onClick={() => {
                            setDeleteErr(null);
                            setDeleteTarget({
                              kind: 'holiday',
                              id: h.id,
                              label: `${h.name} (${h.holidayDate})`,
                            });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader
              title="HR Staff Roster Overview"
              description="Complete directory of school employees, roles, and configured salary profiles."
            />
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Employee</th>
                      <th className="px-4 py-3">Role &amp; Dept</th>
                      <th className="px-4 py-3">Contact</th>
                      <th className="px-4 py-3 text-right">Monthly Gross</th>
                      <th className="px-4 py-3 text-right">KYC Docs</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {staffList.map((st) => {
                      const sal = salaryByStaffId.get(st.id);
                      const grossMinor = sal
                        ? sal.basicMinorUnits + sal.hraMinorUnits + sal.allowancesMinorUnits
                        : null;
                      const docCount = st.documentsCount ?? st.documents?.length ?? 0;
                      return (
                        <tr key={st.id}>
                          <td className="px-4 py-2.5">
                            <p className="font-semibold text-slate-900">{st.fullName}</p>
                            <p className="font-mono text-xs text-slate-500">
                              {st.employeeCode} • {st.designation}
                            </p>
                          </td>
                          <td className="px-4 py-2.5">
                            <Badge tone="teal">{getRoleLabel(st.primaryRole)}</Badge>
                            {st.department ? (
                              <span className="ml-1 text-xs text-slate-500">{st.department}</span>
                            ) : null}
                          </td>
                          <td className="px-4 py-2.5 text-xs text-slate-600">
                            <p>{st.email}</p>
                            {st.phone ? <p className="text-[11px] text-slate-500">{st.phone}</p> : null}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold text-slate-900">
                            {grossMinor != null ? formatCurrencyMinor(grossMinor) : 'Not set'}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setDocsStaff(st)}
                            >
                              <FolderOpen className="h-3.5 w-3.5" />
                              {docCount > 0 ? `${docCount} file(s)` : 'Docs'}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </TabsRoot>

      <StaffDocumentsModal
        staff={docsStaff}
        onOpenChange={(o) => !o && setDocsStaff(null)}
        canManage={true}
        canDelete={canDeletePayroll}
      />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Confirm Delete"
        itemName={deleteTarget?.label ?? ''}
        error={deleteErr}
        isLoading={
          deleteAttendance.isPending ||
          deleteLeave.isPending ||
          deletePayroll.isPending ||
          deleteHoliday.isPending
        }
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
