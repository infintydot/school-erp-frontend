import { useMemo, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  GraduationCap,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import {
  FEE_BLOCKED_ROLES,
  getDefaultRouteForRole,
  getRoleLabel,
  type UserRole,
} from '@/shared/types/auth';
import { getInitials } from '@/shared/lib/formatters';
import { cn } from '@/shared/lib/cn';
import { getNavItemsForRole } from './navigation';

const MOBILE_PWA_ROLES: ReadonlySet<UserRole> = new Set([
  'CLASS_TEACHER',
  'SUBJECT_TEACHER',
  'STUDENT',
  'PARENT',
]);

const DEFAULT_HELP_GUIDE_URL =
  'https://app.notion.com/p/Smart-School-ERP-Platform-User-Guide-430aeaf27bbb813dab22c2e75d0c1282?source=copy_link';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function AppShell({ children }: { children?: ReactNode }) {
  const { user, activeRole, switchActiveRole, logout } = useAuth();
  const { tenantInfo, tenantSlug, hasFeature } = useTenant();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  // Capture PWA install prompt cleanly when available
  useMemo(() => {
    if (typeof window === 'undefined') return;
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler, { once: true });
  }, []);

  if (!user || !activeRole) return null;

  const navItems = getNavItemsForRole(activeRole, hasFeature);
  const showBottomBar = MOBILE_PWA_ROLES.has(activeRole);
  const mobilePrimaryItems = navItems.filter((item) => item.mobilePrimary).slice(0, 4);
  const hasMultipleRoles = user.effectiveRoles.length > 1;
  const isFeeBlocked = FEE_BLOCKED_ROLES.has(activeRole);
  const helpGuideUrl = (import.meta.env.VITE_HELP_GUIDE_URL || DEFAULT_HELP_GUIDE_URL).trim();

  const handleRoleSwitch = (nextRole: UserRole) => {
    switchActiveRole(nextRole);
    navigate(getDefaultRouteForRole(nextRole));
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const brandName =
    activeRole === 'SUPER_ADMIN'
      ? import.meta.env.VITE_APP_NAME || 'Smart School ERP'
      : tenantInfo?.name || tenantSlug || import.meta.env.VITE_APP_NAME || 'Smart School ERP';

  return (
    <div className="flex min-h-dvh bg-[#f8faf8] text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden md:flex md:flex-col md:border-r md:border-slate-200/80 md:bg-white md:transition-all md:duration-200',
          collapsed ? 'md:w-20' : 'md:w-64',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
              <GraduationCap className="h-5 w-5" />
            </div>
            {!collapsed ? (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">{brandName}</p>
                <p className="truncate text-[11px] font-medium text-teal-700">
                  {getRoleLabel(activeRole)}
                </p>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to.split('/').length <= 2}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                    isActive
                      ? 'bg-teal-50 text-teal-900 shadow-[inset_0_0_0_1px_rgba(15,118,110,0.16)]'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                    collapsed && 'justify-center px-2',
                  )
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {!collapsed ? <span className="truncate">{item.label}</span> : null}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-3">
          {helpGuideUrl ? (
            <a
              href={helpGuideUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'mb-2 flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-teal-50 hover:text-teal-800',
                collapsed && 'justify-center px-2',
              )}
              title="Help & User Guide"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-teal-700" />
              {!collapsed ? (
                <>
                  <span className="flex-1 truncate">Help &amp; User Guide</span>
                  <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                </>
              ) : null}
            </a>
          ) : null}

          {!collapsed && isFeeBlocked ? (
            <div className="mb-3 flex items-center gap-2 rounded-xl bg-emerald-50/70 px-3 py-2 text-[11px] font-medium text-emerald-800">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>Bias-Free Mode: Fees Hidden</span>
            </div>
          ) : null}

          <div className={cn('flex items-center gap-2.5', collapsed && 'justify-center')}>
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1 text-left transition hover:bg-slate-50 cursor-pointer"
              title="View My Profile"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
                {getInitials(user.fullName)}
              </div>
              {!collapsed ? (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-900">{user.fullName}</p>
                  <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                </div>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-xs">
          <div className="flex h-14 items-center justify-between gap-2 px-4 sm:h-16 sm:gap-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 md:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0 md:hidden">
                <p className="truncate text-sm font-bold leading-tight text-slate-900">{brandName}</p>
                <p className="truncate text-[11px] font-medium text-teal-700">
                  {getRoleLabel(activeRole)}
                </p>
              </div>
              <div className="hidden items-center gap-2 md:flex">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {activeRole === 'SUPER_ADMIN'
                    ? 'SaaS Owner Control'
                    : `Workspace: ${tenantSlug ?? 'default'}`}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {installPrompt ? (
                <button
                  type="button"
                  onClick={() => {
                    void installPrompt.prompt();
                    setInstallPrompt(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Install App</span>
                </button>
              ) : null}

              {/* Dual-Role Switcher on tablet/desktop */}
              {hasMultipleRoles ? (
                <div className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 sm:flex">
                  <ArrowLeftRight className="ml-1.5 h-3.5 w-3.5 text-slate-500" />
                  {user.effectiveRoles.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => handleRoleSwitch(role)}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer',
                        role === activeRole
                          ? 'bg-teal-700 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-white hover:text-slate-900',
                      )}
                    >
                      {getRoleLabel(role)}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          {/* Clean second bar on narrow mobile for Dual-Role switching without cramping top bar */}
          {hasMultipleRoles ? (
            <div className="flex items-center gap-1 border-t border-slate-100 bg-slate-50/80 px-4 py-1.5 sm:hidden">
              <ArrowLeftRight className="mr-1 h-3.5 w-3.5 shrink-0 text-slate-500" />
              <div className="grid flex-1 grid-cols-2 gap-1">
                {user.effectiveRoles.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleRoleSwitch(role)}
                    className={cn(
                      'rounded-lg px-2 py-1 text-[11px] font-semibold transition cursor-pointer truncate',
                      role === activeRole
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200/70',
                    )}
                  >
                    {getRoleLabel(role)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </header>

        {/* Page Content */}
        <main
          className={cn(
            'mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6',
            showBottomBar ? 'pb-24 md:pb-8' : 'pb-8',
          )}
        >
          {children ?? <Outlet />}
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-700 text-white">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <span className="truncate text-sm font-bold text-slate-900">{brandName}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {hasMultipleRoles ? (
                <div className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-2">
                  <p className="mb-1.5 px-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                    Switch Role Mode
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    {user.effectiveRoles.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handleRoleSwitch(role)}
                        className={cn(
                          'rounded-lg px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer truncate',
                          role === activeRole
                            ? 'bg-teal-700 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-200/70',
                        )}
                      >
                        {getRoleLabel(role)}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to.split('/').length <= 2}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium',
                        isActive ? 'bg-teal-50 text-teal-900' : 'text-slate-600 hover:bg-slate-50',
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="border-t border-slate-100 p-4">
              {helpGuideUrl ? (
                <a
                  href={helpGuideUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mb-3 flex w-full items-center gap-2.5 rounded-xl border border-teal-200/80 bg-teal-50/60 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50"
                >
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span className="flex-1">Help &amp; User Guide</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-70" />
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/profile');
                }}
                className="mb-3 flex w-full items-center gap-2.5 rounded-xl p-1.5 text-left hover:bg-slate-50"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
                  {getInitials(user.fullName)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">{user.fullName}</p>
                  <p className="truncate text-[11px] text-slate-500">{getRoleLabel(activeRole)} • Profile</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile PWA Bottom Tab Bar (Teachers, Students, Parents) */}
      {showBottomBar ? (
        <nav
          aria-label="Mobile navigation"
          className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-2 pt-1.5 backdrop-blur-xs md:hidden"
        >
          <div className="grid grid-cols-5 items-center gap-1">
            {mobilePrimaryItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to.split('/').length <= 2}
                  className={({ isActive }) =>
                    cn(
                      'flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition',
                      isActive ? 'text-teal-700' : 'text-slate-500',
                    )
                  }
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span className="truncate max-w-full px-1">
                    {item.shortLabel ?? item.label}
                  </span>
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold text-slate-500"
            >
              <Menu className="h-4.5 w-4.5" />
              <span>More</span>
            </button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
