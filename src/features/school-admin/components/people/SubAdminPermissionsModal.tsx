import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Input } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { useUpdateStaffPermissions } from '../../hooks/useSchoolAdmin';
import type { StaffMemberItem } from '../../types/schoolAdminTypes';
import { SubAdminPermissionsEditor } from '../SubAdminPermissionsEditor';

export function SubAdminPermissionsModal({ staff, onClose }: { staff: StaffMemberItem; onClose: () => void }) {
  const { toast } = useToast();
  const update = useUpdateStaffPermissions();
  const [department, setDepartment] = useState(staff.department ?? '');
  const [permissions, setPermissions] = useState(staff.departmentPermissions);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setError(null);
    if (permissions.length === 0) {
      setError('Choose at least one permission.');
      return;
    }
    try {
      await update.mutateAsync({ staffId: staff.id, departmentPermissions: permissions, department: department.trim() || null });
      toast({ title: `Permissions saved for ${staff.fullName}`, variant: 'success' });
      onClose();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <Modal open onOpenChange={(open) => !open && onClose()} title={`Permissions of ${staff.fullName}`} maxWidth="max-w-2xl">
      <div className="space-y-4">
        <FieldWrapper label="Department" htmlFor="perm-department">
          <Input id="perm-department" value={department} onChange={(event) => setDepartment(event.target.value)} />
        </FieldWrapper>
        <SubAdminPermissionsEditor value={permissions} onChange={setPermissions} />
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <div className="flex justify-end gap-2">
          <Button size="lg" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button size="lg" isLoading={update.isPending} onClick={() => void save()}>
            Save permissions
          </Button>
        </div>
      </div>
    </Modal>
  );
}
