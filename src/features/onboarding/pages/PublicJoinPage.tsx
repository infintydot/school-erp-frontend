import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  GraduationCap,
  KeyRound,
  Loader2,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useTenant } from '@/app/providers/TenantContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import {
  FieldWrapper,
  Input,
  PasswordInput,
  SelectInput,
} from '@/shared/components/ui/FormControls';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { usePublicInvite } from '../hooks/useOnboarding';
import {
  staffSelfRegisterSchema,
  studentSelfRegisterSchema,
  type StaffSelfRegisterInput,
  type StudentSelfRegisterInput,
} from '../schemas/onboardingSchemas';
import { onboardingService } from '../services/onboardingService';

export function PublicJoinPage() {
  const { code: routeCode } = useParams<{ code?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { tenantSlug: ctxSlug, setTenantSlug, isSubdomainFixed, tenantInfo } = useTenant();

  const queryTenant = searchParams.get('tenant')?.trim().toLowerCase() || null;
  const effectiveTenant = isSubdomainFixed ? ctxSlug || '' : queryTenant || ctxSlug || '';

  const [manualCode, setManualCode] = useState(routeCode ?? '');
  const [manualSlug, setManualSlug] = useState(effectiveTenant);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedInfo, setSubmittedInfo] = useState<{
    applicantName: string;
    targetType: 'staff' | 'student';
    schoolName: string;
  } | null>(null);

  const inviteQuery = usePublicInvite(routeCode, effectiveTenant || null);

  const staffForm = useForm<StaffSelfRegisterInput>({
    resolver: zodResolver(staffSelfRegisterSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      employeeCode: '',
      designation: 'Teacher',
      qualification: '',
      teachingSubject: '',
      password: '',
    },
  });

  const studentForm = useForm<StudentSelfRegisterInput>({
    resolver: zodResolver(studentSelfRegisterSchema),
    defaultValues: {
      fullName: '',
      admissionNumber: '',
      rollNumber: '',
      dateOfBirth: '',
      gender: 'male',
      bloodGroup: '',
      address: '',
      parentName: '',
      parentPhone: '',
      parentEmail: '',
      parentPassword: '',
      studentEmail: '',
      studentPassword: '',
    },
  });

  const handleLookupCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = manualCode.trim().toUpperCase();
    const cleanedSlug = isSubdomainFixed ? ctxSlug || '' : manualSlug.trim().toLowerCase();
    if (!cleanedCode) return;
    if (!isSubdomainFixed && cleanedSlug) setTenantSlug(cleanedSlug);
    const qs = !isSubdomainFixed && cleanedSlug ? `?tenant=${encodeURIComponent(cleanedSlug)}` : '';
    navigate(`/join/${encodeURIComponent(cleanedCode)}${qs}`);
  };

  const onStaffSubmit = async (values: StaffSelfRegisterInput) => {
    if (!routeCode) return;
    setSubmitError(null);
    try {
      await onboardingService.registerStaffViaInvite(routeCode, values, effectiveTenant || null);
      setSubmittedInfo({
        applicantName: values.fullName,
        targetType: 'staff',
        schoolName: inviteQuery.data?.schoolName ?? 'your school',
      });
    } catch (err) {
      setSubmitError(applyApiErrorsToForm(err, staffForm.setError));
    }
  };

  const onStudentSubmit = async (values: StudentSelfRegisterInput) => {
    if (!routeCode) return;
    setSubmitError(null);
    try {
      await onboardingService.registerStudentViaInvite(routeCode, values, effectiveTenant || null);
      setSubmittedInfo({
        applicantName: values.fullName,
        targetType: 'student',
        schoolName: inviteQuery.data?.schoolName ?? 'your school',
      });
    } catch (err) {
      setSubmitError(applyApiErrorsToForm(err, studentForm.setError));
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="mb-6 flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700 text-white shadow-xs">
          <GraduationCap className="h-4.5 w-4.5" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">
            {isSubdomainFixed && tenantInfo
              ? tenantInfo.name
              : import.meta.env.VITE_APP_NAME || 'Smart School ERP'}
          </p>
          <p className="text-xs text-slate-500">School Registration Portal</p>
        </div>
      </div>

      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-hairline bg-white p-6 shadow-panel sm:p-8">
        <img src="/campus.webp" alt="" className="-mx-6 -mt-6 mb-6 h-28 w-[calc(100%+3rem)] max-w-none object-cover object-[50%_30%] sm:-mx-8 sm:-mt-8 sm:w-[calc(100%+4rem)]" />
        {submittedInfo ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Registration Submitted!</h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Thank you, <strong className="text-slate-900">{submittedInfo.applicantName}</strong>.
              Your {submittedInfo.targetType === 'staff' ? 'staff profile' : 'student & parent profile'}{' '}
              has been sent to <strong className="text-slate-900">{submittedInfo.schoolName}</strong>{' '}
              for quick verification.
            </p>
            <div className="rounded-xl border border-teal-200/80 bg-teal-50/60 p-3.5 text-xs text-teal-900">
              <ShieldCheck className="mx-auto mb-1 h-4 w-4 text-teal-700" />
              Once your School Admin or Class Teacher approves your request, you can sign in
              immediately with the email and password you just set.
            </div>
            <Link to="/login" className="block pt-2">
              <Button className="w-full">Go to Sign In</Button>
            </Link>
          </div>
        ) : !routeCode ? (
          <form onSubmit={handleLookupCode} className="space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-teal-700" />
              <h1 className="text-xl font-bold text-slate-900">Join with School Invite Code</h1>
            </div>
            <p className="text-xs text-slate-500">
              Enter the invite code shared by your School Admin or Class Teacher to register yourself.
            </p>
            {!isSubdomainFixed ? (
              <FieldWrapper label="School Workspace Slug" required>
                <Input
                  value={manualSlug}
                  onChange={(e) => setManualSlug(e.target.value)}
                  placeholder="e.g. st-marys-demo"
                />
              </FieldWrapper>
            ) : null}
            <FieldWrapper label="Invite Code" required>
              <Input
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="e.g. STU-A1B2C3 or STF-9F8E7D"
                className="font-mono uppercase"
              />
            </FieldWrapper>
            <Button type="submit" className="w-full" size="lg">
              Continue to Registration
            </Button>
            <p className="text-center text-xs text-slate-500">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-teal-700 hover:underline">
                Sign in here
              </Link>
            </p>
          </form>
        ) : inviteQuery.isLoading ? (
          <div className="flex flex-col items-center gap-3 py-10">
            <Loader2 className="h-7 w-7 animate-spin text-teal-700" />
            <p className="text-sm text-slate-600">Validating school invite link...</p>
          </div>
        ) : inviteQuery.error || !inviteQuery.data ? (
          <div className="space-y-4">
            <AlertBanner
              variant="error"
              title="Invite Link Unavailable"
              message={
                inviteQuery.error
                  ? getSafeErrorMessage(inviteQuery.error)
                  : 'This invite code is invalid, expired, or has been revoked.'
              }
            />
            <div className="flex gap-2">
              <Link to="/join" className="flex-1">
                <Button variant="outline" className="w-full">
                  Enter Another Code
                </Button>
              </Link>
              <Link to="/login" className="flex-1">
                <Button className="w-full">Back to Sign In</Button>
              </Link>
            </div>
          </div>
        ) : inviteQuery.data.targetType === 'staff' ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-teal-700" />
                  <span className="text-xs font-semibold text-teal-800">
                    {inviteQuery.data.schoolName}
                  </span>
                </div>
                <h1 className="mt-1 text-xl font-bold text-slate-900">
                  Teacher &amp; Staff Self-Registration
                </h1>
                <p className="text-xs text-slate-500">{inviteQuery.data.label}</p>
              </div>
              <Badge tone="teal">Staff Invite</Badge>
            </div>

            <form
              onSubmit={staffForm.handleSubmit(onStaffSubmit)}
              className="space-y-3.5"
              noValidate
            >
              {submitError ? <AlertBanner variant="error" message={submitError} /> : null}
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldWrapper
                  label="Full Name"
                  required
                  error={staffForm.formState.errors.fullName?.message}
                >
                  <Input placeholder="Meena Krishnan" {...staffForm.register('fullName')} />
                </FieldWrapper>
                <FieldWrapper
                  label="Work Email"
                  required
                  error={staffForm.formState.errors.email?.message}
                >
                  <Input type="email" placeholder="meena@school.edu.in" {...staffForm.register('email')} />
                </FieldWrapper>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldWrapper
                  label="Phone Number"
                  error={staffForm.formState.errors.phone?.message}
                >
                  <Input placeholder="+919876543210" {...staffForm.register('phone')} />
                </FieldWrapper>
                <FieldWrapper
                  label="Designation"
                  required
                  error={staffForm.formState.errors.designation?.message}
                >
                  <Input placeholder="Maths Teacher" {...staffForm.register('designation')} />
                </FieldWrapper>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldWrapper label="Qualification (Optional)">
                  <Input placeholder="M.Sc, B.Ed" {...staffForm.register('qualification')} />
                </FieldWrapper>
                <FieldWrapper label="Primary Subject (Optional)">
                  <Input placeholder="Mathematics" {...staffForm.register('teachingSubject')} />
                </FieldWrapper>
              </div>
              <FieldWrapper
                label="Create Your Login Password"
                required
                error={staffForm.formState.errors.password?.message}
                hint="Minimum 8 characters. Active as soon as School Admin approves your request."
              >
                <PasswordInput placeholder="Minimum 8 characters" {...staffForm.register('password')} />
              </FieldWrapper>
              <Button
                type="submit"
                size="lg"
                className="w-full"
                isLoading={staffForm.formState.isSubmitting}
              >
                <UserPlus className="h-4 w-4" /> Submit Staff Registration
              </Button>
            </form>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-teal-700" />
                  <span className="text-xs font-semibold text-teal-800">
                    {inviteQuery.data.schoolName}
                  </span>
                </div>
                <h1 className="mt-1 text-xl font-bold text-slate-900">
                  Student &amp; Parent Registration
                </h1>
                <p className="text-xs text-slate-500">
                  {inviteQuery.data.label}
                  {inviteQuery.data.className ? ` • ${inviteQuery.data.className}` : ''}
                </p>
              </div>
              <Badge tone="indigo">
                {inviteQuery.data.className ?? 'Student Admission'}
              </Badge>
            </div>

            <form
              onSubmit={studentForm.handleSubmit(onStudentSubmit)}
              className="space-y-3.5"
              noValidate
            >
              {submitError ? <AlertBanner variant="error" message={submitError} /> : null}
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                1. Student Details
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldWrapper
                  label="Student Full Name"
                  required
                  error={studentForm.formState.errors.fullName?.message}
                >
                  <Input placeholder="Arjun Kumar" {...studentForm.register('fullName')} />
                </FieldWrapper>
                <FieldWrapper label="Gender" required>
                  <SelectInput {...studentForm.register('gender')}>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </SelectInput>
                </FieldWrapper>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <FieldWrapper label="Date of Birth">
                  <Input type="date" {...studentForm.register('dateOfBirth')} />
                </FieldWrapper>
                <FieldWrapper label="Blood Group">
                  <Input placeholder="O+" {...studentForm.register('bloodGroup')} />
                </FieldWrapper>
                <FieldWrapper label="Roll No. (If Known)">
                  <Input placeholder="Optional" {...studentForm.register('rollNumber')} />
                </FieldWrapper>
              </div>
              <FieldWrapper label="Residential Address">
                <Input placeholder="Street, Area, City" {...studentForm.register('address')} />
              </FieldWrapper>

              <p className="pt-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
                2. Parent Portal Account
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldWrapper
                  label="Parent / Guardian Name"
                  required
                  error={studentForm.formState.errors.parentName?.message}
                >
                  <Input placeholder="Ramesh Kumar" {...studentForm.register('parentName')} />
                </FieldWrapper>
                <FieldWrapper
                  label="Parent Phone"
                  required
                  error={studentForm.formState.errors.parentPhone?.message}
                >
                  <Input placeholder="+919876543210" {...studentForm.register('parentPhone')} />
                </FieldWrapper>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldWrapper
                  label="Parent Email (Login ID)"
                  required
                  error={studentForm.formState.errors.parentEmail?.message}
                >
                  <Input
                    type="email"
                    placeholder="parent@example.com"
                    {...studentForm.register('parentEmail')}
                  />
                </FieldWrapper>
                <FieldWrapper
                  label="Parent Login Password"
                  required
                  error={studentForm.formState.errors.parentPassword?.message}
                >
                  <PasswordInput
                    placeholder="Minimum 8 characters"
                    {...studentForm.register('parentPassword')}
                  />
                </FieldWrapper>
              </div>

              <p className="pt-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
                3. Optional Student Portal Login
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldWrapper
                  label="Student Email (Optional)"
                  error={studentForm.formState.errors.studentEmail?.message}
                >
                  <Input
                    type="email"
                    placeholder="student@school.edu.in"
                    {...studentForm.register('studentEmail')}
                  />
                </FieldWrapper>
                <FieldWrapper
                  label="Student Password (Optional)"
                  error={studentForm.formState.errors.studentPassword?.message}
                >
                  <PasswordInput
                    placeholder="Min 8 chars if email set"
                    {...studentForm.register('studentPassword')}
                  />
                </FieldWrapper>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                isLoading={studentForm.formState.isSubmitting}
              >
                <UserPlus className="h-4 w-4" /> Submit Registration for Verification
              </Button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
