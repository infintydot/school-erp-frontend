import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Input, PasswordInput, SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { useAdmitStudent } from '../../hooks/useSchoolAdmin';
import { admitStudentSchema, BLOOD_GROUP_ENUM, type AdmitStudentInput } from '../../schemas/schoolAdminSchemas';
import type { ClassSectionItem } from '../../types/schoolAdminTypes';
import type { Credentials } from './CredentialsModal';
import { FormSection } from './FormSection';

export function AdmitStudentModal({
  classes,
  suggestedNumber,
  onClose,
  onAdmitted,
}: {
  classes: ClassSectionItem[];
  suggestedNumber: string;
  onClose: () => void;
  onAdmitted: (credentials: Credentials | null) => void;
}) {
  const { toast } = useToast();
  const admit = useAdmitStudent();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<AdmitStudentInput>({
    resolver: zodResolver(admitStudentSchema),
    defaultValues: {
      admissionNumber: suggestedNumber,
      rollNumber: '',
      fullName: '',
      // Never guessed: a wrong blood group is dangerous.
      bloodGroup: undefined,
      dateOfBirth: '',
      gender: undefined,
      address: '',
      classId: '',
      studentEmail: '',
      createStudentLogin: true,
      studentPassword: '',
      parentName: '',
      parentPhone: '',
      parentEmail: '',
      createParentLogin: true,
      parentPassword: '',
    },
  });
  const { errors } = form.formState;
  const studentLogin = useWatch({ control: form.control, name: 'createStudentLogin' });
  const parentLogin = useWatch({ control: form.control, name: 'createParentLogin' });

  const submit = async (values: AdmitStudentInput) => {
    setError(null);
    try {
      const { generatedCredentials: made } = await admit.mutateAsync(values);
      toast({ title: `${values.fullName} admitted`, variant: 'success' });
      const lines = [
        ...(values.createStudentLogin && made?.studentEmail ? [{ label: 'Student email', value: made.studentEmail }] : []),
        ...(values.createStudentLogin && made?.studentPassword ? [{ label: 'Student password', value: made.studentPassword }] : []),
        ...(values.createParentLogin && made?.parentEmail ? [{ label: 'Parent email', value: made.parentEmail }] : []),
        ...(values.createParentLogin && made?.parentPassword ? [{ label: 'Parent password', value: made.parentPassword }] : []),
      ];
      const noPassword =
        (values.createStudentLogin && !made?.studentPassword) || (values.createParentLogin && !made?.parentPassword);
      onAdmitted(
        lines.length > 0
          ? {
              name: values.fullName,
              lines,
              note: noPassword ? 'If no password is shown, the person already had a login and keeps their password.' : undefined,
            }
          : null,
      );
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <Modal open onOpenChange={(open) => !open && !admit.isPending && onClose()} title="Admit a student" maxWidth="max-w-2xl">
      <form onSubmit={form.handleSubmit(submit)} className="space-y-5 text-sm" noValidate>
        <FormSection title="Student">
          <FieldWrapper label="Full name" htmlFor="st-name" required error={errors.fullName?.message}>
            <Input id="st-name" autoComplete="off" hasError={Boolean(errors.fullName)} {...form.register('fullName')} />
          </FieldWrapper>
          <FieldWrapper label="Class" htmlFor="st-class">
            <SelectInput id="st-class" {...form.register('classId')}>
              <option value="">Choose later</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.gradeName}-{c.section}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
          <FieldWrapper label="Admission number" htmlFor="st-adm" required error={errors.admissionNumber?.message}>
            <Input id="st-adm" hasError={Boolean(errors.admissionNumber)} {...form.register('admissionNumber')} />
          </FieldWrapper>
          <FieldWrapper label="Roll number" htmlFor="st-roll" required error={errors.rollNumber?.message}>
            <Input id="st-roll" hasError={Boolean(errors.rollNumber)} {...form.register('rollNumber')} />
          </FieldWrapper>
          <FieldWrapper label="Date of birth" htmlFor="st-dob" error={errors.dateOfBirth?.message}>
            <Input id="st-dob" type="date" {...form.register('dateOfBirth')} />
          </FieldWrapper>
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Gender" htmlFor="st-gender" required error={errors.gender ? 'Choose one' : undefined}>
              <SelectInput id="st-gender" hasError={Boolean(errors.gender)} defaultValue="" {...form.register('gender')}>
                <option value="" disabled>
                  Choose
                </option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </SelectInput>
            </FieldWrapper>
            <FieldWrapper label="Blood group" htmlFor="st-blood" required error={errors.bloodGroup ? 'Choose one' : undefined}>
              <SelectInput id="st-blood" hasError={Boolean(errors.bloodGroup)} defaultValue="" {...form.register('bloodGroup')}>
                <option value="" disabled>
                  Choose
                </option>
                {BLOOD_GROUP_ENUM.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </SelectInput>
            </FieldWrapper>
          </div>
          <div className="sm:col-span-2">
            <FieldWrapper label="Address" htmlFor="st-address" error={errors.address?.message}>
              <Input id="st-address" {...form.register('address')} />
            </FieldWrapper>
          </div>
        </FormSection>

        <FormSection title="Parent">
          <FieldWrapper label="Name" htmlFor="pa-name" required error={errors.parentName?.message}>
            <Input id="pa-name" autoComplete="off" hasError={Boolean(errors.parentName)} {...form.register('parentName')} />
          </FieldWrapper>
          <FieldWrapper label="Phone" htmlFor="pa-phone" required error={errors.parentPhone?.message}>
            <Input id="pa-phone" type="tel" hasError={Boolean(errors.parentPhone)} {...form.register('parentPhone')} />
          </FieldWrapper>
          <div className="sm:col-span-2">
            <FieldWrapper label="Email" htmlFor="pa-email" required error={errors.parentEmail?.message}>
              <Input id="pa-email" type="email" hasError={Boolean(errors.parentEmail)} {...form.register('parentEmail')} />
            </FieldWrapper>
          </div>
        </FormSection>

        <FormSection title="Logins">
          <label className="flex min-h-11 items-center gap-2.5 sm:col-span-2">
            <input type="checkbox" className="size-5 accent-brand-700" {...form.register('createStudentLogin')} />
            Create a login for the student
          </label>
          {studentLogin ? (
            <>
              <FieldWrapper label="Student email" htmlFor="st-email" required error={errors.studentEmail?.message}>
                <Input id="st-email" type="email" hasError={Boolean(errors.studentEmail)} {...form.register('studentEmail')} />
              </FieldWrapper>
              <FieldWrapper label="Student password" htmlFor="st-password" error={errors.studentPassword?.message} hint="Leave empty to have one made.">
                <PasswordInput id="st-password" autoComplete="new-password" {...form.register('studentPassword')} />
              </FieldWrapper>
            </>
          ) : null}
          <label className="flex min-h-11 items-center gap-2.5 sm:col-span-2">
            <input type="checkbox" className="size-5 accent-brand-700" {...form.register('createParentLogin')} />
            Create a login for the parent, with the email above
          </label>
          {parentLogin ? (
            <FieldWrapper label="Parent password" htmlFor="pa-password" error={errors.parentPassword?.message} hint="Leave empty to have one made.">
              <PasswordInput id="pa-password" autoComplete="new-password" {...form.register('parentPassword')} />
            </FieldWrapper>
          ) : null}
        </FormSection>

        {error ? <AlertBanner variant="error" message={error} /> : null}
        <div className="flex justify-end gap-2">
          <Button size="lg" variant="outline" disabled={admit.isPending} onClick={onClose} type="button">
            Cancel
          </Button>
          <Button size="lg" type="submit" isLoading={admit.isPending}>
            Admit student
          </Button>
        </div>
      </form>
    </Modal>
  );
}
