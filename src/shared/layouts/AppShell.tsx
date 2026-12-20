import { Suspense, useMemo, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import {
  getDefaultRouteForRole,
  getRoleLabel,
  type UserRole,
} from '@/shared/types/auth';
import { getInitials } from '@/shared/lib/formatters';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { cn } from '@/shared/lib/cn';
import { getNavItemsForRole, type NavItem } from './navigation';

const MOBILE_PWA_ROLES: ReadonlySet<UserRole> = new Set([
  'CLASS_TEACHER',
  'SUBJECT_TEACHER',
  'STUDENT',
  'PARENT',
  'VAN_DRIVER',
]);


interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** The school's own logo, or its initials when it has not uploaded one. */
function SchoolMark({ name, logoUrl }: { name: string; logoUrl?: string | null }) {
  return logoUrl ? (
    <img src={logoUrl} alt="" className="size-9 shrink-0 rounded-[9px] object-contain" />
  ) : (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-brand-700 font-display text-[15px] font-bold text-white"
    >
      {getInitials(name.replace(/\s+school$/i, ''))}
    </span>
  );
}

export function AppShell({ children }: { children?: ReactNode }) {
  const { user, activeRole, switchActiveRole, logout } = useAuth();
  const { tenantInfo, tenantSlug, hasFeature } = useTenant();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useMemo(() => {
    if (typeof window === 'undefined') return;
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler, { once: true });
  }, []);

  if (!user || !activeRole) return null;

  const navItems = getNavItemsForRole(activeRole, hasFeature, user.departmentPermissions);
  const showBottomBar = MOBILE_PWA_ROLES.has(activeRole);
  const mobilePrimaryItems = navItems.filter((item) => item.mobilePrimary).slice(0, 4);
  const hasMultipleRoles = user.effectiveRoles.length > 1;
  // On a computer the bar only appears when it has something to show.
  const hasTopBar = hasMultipleRoles || activeRole === 'CLASS_TEACHER' || installPrompt !== null;

  // Group nav items cleanly for visual rhythm in the desktop sidebar
  const groupedSections: Array<{ group: string; items: NavItem[] }> = [];
  for (const item of navItems) {
    const groupName = item.group ?? 'General';
    const existing = groupedSections.find((g) => g.group === groupName);
    if (existing) {
      existing.items.push(item);
    } else {
      groupedSections.push({ group: groupName, items: [item] });
    }
  }

  const handleRoleSwitch = (nextRole: UserRole) => {
    switchActiveRole(nextRole);
    navigate(getDefaultRouteForRole(nextRole));
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const brandName = tenantInfo?.name || tenantSlug || import.meta.env.VITE_APP_NAME || 'Schoster';

  return (
    <div className="flex min-h-dvh bg-canvas text-slate-900 md:h-dvh md:overflow-hidden">
      {/* Desktop Sidebar — Independent scroll container */}
      <aside
        className={cn(
          'hidden md:flex md:h-dvh md:shrink-0 md:flex-col md:overflow-hidden md:border-r md:border-hairline md:bg-white md:transition-all md:duration-200',
          collapsed ? 'md:w-[72px]' : 'md:w-[236px]',
        )}
      >
        <div className="flex h-[72px] shrink-0 items-center justify-between px-4">
          <div className={collapsed ? 'hidden' : 'flex min-w-0 items-center gap-2.5'}>
            <SchoolMark name={brandName} logoUrl={tenantInfo?.logoUrl} />
            {!collapsed ? (
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-slate-900">
                  {brandName}
                </p>
                <p className="truncate text-xs text-slate-600">
                  {getRoleLabel(activeRole)}
                </p>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className={cn(
              'rounded-md p-1.5 text-slate-500 transition hover:bg-slate-50 hover:text-brand-700 cursor-pointer',
              collapsed && 'mx-auto',
            )}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav
          className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-2"
          aria-label="Primary navigation"
        >
          {groupedSections.map((section) => (
            <div key={section.group} className="space-y-0.5 [&:not(:has(a))]:hidden">
              {!collapsed ? (
                <p className="px-2.5 pb-0.5 text-xs text-slate-500">
                  {section.group}
                </p>
              ) : null}
              {section.items.filter((item) => item.to !== '/settings').map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to.split('/').length <= 2}
                    className={({ isActive }) =>
                      cn(
                        'group relative flex min-h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors',
                        isActive
                          ? 'bg-brand-700 font-semibold text-white'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-brand-700',
                        collapsed && 'justify-center px-2',
                      )
                    }
                    title={collapsed ? item.label : undefined}
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={cn(
                            'size-[18px] shrink-0 transition-colors',
                            isActive ? 'text-white' : 'text-slate-600 group-hover:text-brand-700',
                          )}
                        />
                        {!collapsed ? <span className="truncate">{item.label}</span> : null}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-hairline bg-white p-3">
          <div className={cn('flex items-center gap-1', collapsed && 'flex-col justify-center')}>
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1.5 text-left transition hover:bg-slate-50 cursor-pointer"
              title="Open Settings"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-highlight-soft text-xs font-semibold text-highlight">
                {getInitials(user.fullName)}
              </div>
              {!collapsed ? (
                <>
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-900">{user.fullName}</span>
                  <Settings className="size-4 shrink-0 text-slate-600" />
                </>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column — Independent scroll container */}
      <div className="flex min-w-0 flex-1 flex-col md:h-dvh md:overflow-hidden">
        {/* Top Bar */}
        <header
          className={cn(
            'sticky top-0 z-30 shrink-0 border-b border-hairline bg-white pt-[env(safe-area-inset-top)]',
            // On a phone, the bottom bar and its More menu cover the same things.
            showBottomBar && (hasTopBar ? 'hidden md:block' : 'hidden'),
            !showBottomBar && !hasTopBar && 'md:hidden',
          )}
        >
          <div className="flex h-14 items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-50 md:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="size-5" />
              </button>
              <div className="min-w-0 md:hidden">
                <p className="truncate text-sm font-semibold leading-tight text-slate-900">{brandName}</p>
                <p className="truncate text-xs text-slate-600">
                  {getRoleLabel(activeRole)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              {activeRole === 'CLASS_TEACHER' ? (
                <button
                  type="button"
                  onClick={() => navigate('/class-teacher')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer',
                    user.assignedClassName || user.assignedClassId
                      ? 'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100'
                      : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100',
                  )}
                  title={
                    user.assignedClassName
                      ? `Assigned Class: ${user.assignedClassName}`
                      : 'Ask your School Admin or Academic Coordinator to assign your class'
                  }
                >
                  <span>
                    {user.assignedClassName
                      ? `My Class: ${user.assignedClassName}`
                      : user.assignedClassId
                        ? 'My Class Assigned'
                        : 'Class: Unassigned'}
                  </span>
                </button>
              ) : null}

              {installPrompt ? (
                <button
                  type="button"
                  onClick={() => {
                    void installPrompt.prompt();
                    setInstallPrompt(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-medium text-brand-700 transition hover:bg-brand-100 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Install App</span>
                </button>
              ) : null}

              {hasMultipleRoles ? (
                <div className="hidden items-center gap-0.5 rounded-lg border border-hairline bg-slate-100/70 p-0.5 sm:flex">
                  <ArrowLeftRight className="mx-1.5 h-3 w-3 text-slate-400" />
                  {user.effectiveRoles.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => handleRoleSwitch(role)}
                      className={cn(
                        'rounded-md px-2.5 py-1 text-[11px] font-medium transition cursor-pointer',
                        role === activeRole
                          ? 'bg-white font-semibold text-brand-700 shadow-[0_1px_2px_rgba(16,24,40,0.06)]'
                          : 'text-slate-600 hover:text-slate-900',
                      )}
                    >
                      {getRoleLabel(role)}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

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
                      'rounded-md px-2 py-1 text-[11px] font-medium transition cursor-pointer truncate',
                      role === activeRole
                        ? 'bg-brand-700 text-white shadow-xs'
                        : 'border border-slate-200/70 bg-white text-slate-600',
                    )}
                  >
                    {getRoleLabel(role)}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </header>

        {/* Page Content — Independent scroll container */}
        <div className="flex-1 md:overflow-y-auto md:overscroll-contain">
          <main
            className={cn(
              'mx-auto w-full max-w-[1360px] p-4 sm:p-6 lg:p-8',
              showBottomBar ? 'pt-[max(1rem,env(safe-area-inset-top))] pb-24 sm:pt-6 md:pb-10 lg:pt-8' : 'pb-10',
            )}
          >
            {<Suspense fallback={<SkeletonBlock className="h-64 rounded-2xl" />}>{children ?? <Outlet />}</Suspense>}
          </main>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 flex w-72 flex-col bg-white shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-hairline px-4">
              <div className="flex items-center gap-2.5">
                <SchoolMark name={brandName} logoUrl={tenantInfo?.logoUrl} />
                <span className="truncate text-sm font-semibold text-slate-900">{brandName}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex size-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-50"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex-1 space-y-4 overflow-y-auto p-3">
              {hasMultipleRoles ? (
                <div className="rounded-lg border border-hairline bg-white p-2">
                  <p className="mb-1.5 px-1 text-[13px] text-slate-600">
                    Switch role
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    {user.effectiveRoles.map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => handleRoleSwitch(role)}
                        className={cn(
                          'rounded-md px-2 py-1.5 text-[11px] font-medium transition cursor-pointer truncate',
                          role === activeRole
                            ? 'bg-brand-700 text-white'
                            : 'border border-slate-200/70 bg-slate-50 text-slate-700',
                        )}
                      >
                        {getRoleLabel(role)}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              {groupedSections.map((section) => (
                <div key={section.group} className="space-y-1">
                  <p className="px-2.5 text-[13px] text-slate-500">
                    {section.group}
                  </p>
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to.split('/').length <= 2}
                        onClick={() => setMobileMenuOpen(false)}
                        className={({ isActive }) =>
                          cn(
                            'flex min-h-11 items-center gap-3 rounded-lg px-2.5 text-[15px]',
                            isActive
                              ? 'bg-brand-700 font-semibold text-white'
                              : 'text-slate-700 hover:bg-slate-50',
                          )
                        }
                      >
                        <Icon className="size-5 shrink-0" />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="border-t border-hairline bg-white p-4">
              {installPrompt ? (
                <button
                  type="button"
                  onClick={() => {
                    void installPrompt.prompt();
                    setInstallPrompt(null);
                  }}
                  className="mb-3 flex min-h-11 w-full items-center gap-2 rounded-lg bg-brand-50 px-3 text-sm font-semibold text-brand-700"
                >
                  <Download className="size-4 shrink-0" /> Install app
                </button>
              ) : null}
              <a
                href="/docs"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="mb-3 flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                <span className="flex-1">User guide</span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/settings');
                }}
                className="mb-3 flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-slate-50"
              >
                <div className="flex size-9 items-center justify-center rounded-full bg-highlight-soft text-xs font-semibold text-highlight">
                  {getInitials(user.fullName)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">{user.fullName}</p>
                  <p className="truncate text-[11px] text-slate-500">{getRoleLabel(activeRole)}</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile PWA Bottom Tab Bar */}
      {showBottomBar ? (
        <nav
          aria-label="Mobile navigation"
          className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-white/95 px-2 pt-1.5 backdrop-blur-xs md:hidden"
        >
          <div className="grid auto-cols-fr grid-flow-col items-center gap-1">
            {mobilePrimaryItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to.split('/').length <= 2}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium transition',
                      isActive ? 'font-semibold text-brand-700' : 'text-slate-600',
                    )
                  }
                >
                  <Icon className="size-[22px]" />
                  <span className="max-w-full truncate">
                    {item.shortLabel ?? item.label}
                  </span>
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium text-slate-600"
            >
              <Menu className="size-[22px]" />
              <span>More</span>
            </button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
