import { useState, type ReactNode } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Modal } from '@/shared/components/ui/Modal';
import { formatDateShort } from '@/shared/lib/formatters';
import { COORDINATOR_ROLES, getRoleLabel, type CoordinatorRole } from '@/shared/types/auth';
import { useSetExtraRoles, useStaffRoles, type StaffRoles } from '../hooks/useStaffRoles';

const DESCRIPTIONS: Record<CoordinatorRole, string> = {
  EXAM_COORDINATOR: 'Plans exams, and can enter and publish marks for every class.',
  ACADEMIC_COORDINATOR: 'Manages timetables, cover teachers, classes and subjects for the whole school.',
};
const LOCKED: Record<NonNullable<StaffRoles['locked']>, string> = {
  no_login: 'This person has no login account, so extra roles cannot be switched on.',
  own_roles: 'You cannot change your own roles. Ask another admin.',
  other_role: 'Only teachers and coordinators can have extra roles.',
};

/** Teaching roles are shown for information; only the coordinator roles can be switched here. */
export function StaffRolesModal({
  staffId,
  fullName,
  onClose,
}: {
  staffId: string;
  fullName: string;
  onClose: () => void;
}) {
  const roles = useStaffRoles(staffId);
  return (
    <Modal
      open
      onOpenChange={(open) => (open ? undefined : onClose())}
      title={`Roles of ${fullName}`}
      description="People with more than one role switch between them in their menu."
    >
      {roles.error ? <AlertBanner variant="error" message={getSafeErrorMessage(roles.error)} /> : null}
      {roles.isLoading ? <SkeletonBlock className="h-48" /> : null}
      {/* Starts again only when someone else changed the roles, so a failed save keeps its error on screen. */}
      {roles.data ? <RolesForm key={roles.data.extraRoles.join()} roles={roles.data} onClose={onClose} /> : null}
    </Modal>
  );
}

function RolesForm({ roles, onClose }: { roles: StaffRoles; onClose: () => void }) {
  const { toast } = useToast();
  const save = useSetExtraRoles(roles.staffId);
  const [on, setOn] = useState<CoordinatorRole[]>(roles.extraRoles);
  const [error, setError] = useState<string | null>(null);
  const changed = on.length !== roles.extraRoles.length || on.some((role) => !roles.extraRoles.includes(role));

  const submit = async () => {
    setError(null);
    try {
      await save.mutateAsync(on);
      toast({
        title: 'Roles saved',
        description: `${roles.fullName} sees the change within 5 minutes, or after signing in again.`,
        variant: 'success',
      });
      onClose();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <section className="space-y-2">
        <h3 className="text-[13px] font-semibold text-slate-900">Teaching</h3>
        <dl className="space-y-1.5 text-xs">
          <Row label="Class teacher of">{roles.classTeacherOf.join(', ') || 'No class'}</Row>
          <Row label="Teaches">
            {roles.teaches.map((t) => `${t.subjectName} ${t.className}`).join(', ') || 'No subject'}
          </Row>
        </dl>
        <p className="text-[11px] text-slate-500">
          These come from Teaching and change by themselves.
        </p>
      </section>

      <section className="space-y-2">
        <h3 className="text-[13px] font-semibold text-slate-900">Extra roles</h3>
        {roles.locked ? <AlertBanner variant="info" message={LOCKED[roles.locked]} /> : null}
        {COORDINATOR_ROLES.map((role) => {
          const isMain = role === roles.primaryRole;
          const checked = isMain || on.includes(role);
          const disabled = isMain || roles.locked !== null || save.isPending;
          return (
            <label
              key={role}
              className={`flex items-center justify-between gap-4 rounded-lg border border-slate-200 p-3 ${
                disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:border-slate-400'
              }`}
            >
              <span>
                <span className="block text-sm font-medium text-slate-900">{getRoleLabel(role)}</span>
                <span className="block text-xs text-slate-500">
                  {isMain ? 'This is their main role.' : DESCRIPTIONS[role]}
                </span>
              </span>
              <input
                type="checkbox"
                role="switch"
                aria-label={getRoleLabel(role)}
                className="peer sr-only"
                checked={checked}
                disabled={disabled}
                onChange={() => setOn(checked ? on.filter((r) => r !== role) : [...on, role])}
              />
              <span
                aria-hidden="true"
                className="relative h-5 w-9 shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-brand-700 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-700 peer-focus-visible:ring-offset-2 peer-disabled:opacity-60 after:absolute after:top-0.5 after:left-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-4"
              />
            </label>
          );
        })}
      </section>

      {roles.history.length > 0 ? (
        <section className="space-y-1">
          <h3 className="text-[13px] font-semibold text-slate-900">Last changes</h3>
          <ul className="space-y-1 text-xs text-slate-600">
            {roles.history.map((change) => (
              <li key={change.changedAt}>
                {formatDateShort(change.changedAt)}, {change.changedBy}:{' '}
                {[
                  ...change.added.map((role) => `${getRoleLabel(role)} switched on`),
                  ...change.removed.map((role) => `${getRoleLabel(role)} switched off`),
                ].join(', ')}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onClose}>
          {roles.locked ? 'Close' : 'Cancel'}
        </Button>
        {roles.locked ? null : (
          <Button type="button" disabled={!changed} isLoading={save.isPending} onClick={() => void submit()}>
            Save roles
          </Button>
        )}
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-28 shrink-0 text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900">{children}</dd>
    </div>
  );
}
