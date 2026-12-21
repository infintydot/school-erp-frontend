import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Building2,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import { useToast } from '@/app/providers/ToastContext';
import { authService } from '@/features/auth/services/authService';
import { loginSchema, type LoginInput } from '@/features/auth/schemas/authSchema';
import { PlatformLogo } from '@/shared/components/PlatformLogo';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { getDefaultRouteForRole } from '@/shared/types/auth';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Input, PasswordInput } from '@/shared/components/ui/FormControls';

export function LoginPage() {
  const { isAuthenticated, activeRole, refreshSession } = useAuth();
  const { tenantSlug, setTenantSlug, tenantInfo, error: tenantError, isSubdomainFixed } = useTenant();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [formError, setFormError] = useState<string | null>(null);
  const [showSchoolCodeInput, setShowSchoolCodeInput] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      tenantSlug: tenantSlug ?? '',
    },
  });

  const watchedSlug = useWatch({ control, name: 'tenantSlug' });

  useEffect(() => {
    if (isAuthenticated && activeRole) {
      navigate(getDefaultRouteForRole(activeRole), { replace: true });
    }
  }, [isAuthenticated, activeRole, navigate]);

  const onSubmit = async (values: LoginInput) => {
    setFormError(null);

    const effectiveSlug = isSubdomainFixed ? tenantSlug : values.tenantSlug?.trim().toLowerCase() || tenantSlug || null;

    if (effectiveSlug && effectiveSlug !== tenantSlug) {
      setTenantSlug(effectiveSlug);
    }

    try {
      await authService.signInWithEmail({
        email: values.email,
        password: values.password,
        tenantSlug: effectiveSlug,
        skipTenantHeader: !effectiveSlug,
      });

      const me = await refreshSession(effectiveSlug);
      if (!me) {
        setFormError('Unable to verify a school account. Use your school credentials and check the school code.');
        return;
      }

      toast({
        title: 'Welcome back',
        description: `Signed in as ${me.fullName}`,
        variant: 'success',
      });

      navigate(getDefaultRouteForRole(me.primaryRole), { replace: true });
    } catch (err) {
      const msg = applyApiErrorsToForm(
        err,
        setError,
        new Set(['email', 'password', 'tenantSlug']),
      );
      setFormError(msg);
    }
  };

  return (
    <main className="grid min-h-dvh grid-rows-[auto_auto_1fr] bg-white lg:grid-cols-[minmax(0,1fr)_56%] lg:grid-rows-[auto_1fr] lg:p-5">
      <div className="flex items-center justify-center lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:px-6">
        <img
          src="/login-campus-hd.webp"
          width={1536}
          height={1024}
          alt=""
          fetchPriority="high"
          className="h-auto w-[min(90%,27svh)] brightness-[1.02] lg:w-full lg:max-w-[820px]"
        />
      </div>
      <header className="row-start-1 flex items-center justify-between gap-4 px-5 py-5 sm:px-10 lg:col-start-1">
          <div className="flex min-w-0 items-center gap-2.5 font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            {isSubdomainFixed ? (
              <>
                <img src={tenantInfo?.logoUrl || '/pwa-icon.svg'} alt="" className="size-9 shrink-0 object-contain" />
                {tenantInfo?.name ?? tenantSlug ?? 'School Portal'}
              </>
            ) : (
              <PlatformLogo animated className="h-8 w-auto" />
            )}
          </div>

            <a
              href="/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-2 text-[13px] font-medium text-slate-600 hover:text-brand-700 hover:underline"
            >
              <BookOpen className="h-3.5 w-3.5" />
              User guide
            </a>
            <a href="/ai-privacy" target="_blank" rel="noopener noreferrer" className="shrink-0 text-[13px] font-medium text-slate-600 hover:text-brand-700 hover:underline">
              AI and privacy
            </a>
      </header>
      <div className="flex items-center justify-center px-5 py-8 sm:px-10 lg:col-start-1 lg:justify-start lg:pb-16">
        <div className="w-full max-w-[410px]">
          <h1 className="font-display text-[34px] leading-tight font-bold tracking-[-0.03em] text-slate-900 sm:text-[42px]">
            Sign in
          </h1>
          <p className="mt-2 text-base text-slate-600">
            Use the email and password from your school.
          </p>

          {!isSubdomainFixed && tenantInfo && (
            <p className="mt-4 flex items-center gap-2 text-sm font-medium text-brand-700">
              <Building2 className="size-4 shrink-0" />
              {tenantInfo.name}
            </p>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5 [&_input]:h-12 [&_input]:bg-white [&_input]:text-base sm:[&_input]:text-sm [&_label]:text-sm" noValidate>
            {formError ? <AlertBanner variant="error" message={formError} /> : null}
            {tenantError &&
            (isSubdomainFixed || (showSchoolCodeInput && watchedSlug === tenantSlug)) ? (
              <AlertBanner
                variant="warning"
                title="School Workspace Lookup"
                message={tenantError}
              />
            ) : null}

            {!isSubdomainFixed && showSchoolCodeInput ? (
              <FieldWrapper
                label="School code (optional)"
                htmlFor="tenantSlug"
                error={errors.tenantSlug?.message}
                hint="Use this to select a specific school before signing in."
              >
                <div className="flex gap-2">
                  <Input
                    id="tenantSlug"
                    placeholder="e.g. st-marys-demo"
                    hasError={Boolean(errors.tenantSlug)}
                    {...register('tenantSlug')}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    className="h-12"
                    onClick={() => {
                      const slug = watchedSlug?.trim().toLowerCase();
                      if (slug) setTenantSlug(slug);
                    }}
                  >
                    Verify
                  </Button>
                </div>
              </FieldWrapper>
            ) : null}

            <FieldWrapper
              label="Email address"
              htmlFor="email"
              required
              error={errors.email?.message}
            >
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@school.edu.in"
                hasError={Boolean(errors.email)}
                {...register('email')}
              />
            </FieldWrapper>

            <FieldWrapper
              label="Password"
              htmlFor="password"
              required
              error={errors.password?.message}
            >
              <PasswordInput
                id="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                hasError={Boolean(errors.password)}
                {...register('password')}
              />
            </FieldWrapper>

            <Button type="submit" className="h-12 w-full" size="lg" isLoading={isSubmitting}>
              Sign in <ArrowRight className="ml-1 size-4" />
            </Button>

              <div className="space-y-6 text-center">
                {!isSubdomainFixed ? (
                  <div className="w-full">
                    <button
                      type="button"
                      aria-expanded={showSchoolCodeInput}
                      onClick={() => setShowSchoolCodeInput((v) => !v)}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-slate-600 hover:text-brand-700"
                    >
                      {showSchoolCodeInput
                        ? 'Hide school code'
                        : 'Use a school code'}
                      <ChevronDown className={showSchoolCodeInput ? 'size-4 rotate-180' : 'size-4'} />
                    </button>
                  </div>
                ) : null}
                <div className="border-t border-slate-200 pt-5 text-sm text-slate-600">
                  Have an invite code?{' '}
                  <Link
                    to={
                      isSubdomainFixed
                        ? '/join'
                        : `/join${(watchedSlug?.trim().toLowerCase() || tenantSlug) ? `?tenant=${encodeURIComponent(watchedSlug?.trim().toLowerCase() || tenantSlug || '')}` : ''}`
                    }
                    className="font-semibold text-brand-700 hover:text-brand-800 hover:underline"
                  >
                    Join your school
                  </Link>
                </div>
              </div>
          </form>
        </div>
      </div>
    </main>
  );
}
