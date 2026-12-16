import { NavLink } from 'react-router-dom';
import { Package, Receipt, Wallet } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { isFeeBlockedUser } from '@/shared/types/auth';
import { cn } from '@/shared/lib/cn';

export function FinanceSubNav() {
  const { user, activeRole } = useAuth();
  const canViewFees = !isFeeBlockedUser(user, activeRole);

  const items = [
    ...(canViewFees
      ? [{ to: '/school-admin/fees', label: 'Fees & Reminders', icon: Receipt }]
      : []),
    { to: '/school-admin/expenses', label: 'Expenses', icon: Wallet },
    { to: '/school-admin/inventory', label: 'Inventory', icon: Package },
  ];

  if (items.length <= 1) return null;

  return (
    <div className="mb-1 flex flex-wrap items-center gap-1.5 rounded-lg border border-hairline bg-white p-1 shadow-[0_1px_2px_rgba(16,24,40,0.03)] w-fit">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition',
                isActive
                  ? 'bg-brand-50 font-semibold text-brand-700 ring-1 ring-inset ring-brand-700/15'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
              )
            }
          >
            <Icon className="h-3.5 w-3.5" />
            {item.label}
          </NavLink>
        );
      })}
    </div>
  );
}
