import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { useUpdateStudent } from '../../hooks/useSchoolAdmin';
import { BLOOD_GROUP_ENUM, editStudentSchema, type EditStudentInput } from '../../schemas/schoolAdminSchemas';
import type { ClassSectionItem, StudentDirectoryItem } from '../../types/schoolAdminTypes';
import { FormSection } from './FormSection';

export function EditStudentModal({
  student,
  classes,
  onClose,
  onSaved,
}: {
  student: StudentDirectoryItem;
  classes: ClassSectionItem[];
  onClose: () => void;
  onSaved: (student: StudentDirectoryItem) => void;
}) {
  const { toast } = useToast();
  const update = useUpdateStudent();
  const [error, setError] = useState<string | null>(null);
  const [before] = useState<EditStudentInput>(() => ({
    fullName: student.fullName,
    admissionNumber: student.admissionNumber,
    rollNumber: student.rollNumber ?? '',
    classId: student.classId ?? '',
    dateOfBirth: student.dateOfBirth ?? '',
    gender: student.gender ?? '',
    bloodGroup: student.bloodGroup ?? '',
    address: student.address ?? '',
    status: student.status ?? 'active',
    parentName: student.parentName ?? '',
    parentPhone: student.parentPhone ?? '',
    parentEmail: student.parentEmail ?? '',
  }));
  const form = useForm<EditStudentInput>({ resolver: zodResolver(editStudentSchema), defaultValues: before });
  const { errors } = form.formState;

  const submit = async (values: EditStudentInput) => {
    setError(null);
    const keys = Object.keys(before) as Array<keyof EditStudentInput>;
    const changes: Partial<EditStudentInput> = Object.fromEntries(
      keys.filter((key) => values[key] !== before[key]).map((key) => [key, values[key]]),
    );
    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }
    try {
      const saved = await update.mutateAsync({ studentId: student.id, changes });
      toast({ title: `${saved.fullName} saved`, variant: 'success' });
      onSaved(saved);
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <Modal open onOpenChange={(open) => !open && !update.isPending && onClose()} title={`Edit ${student.fullName}`} maxWidth="max-w-2xl">
      <form onSubmit={form.handleSubmit(submit)} className="space-y-5 text-sm" noValidate>
        <FormSection title="Student">
          <FieldWrapper label="Full name" htmlFor="ed-name" required error={errors.fullName?.message}>
            <Input id="ed-name" autoComplete="off" hasError={Boolean(errors.fullName)} {...form.register('fullName')} />
          </FieldWrapper>
          <FieldWrapper label="Class" htmlFor="ed-class">
            <SelectInput id="ed-class" {...form.register('classId')}>
              <option value="">No class</option>
              {student.classId && !classes.some((c) => c.id === student.classId) ? (
                <option value={student.classId}>Class from another year</option>
              ) : null}
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.gradeName}-{c.section}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
          <FieldWrapper label="Admission number" htmlFor="ed-adm" required error={errors.admissionNumber?.message}>
            <Input id="ed-adm" hasError={Boolean(errors.admissionNumber)} {...form.register('admissionNumber')} />
          </FieldWrapper>
          <FieldWrapper label="Roll number" htmlFor="ed-roll" error={errors.rollNumber?.message}>
            <Input id="ed-roll" hasError={Boolean(errors.rollNumber)} {...form.register('rollNumber')} />
          </FieldWrapper>
          <FieldWrapper label="Date of birth" htmlFor="ed-dob" error={errors.dateOfBirth?.message}>
            <Input id="ed-dob" type="date" hasError={Boolean(errors.dateOfBirth)} {...form.register('dateOfBirth')} />
          </FieldWrapper>
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Gender" htmlFor="ed-gender" error={errors.gender?.message}>
              <SelectInput id="ed-gender" {...form.register('gender')}>
                <option value="">Not saved</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </SelectInput>
            </FieldWrapper>
            <FieldWrapper label="Blood group" htmlFor="ed-blood" error={errors.bloodGroup?.message}>
              <SelectInput id="ed-blood" {...form.register('bloodGroup')}>
                <option value="">Not saved</option>
                {/* An imported value that is not in our list is kept, not dropped. */}
                {before.bloodGroup && !BLOOD_GROUP_ENUM.some((group) => group === before.bloodGroup) ? (
                  <option value={before.bloodGroup}>{before.bloodGroup}</option>
                ) : null}
                {BLOOD_GROUP_ENUM.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </SelectInput>
            </FieldWrapper>
          </div>
          <FieldWrapper label="Address" htmlFor="ed-address" error={errors.address?.message}>
            <Input id="ed-address" hasError={Boolean(errors.address)} {...form.register('address')} />
          </FieldWrapper>
          <FieldWrapper label="Status" htmlFor="ed-status" hint="Only active students are on registers and mark sheets.">
            <SelectInput id="ed-status" {...form.register('status')}>
              <option value="active">Active</option>
              <option value="transferred">Transferred</option>
              <option value="graduated">Graduated</option>
              <option value="inactive">Inactive</option>
            </SelectInput>
          </FieldWrapper>
        </FormSection>

        <FormSection title="Parent">
          <FieldWrapper label="Name" htmlFor="ed-pname" required error={errors.parentName?.message}>
            <Input id="ed-pname" autoComplete="off" hasError={Boolean(errors.parentName)} {...form.register('parentName')} />
          </FieldWrapper>
          <FieldWrapper label="Phone" htmlFor="ed-phone" required error={errors.parentPhone?.message}>
            <Input id="ed-phone" type="tel" hasError={Boolean(errors.parentPhone)} {...form.register('parentPhone')} />
          </FieldWrapper>
          <div className="sm:col-span-2">
            <FieldWrapper
              label="Contact email"
              htmlFor="ed-email"
              error={errors.parentEmail?.message}
              hint="This does not change the email the parent signs in with."
            >
              <Input id="ed-email" type="email" hasError={Boolean(errors.parentEmail)} {...form.register('parentEmail')} />
            </FieldWrapper>
          </div>
        </FormSection>

        {error ? <AlertBanner variant="error" message={error} /> : null}
        <div className="flex justify-end gap-2">
          <Button size="lg" variant="outline" type="button" disabled={update.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button size="lg" type="submit" isLoading={update.isPending}>
            Save changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
