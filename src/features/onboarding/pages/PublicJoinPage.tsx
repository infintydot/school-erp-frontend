import { useState, type FormEvent, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ChevronLeft } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useTenant } from '@/app/providers/TenantContext';
import { PlatformLogo } from '@/shared/components/PlatformLogo';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, PasswordInput, SelectInput } from '@/shared/components/ui/FormControls';
import { Note } from '@/shared/components/ui/Kit';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { usePublicInvite } from '../hooks/useOnboarding';
import {
  staffSelfRegisterSchema,
  studentSelfRegisterSchema,
  type StaffSelfRegisterInput,
  type StudentSelfRegisterInput,
} from '../schemas/onboardingSchemas';
import { onboardingService } from '../services/onboardingService';

interface FormProps {
  code: string;
  tenant: string | null;
  onDone: (name: string) => void;
}

export function PublicJoinPage() {
  const { code } = useParams<{ code?: string }>();
  const [searchParams] = useSearchParams();
  const { tenantSlug, isSubdomainFixed, tenantInfo } = useTenant();
  const linkTenant = searchParams.get('tenant')?.trim().toLowerCase() || null;
  const tenant = (isSubdomainFixed ? tenantSlug : linkTenant || tenantSlug) || null;
  const [joined, setJoined] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const invite = usePublicInvite(code, tenant);
  const isStudent = invite.data?.targetType === 'student';
  const school = invite.data?.schoolName ?? (isSubdomainFixed ? tenantInfo?.name : null) ?? 'your school';

  let content: ReactNode;
  if (joined) {
    content = (
      <div className="space-y-4">
        <CheckCircle2 className="size-12 text-brand-700" />
        <h1 className="text-2xl font-bold">Sent to {school}</h1>
        <p className="text-slate-700">
          Thank you. The school now checks the details of {joined}. After they approve them, sign in with the email and password you just chose.
        </p>
        <Link to="/login" className="flex h-[52px] items-center justify-center rounded-[10px] bg-brand-700 text-base font-semibold text-white hover:bg-brand-800">
          Go to sign in
        </Link>
      </div>
    );
  } else if (!code) {
    content = <EnterCode tenant={tenant} />;
  } else if (invite.isLoading) {
    content = (
      <div role="status" aria-label="Checking your link" className="space-y-4">
        <SkeletonBlock className="h-9 w-2/3" />
        <SkeletonBlock className="h-64" />
      </div>
    );
  } else if (invite.error || !invite.data) {
    content = (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">This link does not work</h1>
        <AlertBanner variant="error" message={invite.error ? getSafeErrorMessage(invite.error) : 'The code is wrong, too old, or was switched off.'} />
        <p className="text-slate-700">Ask the school for a new link, or type the code yourself.</p>
        <Link to="/join" className="flex h-12 items-center justify-center rounded-[10px] border border-slate-300 bg-white font-semibold text-brand-700">
          Type a code
        </Link>
      </div>
    );
  } else {
    const formProps = { code, tenant, onDone: setJoined };
    content = (
      <>
        <div className="flex items-center gap-2">
          {step > 1 ? (
            <button type="button" aria-label="Back to step 1" onClick={() => setStep(1)} className="-ml-3 grid size-11 cursor-pointer place-items-center">
              <ChevronLeft className="size-6" />
            </button>
          ) : null}
          <div>
            <h1 className="text-[22px] leading-tight font-bold">Join {school}</h1>
            <p className="text-slate-600">{isStudent ? `Step ${step} of 2` : 'For teachers and staff'}</p>
          </div>
        </div>
        <Note tone="violet" className="mt-4 text-[15px]">
          <strong className="block font-semibold">
            {invite.data.label}
            {invite.data.className ? `, ${invite.data.className}` : ''}
          </strong>
          The school checks this before you can sign in.
        </Note>
        <div className="mt-5">{isStudent ? <StudentForm {...formProps} step={step} setStep={setStep} /> : <StaffForm {...formProps} />}</div>
      </>
    );
  }

  return (
    <main className="min-h-dvh bg-canvas px-5 py-6 text-[15px] sm:py-12">
      <div className="mx-auto max-w-md">
        <div className="mb-6 font-display font-bold">
          {isSubdomainFixed && tenantInfo ? tenantInfo.name : <PlatformLogo className="h-7 w-auto" />}
        </div>
        {content}
      </div>
    </main>
  );
}

function EnterCode({ tenant }: { tenant: string | null }) {
  const navigate = useNavigate();
  const { setTenantSlug, isSubdomainFixed } = useTenant();
  const [code, setCode] = useState('');
  const [school, setSchool] = useState(tenant ?? '');
  const open = (event: FormEvent) => {
    event.preventDefault();
    const invite = code.trim().toUpperCase();
    const slug = isSubdomainFixed ? '' : school.trim().toLowerCase();
    if (!invite) return;
    if (slug) setTenantSlug(slug);
    navigate(`/join/${encodeURIComponent(invite)}${slug ? `?tenant=${encodeURIComponent(slug)}` : ''}`);
  };
  return (
    <form onSubmit={open} className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Join your school</h1>
        <p className="mt-1 text-slate-600">Type the codes the school gave you.</p>
      </div>
      {!isSubdomainFixed ? (
        <FieldWrapper label="School code" htmlFor="jn-school" required>
          <Input id="jn-school" className="h-12 text-base" required autoCapitalize="none" placeholder="st-marys" value={school} onChange={(e) => setSchool(e.target.value)} />
        </FieldWrapper>
      ) : null}
      <FieldWrapper label="Invite code" htmlFor="jn-code" required>
        <Input id="jn-code" className="h-12 text-base uppercase placeholder:normal-case" required placeholder="STU-A1B2C3" value={code} onChange={(e) => setCode(e.target.value)} />
      </FieldWrapper>
      <Button type="submit" size="lg" className="h-[52px] w-full text-base">
        Next
      </Button>
      <p className="text-slate-600">
        Already joined?{' '}
        <Link to="/login" className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

const FIRST_STEP = ['fullName', 'dateOfBirth', 'gender', 'parentName', 'parentPhone', 'parentEmail'] as const;

function StudentForm({ code, tenant, onDone, step, setStep }: FormProps & { step: number; setStep: (step: number) => void }) {
  const [error, setError] = useState<string | null>(null);
  const form = useForm<StudentSelfRegisterInput>({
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
  const { errors, isSubmitting } = form.formState;
  const input = 'h-12 text-base';

  const next = async () => {
    if (!(await form.trigger(FIRST_STEP))) return;
    setStep(2);
    window.scrollTo(0, 0);
  };
  const save = async (values: StudentSelfRegisterInput) => {
    setError(null);
    try {
      await onboardingService.registerStudentViaInvite(code, values, tenant);
      onDone(values.fullName);
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError));
      // The box with the problem may be on the first step.
      if (FIRST_STEP.some((name) => form.getFieldState(name).error)) setStep(1);
    }
  };

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(event) => {
        if (step === 2) return void form.handleSubmit(save)(event);
        event.preventDefault();
        void next();
      }}
    >
      {error ? <AlertBanner variant="error" message={error} /> : null}
      {step === 1 ? (
        <>
          <h2 className="text-lg font-semibold">Your child</h2>
          <FieldWrapper label="Full name" htmlFor="jn-name" required error={errors.fullName ? 'Enter the full name' : undefined}>
            <Input id="jn-name" className={input} hasError={Boolean(errors.fullName)} {...form.register('fullName')} />
          </FieldWrapper>
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Date of birth" htmlFor="jn-dob" error={errors.dateOfBirth?.message}>
              <Input id="jn-dob" type="date" className={input} {...form.register('dateOfBirth')} />
            </FieldWrapper>
            <FieldWrapper label="Gender" htmlFor="jn-gender">
              <SelectInput id="jn-gender" className={input} {...form.register('gender')}>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </SelectInput>
            </FieldWrapper>
          </div>
          <h2 className="pt-1 text-lg font-semibold">You</h2>
          <FieldWrapper label="Your name" htmlFor="jn-parent" required error={errors.parentName ? 'Enter your name' : undefined}>
            <Input id="jn-parent" autoComplete="name" className={input} hasError={Boolean(errors.parentName)} {...form.register('parentName')} />
          </FieldWrapper>
          <FieldWrapper label="Phone" htmlFor="jn-phone" required error={errors.parentPhone ? 'Enter your phone number' : undefined}>
            <Input id="jn-phone" type="tel" autoComplete="tel" className={input} hasError={Boolean(errors.parentPhone)} {...form.register('parentPhone')} />
          </FieldWrapper>
          <FieldWrapper label="Email" htmlFor="jn-email" required hint="You sign in with this." error={errors.parentEmail?.message}>
            <Input id="jn-email" type="email" autoComplete="email" className={input} hasError={Boolean(errors.parentEmail)} {...form.register('parentEmail')} />
          </FieldWrapper>
          <Button type="submit" size="lg" className="h-[52px] w-full text-base">
            Next: choose a password
          </Button>
        </>
      ) : (
        <>
          <FieldWrapper label="Your password" htmlFor="jn-password" required hint="At least 8 characters." error={errors.parentPassword ? 'Use at least 8 characters' : undefined}>
            <PasswordInput id="jn-password" autoComplete="new-password" className={input} hasError={Boolean(errors.parentPassword)} {...form.register('parentPassword')} />
          </FieldWrapper>
          <div className="space-y-4 rounded-[18px] bg-slate-100 p-4">
            <div>
              <h2 className="text-lg font-semibold">A login for your child</h2>
              <p className="text-slate-600">You can leave this empty.</p>
            </div>
            <FieldWrapper label="Child’s email" htmlFor="jn-semail" error={errors.studentEmail?.message}>
              <Input id="jn-semail" type="email" autoComplete="off" className={input} hasError={Boolean(errors.studentEmail)} {...form.register('studentEmail')} />
            </FieldWrapper>
            <FieldWrapper label="Child’s password" htmlFor="jn-spassword" error={errors.studentPassword?.message}>
              <PasswordInput id="jn-spassword" autoComplete="new-password" className={input} hasError={Boolean(errors.studentPassword)} {...form.register('studentPassword')} />
            </FieldWrapper>
          </div>
          <div className="space-y-4 rounded-[18px] bg-slate-100 p-4">
            <div>
              <h2 className="text-lg font-semibold">If you know it</h2>
              <p className="text-slate-600">The school can also add this later.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FieldWrapper label="Blood group" htmlFor="jn-blood" error={errors.bloodGroup?.message}>
                <Input id="jn-blood" className={input} {...form.register('bloodGroup')} />
              </FieldWrapper>
              <FieldWrapper label="Roll number" htmlFor="jn-roll" error={errors.rollNumber?.message}>
                <Input id="jn-roll" className={input} {...form.register('rollNumber')} />
              </FieldWrapper>
            </div>
            <FieldWrapper label="Home address" htmlFor="jn-address" error={errors.address?.message}>
              <Input id="jn-address" autoComplete="street-address" className={input} {...form.register('address')} />
            </FieldWrapper>
          </div>
          <Button type="submit" size="lg" className="h-[52px] w-full text-base" isLoading={isSubmitting}>
            Send to the school
          </Button>
        </>
      )}
    </form>
  );
}

function StaffForm({ code, tenant, onDone }: FormProps) {
  const [error, setError] = useState<string | null>(null);
  const form = useForm<StaffSelfRegisterInput>({
    resolver: zodResolver(staffSelfRegisterSchema),
    defaultValues: { fullName: '', email: '', phone: '', employeeCode: '', designation: '', qualification: '', teachingSubject: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;
  const input = 'h-12 text-base';
  const save = async (values: StaffSelfRegisterInput) => {
    setError(null);
    try {
      await onboardingService.registerStaffViaInvite(code, values, tenant);
      onDone(values.fullName);
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError));
    }
  };
  return (
    <form noValidate className="space-y-4" onSubmit={form.handleSubmit(save)}>
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <FieldWrapper label="Your name" htmlFor="js-name" required error={errors.fullName ? 'Enter your name' : undefined}>
        <Input id="js-name" autoComplete="name" className={input} hasError={Boolean(errors.fullName)} {...form.register('fullName')} />
      </FieldWrapper>
      <FieldWrapper label="Phone" htmlFor="js-phone" error={errors.phone?.message}>
        <Input id="js-phone" type="tel" autoComplete="tel" className={input} {...form.register('phone')} />
      </FieldWrapper>
      <FieldWrapper label="Your job" htmlFor="js-job" required error={errors.designation ? 'Enter your job' : undefined}>
        <Input id="js-job" placeholder="Maths teacher" className={input} hasError={Boolean(errors.designation)} {...form.register('designation')} />
      </FieldWrapper>
      <div className="grid grid-cols-2 gap-3">
        <FieldWrapper label="Subject you teach" htmlFor="js-subject">
          <Input id="js-subject" className={input} {...form.register('teachingSubject')} />
        </FieldWrapper>
        <FieldWrapper label="Qualification" htmlFor="js-qualification">
          <Input id="js-qualification" placeholder="M.Sc, B.Ed" className={input} {...form.register('qualification')} />
        </FieldWrapper>
      </div>
      <FieldWrapper label="Email" htmlFor="js-email" required hint="You sign in with this." error={errors.email?.message}>
        <Input id="js-email" type="email" autoComplete="email" className={input} hasError={Boolean(errors.email)} {...form.register('email')} />
      </FieldWrapper>
      <FieldWrapper label="Choose a password" htmlFor="js-password" required hint="At least 8 characters." error={errors.password ? 'Use at least 8 characters' : undefined}>
        <PasswordInput id="js-password" autoComplete="new-password" className={input} hasError={Boolean(errors.password)} {...form.register('password')} />
      </FieldWrapper>
      <Button type="submit" size="lg" className="h-[52px] w-full text-base" isLoading={isSubmitting}>
        Send to the school
      </Button>
    </form>
  );
}
