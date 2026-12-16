import {
  ALL_PERMISSIONS,
  DEPARTMENT_KEYS,
  DEPARTMENT_LABELS,
  PERMISSION_LABELS,
  ROLE_PERMISSION_GROUPS,
  ROLE_PERMISSION_PRESETS,
} from '@/shared/types/auth';
import { Button } from '@/shared/components/ui/Button';

interface SubAdminPermissionsEditorProps {
  value: string[];
  onChange: (next: string[]) => void;
}

const ALL_GRANT_KEYS: string[] = [...DEPARTMENT_KEYS, ...ALL_PERMISSIONS];

export function SubAdminPermissionsEditor({ value, onChange }: SubAdminPermissionsEditorProps) {
  const toggleGrant = (key: string) => {
    if (value.includes(key)) {
      onChange(value.filter((item) => item !== key));
    } else {
      onChange([...value, key]);
    }
  };

  const applyRolePreset = (presetPermissions: readonly string[]) => {
    const merged = new Set([...value, ...presetPermissions]);
    onChange(Array.from(merged));
  };

  return (
    <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/40 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-amber-950">
            Sub Admin Manual Permissions (All Roles) <span className="text-rose-600">*</span>
          </p>
          <p className="text-[11px] text-amber-800">
            Only Sub Admins can be granted manual permissions across all school roles and modules ({value.length} selected).
          </p>
        </div>
        <div className="flex gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onChange([...ALL_GRANT_KEYS])}
          >
            Select All
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => onChange([])}
          >
            Clear
          </Button>
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Quick Role Presets (Add all permissions from a role)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {ROLE_PERMISSION_PRESETS.map((preset) => (
            <button
              key={preset.role}
              type="button"
              onClick={() => applyRolePreset(preset.permissions)}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:border-teal-500 hover:bg-teal-50 hover:text-teal-900"
            >
              + {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Department Access Modules
        </p>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {DEPARTMENT_KEYS.map((dept) => {
            const checked = value.includes(dept);
            const meta = DEPARTMENT_LABELS[dept];
            return (
              <label
                key={dept}
                className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-xs transition ${
                  checked
                    ? 'border-teal-600 bg-teal-50/70 text-teal-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleGrant(dept)}
                  className="mt-0.5 h-3.5 w-3.5 accent-teal-700"
                />
                <span>
                  <span className="block font-semibold">{meta.label}</span>
                  <span className="block text-[10px] text-slate-500">{meta.description}</span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
          Manual Permissions by Role
        </p>
        <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
          {ROLE_PERMISSION_GROUPS.map((group) => (
            <div key={group.groupKey} className="rounded-lg border border-slate-200 bg-white p-2.5">
              <p className="mb-1.5 text-[11px] font-semibold text-slate-800">{group.roleLabel}</p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {group.permissions.map((perm) => {
                  const checked = value.includes(perm);
                  const meta = PERMISSION_LABELS[perm];
                  return (
                    <label
                      key={perm}
                      className={`flex cursor-pointer items-start gap-2 rounded-md border px-2 py-1.5 text-xs transition ${
                        checked
                          ? 'border-teal-600 bg-teal-50/60 text-teal-950'
                          : 'border-slate-100 bg-slate-50/60 text-slate-700 hover:border-teal-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleGrant(perm)}
                        className="mt-0.5 h-3.5 w-3.5 accent-teal-700"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{meta.label}</span>
                        <span className="block truncate font-mono text-[10px] text-slate-400">
                          {perm}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
