import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Building2, GraduationCap, Link2, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import { useToast } from '@/app/providers/ToastContext';
import { authService } from '@/features/auth/services/authService';
import { loginSchema, type LoginInput } from '@/features/auth/schemas/authSchema';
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
  const [loginMode, setLoginMode] = useState<'school' | 'platform'>('school');
  const effectiveLoginMode: 'school' | 'platform' = isSubdomainFixed ? 'school' : loginMode;

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      tenantSlug: tenantSlug ?? '',
      isPlatformOwner: false,
    },
  });

  const watchedSlug = watch('tenantSlug');

  useEffect(() => {
    if (isAuthenticated && activeRole) {
      navigate(getDefaultRouteForRole(activeRole), { replace: true });
    }
  }, [isAuthenticated, activeRole, navigate]);

  const handleModeChange = (mode: 'school' | 'platform') => {
    if (isSubdomainFixed) return;
    setLoginMode(mode);
    setFormError(null);
    setValue('isPlatformOwner', mode === 'platform');
  };

  const onSubmit = async (values: LoginInput) => {
    setFormError(null);

    const effectiveSlug =
      effectiveLoginMode === 'platform'
        ? null
        : isSubdomainFixed
          ? tenantSlug
          : values.tenantSlug?.trim().toLowerCase() || tenantSlug;

    if (effectiveLoginMode === 'school' && !effectiveSlug) {
      setError('tenantSlug', {
        type: 'manual',
        message: 'Enter your school workspace slug (e.g. st-marys-demo)',
      });
      return;
    }

    if (effectiveLoginMode === 'school' && effectiveSlug && effectiveSlug !== tenantSlug) {
      setTenantSlug(effectiveSlug);
    }

    try {
      await authService.signInWithEmail({
        email: values.email,
        password: values.password,
        tenantSlug: effectiveSlug,
        skipTenantHeader: effectiveLoginMode === 'platform',
      });

      const me = await refreshSession(effectiveSlug);
      if (!me) {
        setFormError('Session could not be verified. Check your school workspace and try again.');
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
    <div className="grid min-h-dvh lg:grid-cols-12">
      {/* Left Calm Brand Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-teal-900 p-10 text-white lg:col-span-5 lg:flex">
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-white/15 backdrop-blur-xs">
            {isSubdomainFixed && tenantInfo?.logoUrl ? (
              <img
                src={tenantInfo.logoUrl}
                alt={tenantInfo.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <GraduationCap className="h-5 w-5 text-teal-100" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold tracking-wide">
              {isSubdomainFixed && tenantInfo
                ? tenantInfo.name
                : import.meta.env.VITE_APP_NAME || 'Smart School ERP'}
            </p>
            <p className="text-xs text-teal-200">
              {isSubdomainFixed ? 'Official School Portal' : 'Multi-Tenant SaaS Platform'}
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-700 bg-teal-800/70 px-3 py-1 text-xs font-medium text-teal-100">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            AI Adaptive Learning & Zero-Leak Security
          </div>
          <h1 className="text-3xl leading-tight font-bold">
            One calm workspace for your entire school community.
          </h1>
          <p className="text-sm leading-relaxed text-teal-100/90">
            Dedicated schema isolation per school, HttpOnly secure cookies, bias-free fee
            isolation for teachers, and real-time parent &amp; student PWA workflows.
          </p>

          <div className="grid gap-3 pt-2 text-xs text-teal-100">
            <div className="flex items-center gap-2.5 rounded-xl bg-white/10 p-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-300" />
              <span>HttpOnly Session Cookies — zero tokens stored in browser storage</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl bg-white/10 p-3">
              <Building2 className="h-4 w-4 shrink-0 text-amber-300" />
              <span>Multi-Tenant RBAC across Super Admin, Admin, Teachers, Students &amp; Parents</span>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-teal-300">
          Powered by Better Auth &bull; Schema-per-Tenant Architecture
        </p>
      </div>

      {/* Right Sign-In Card */}
      <div className="flex items-center justify-center bg-[#f8faf8] p-5 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-teal-700 text-white">
                {isSubdomainFixed && tenantInfo?.logoUrl ? (
                  <img
                    src={tenantInfo.logoUrl}
                    alt={tenantInfo.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <GraduationCap className="h-5 w-5" />
                )}
              </div>
              <span className="text-sm font-bold text-slate-900">
                {isSubdomainFixed && tenantInfo
                  ? tenantInfo.name
                  : import.meta.env.VITE_APP_NAME || 'Smart School ERP'}
              </span>
            </div>

            {!isSubdomainFixed && effectiveLoginMode === 'school' && tenantInfo ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                <Building2 className="h-3.5 w-3.5" />
                {tenantInfo.name}
              </span>
            ) : null}
          </div>

          {isSubdomainFixed ? (
            <div className="mb-4 flex items-center gap-3 rounded-xl border border-teal-200/80 bg-teal-50/60 px-3.5 py-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-teal-700 text-white">
                {tenantInfo?.logoUrl ? (
                  <img
                    src={tenantInfo.logoUrl}
                    alt={tenantInfo.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Building2 className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-teal-950">
                  {tenantInfo?.name ?? tenantSlug ?? 'School Workspace'}
                </p>
                <p className="text-[11px] text-teal-800/80">
                  Admin, Teacher, Student &amp; Parent Sign-In
                </p>
              </div>
            </div>
          ) : null}

          <h2 className="text-xl font-bold text-slate-900">
            {isSubdomainFixed ? 'Sign in to your account' : 'Sign in to your portal'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Your role and school modules load automatically after sign-in.
          </p>

          {/* Portal Type Toggle (hidden on school subdomains) */}
          {!isSubdomainFixed ? (
            <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleModeChange('school')}
                className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  effectiveLoginMode === 'school'
                    ? 'bg-white text-teal-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                School Portal
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('platform')}
                className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  effectiveLoginMode === 'platform'
                    ? 'bg-white text-teal-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Super Admin (SaaS)
              </button>
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
            {formError ? <AlertBanner variant="error" message={formError} /> : null}
            {effectiveLoginMode === 'school' &&
            tenantError &&
            (isSubdomainFixed || watchedSlug === tenantSlug) ? (
              <AlertBanner
                variant="warning"
                title="School Workspace Lookup"
                message={tenantError}
              />
            ) : null}

            {effectiveLoginMode === 'school' ? (
              !isSubdomainFixed ? (
                <FieldWrapper
                  label="School Workspace Slug"
                  htmlFor="tenantSlug"
                  required
                  error={errors.tenantSlug?.message}
                  hint="Used as X-Tenant-Slug on localhost & PWA (e.g. st-marys-demo)."
                >
                  <div className="flex gap-2">
                    <Input
                      id="tenantSlug"
                      placeholder="st-marys-demo"
                      hasError={Boolean(errors.tenantSlug)}
                      {...register('tenantSlug')}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        const slug = watchedSlug?.trim().toLowerCase();
                        if (slug) setTenantSlug(slug);
                      }}
                    >
                      Verify
                    </Button>
                  </div>
                </FieldWrapper>
              ) : null
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-teal-200/80 bg-teal-50/60 px-3.5 py-2.5 text-xs text-teal-900">
                <Lock className="h-4 w-4 shrink-0 text-teal-700" />
                <span>Platform Owner mode connects across all onboarded school tenants.</span>
              </div>
            )}

            <FieldWrapper
              label="Email Address"
              htmlFor="email"
              required
              error={errors.email?.message}
            >
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder={
                  effectiveLoginMode === 'platform'
                    ? 'owner@schoolerp.com'
                    : 'you@school.edu.in'
                }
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

            <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
              Sign In Securely
            </Button>

            {effectiveLoginMode === 'school' ? (
              <div className="space-y-2 border-t border-slate-100 pt-3 text-center">
                <div>
                  <Link
                    to={
                      isSubdomainFixed
                        ? '/join'
                        : `/join${(watchedSlug?.trim().toLowerCase() || tenantSlug) ? `?tenant=${encodeURIComponent(watchedSlug?.trim().toLowerCase() || tenantSlug || '')}` : ''}`
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 hover:underline"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Have a school invite code? Self-register here
                  </Link>
                </div>
                <div>
                  <a
                    href={
                      import.meta.env.VITE_HELP_GUIDE_URL ||
                      'https://app.notion.com/p/Smart-School-ERP-Platform-User-Guide-430aeaf27bbb813dab22c2e75d0c1282?source=copy_link'
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-teal-700 hover:underline"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    New here? Read the Platform User Guide
                  </a>
                </div>
              </div>
            ) : null}
          </form>
        </div>
      </div>
    </div>
  );
}
