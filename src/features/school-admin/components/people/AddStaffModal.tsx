import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Upload, X } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Input, PasswordInput, SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import type { StaffRole } from '@/shared/types/auth';
import { useAddTeacherMapping, useCreateStaff } from '../../hooks/useSchoolAdmin';
import { createStaffSchema, type CreateStaffInput } from '../../schemas/schoolAdminSchemas';
import type { ClassSectionItem, PendingStaffUpload, StaffDocumentType, StaffMemberItem, SubjectItem } from '../../types/schoolAdminTypes';
import { STAFF_DOCUMENT_TYPE_OPTIONS } from '../StaffDocumentsModal';
import { SubAdminPermissionsEditor } from '../SubAdminPermissionsEditor';
import type { Credentials } from './CredentialsModal';
import { FormSection } from './FormSection';

type StaffCategoryChoice =
  | 'TEACHER'
  | Exclude<StaffRole, 'CLASS_TEACHER' | 'SUBJECT_TEACHER'>;

const STAFF_CATEGORIES: Array<{ role: Exclude<StaffCategoryChoice, 'TEACHER'>; label: string }> = [
  { role: 'SCHOOL_ADMIN', label: 'School Admin' },
  { role: 'SUB_ADMIN', label: 'Sub Admin' },
  { role: 'HR', label: 'HR & Payroll' },
  { role: 'ACADEMIC_COORDINATOR', label: 'Academic Coordinator' },
  { role: 'EXAM_COORDINATOR', label: 'Exam Coordinator' },
  { role: 'ACCOUNTS_STAFF', label: 'Accounts Staff' },
  { role: 'VAN_DRIVER', label: 'Van Driver' },
];

type TeacherMode = 'both' | 'class_only' | 'subject_only';

const DEFAULT_TITLE_BY_CATEGORY: Record<StaffCategoryChoice, string> = {
  TEACHER: 'Teacher',
  SCHOOL_ADMIN: 'School Admin',
  SUB_ADMIN: 'Sub Admin',
  HR: 'HR Executive',
  ACADEMIC_COORDINATOR: 'Academic Coordinator',
  EXAM_COORDINATOR: 'Exam Coordinator',
  ACCOUNTS_STAFF: 'Accounts Officer',
  VAN_DRIVER: 'Van Driver',
};

const AUTO_TITLES = new Set([
  ...Object.values(DEFAULT_TITLE_BY_CATEGORY),
  'Class Teacher',
  'Subject Teacher',
  '',
]);

function nextCode(staff: StaffMemberItem[]): string {
  const used = new Set(staff.map((s) => s.employeeCode.trim().toUpperCase()));
  let number = 101 + staff.length;
  while (used.has(`EMP-${number}`)) number++;
  return `EMP-${number}`;
}

export function AddStaffModal({
  staff,
  classes,
  subjects,
  academicYearId,
  givableRoles,
  onClose,
  onAdded,
}: {
  staff: StaffMemberItem[];
  classes: ClassSectionItem[];
  subjects: SubjectItem[];
  academicYearId: string;
  givableRoles: StaffRole[];
  onClose: () => void;
  onAdded: (credentials: Credentials) => void;
}) {
  const { toast } = useToast();
  const staffMutation = useCreateStaff();
  const mappingMutation = useAddTeacherMapping();
  const [staffError, setStaffError] = useState<string | null>(null);
  const [pendingStaffUploads, setPendingStaffUploads] = useState<PendingStaffUpload[]>([]);
  const [selectedSubjectClassIds, setSelectedSubjectClassIds] = useState<string[]>([]);

  const staffForm = useForm<CreateStaffInput>({
    resolver: zodResolver(createStaffSchema),
    defaultValues: {
      employeeCode: nextCode(staff),
      fullName: '',
      email: '',
      phone: '',
      designation: 'Teacher',
      department: '',
      primaryRole: 'SUBJECT_TEACHER',
      departmentPermissions: [],
      assignedClassTeacherClassId: '',
      secondarySubjectTeacher: false,
      teachingSubject: '',
      aadhaarNumber: '',
      panNumber: '',
      documentType: 'aadhaar',
      password: '',
    },
  });

  const { control } = staffForm;
  const watchedPrimaryRole = useWatch({ control, name: 'primaryRole' });
  const watchedSecondarySubject = useWatch({ control, name: 'secondarySubjectTeacher' });
  const watchedDeptPermissions = useWatch({ control, name: 'departmentPermissions' });
  const teachingSubject = useWatch({ control, name: 'teachingSubject' });
  const saving = staffMutation.isPending || mappingMutation.isPending;

  const isTeacherRole =
    watchedPrimaryRole === 'CLASS_TEACHER' || watchedPrimaryRole === 'SUBJECT_TEACHER';
  const staffCategory: StaffCategoryChoice = isTeacherRole ? 'TEACHER' : watchedPrimaryRole;
  const teacherMode: TeacherMode =
    watchedPrimaryRole === 'SUBJECT_TEACHER'
      ? 'subject_only'
      : watchedSecondarySubject
        ? 'both'
        : 'class_only';

  const handleStaffCategoryChange = (nextCategory: StaffCategoryChoice) => {
    const currentDesignation = staffForm.getValues('designation').trim();
    if (AUTO_TITLES.has(currentDesignation)) {
      staffForm.setValue('designation', DEFAULT_TITLE_BY_CATEGORY[nextCategory]);
    }
    if (nextCategory === 'TEACHER') {
      staffForm.setValue('primaryRole', 'SUBJECT_TEACHER', { shouldValidate: true });
      staffForm.setValue('secondarySubjectTeacher', false, { shouldValidate: true });
      staffForm.setValue('departmentPermissions', [], { shouldValidate: true });
    } else {
      staffForm.setValue('primaryRole', nextCategory, { shouldValidate: true });
      staffForm.setValue('secondarySubjectTeacher', false, { shouldValidate: true });
      if (nextCategory !== 'SUB_ADMIN') {
        staffForm.setValue('departmentPermissions', [], { shouldValidate: true });
      }
    }
  };

  const handleTeacherModeChange = (mode: TeacherMode) => {
    if (mode === 'subject_only') {
      staffForm.setValue('primaryRole', 'SUBJECT_TEACHER', { shouldValidate: true });
      staffForm.setValue('secondarySubjectTeacher', false, { shouldValidate: true });
    } else if (mode === 'class_only') {
      staffForm.setValue('primaryRole', 'CLASS_TEACHER', { shouldValidate: true });
      staffForm.setValue('secondarySubjectTeacher', false, { shouldValidate: true });
    } else {
      staffForm.setValue('primaryRole', 'CLASS_TEACHER', { shouldValidate: true });
      staffForm.setValue('secondarySubjectTeacher', true, { shouldValidate: true });
    }
  };

  const showClassInChargeField = isTeacherRole && teacherMode !== 'subject_only';
  const showSubjectField = isTeacherRole && teacherMode !== 'class_only';

  const handleStaffFileChange = (files: FileList | null) => {
    if (!files) return;
    const rawType = staffForm.getValues('documentType') || 'aadhaar';
    const validType = STAFF_DOCUMENT_TYPE_OPTIONS.some((opt) => opt.value === rawType)
      ? (rawType as StaffDocumentType)
      : 'other';
    const label =
      STAFF_DOCUMENT_TYPE_OPTIONS.find((opt) => opt.value === validType)?.label ??
      'Staff Document';
    const next: PendingStaffUpload[] = Array.from(files).map((file) => ({
      file,
      documentType: validType,
      title: label,
    }));
    setPendingStaffUploads((prev) => [...prev, ...next]);
  };

  const onCreateStaff = async (vals: CreateStaffInput) => {
    setStaffError(null);
    const code = vals.employeeCode.trim().toUpperCase();
    if (staff.some((s) => s.employeeCode.trim().toUpperCase() === code)) {
      staffForm.setError('employeeCode', { type: 'manual', message: 'Someone already has this code.' });
      return;
    }
    if (staff.some((s) => s.email.trim().toLowerCase() === vals.email.trim().toLowerCase())) {
      staffForm.setError('email', { type: 'manual', message: 'Someone already has this email.' });
      return;
    }
    let created: StaffMemberItem;
    try {
      created = await staffMutation.mutateAsync({ ...vals, pendingUploads: pendingStaffUploads });
    } catch (err) {
      setStaffError(applyApiErrorsToForm(err, staffForm.setError));
      return;
    }

    // The person exists now. Anything that fails after this is reported, not hidden.
    const problems: string[] = [];
    const nameOf = (classId: string) => {
      const c = classes.find((item) => item.id === classId);
      return c ? `${c.gradeName}-${c.section}` : 'a class';
    };
    if (showClassInChargeField && vals.assignedClassTeacherClassId) {
      try {
        await mappingMutation.mutateAsync({
          academicYearId,
          classId: vals.assignedClassTeacherClassId,
          staffId: created.id,
          roleType: 'CLASS_TEACHER',
        });
      } catch {
        problems.push(`class teacher of ${nameOf(vals.assignedClassTeacherClassId)}`);
      }
    }
    const subject = showSubjectField ? subjects.find((s) => s.name === vals.teachingSubject) : undefined;
    if (subject) {
      for (const classId of selectedSubjectClassIds) {
        try {
          await mappingMutation.mutateAsync({ academicYearId, classId, subjectId: subject.id, staffId: created.id, roleType: 'SUBJECT_TEACHER' });
        } catch {
          problems.push(`${subject.name} in ${nameOf(classId)}`);
        }
      }
    }
    toast({ title: `${vals.fullName} added`, variant: 'success' });
    const notes = [
      problems.length > 0 ? `Not saved: ${problems.join(', ')}. Set this under Teaching.` : null,
      created.uploadWarnings?.length ? `Documents not uploaded: ${created.uploadWarnings.join('; ')}.` : null,
      created.temporaryPassword ? null : 'No password came back from the server, so it cannot be shown here.',
    ].filter(Boolean);
    onAdded({
      name: vals.fullName,
      lines: [
        { label: 'Email', value: vals.email },
        ...(created.temporaryPassword ? [{ label: 'Password', value: created.temporaryPassword }] : []),
      ],
      note: notes.length > 0 ? notes.join(' ') : undefined,
    });
  };
  const { errors } = staffForm.formState;

  return (
    <Modal open onOpenChange={(open) => !open && !saving && onClose()} title="Add a staff member" maxWidth="max-w-2xl">
      <form onSubmit={staffForm.handleSubmit(onCreateStaff)} className="space-y-5 text-sm" noValidate>
        <FormSection title="Person">
          <FieldWrapper label="Full name" htmlFor="sf-name" required error={errors.fullName?.message}>
            <Input id="sf-name" autoComplete="off" hasError={Boolean(errors.fullName)} {...staffForm.register('fullName')} />
          </FieldWrapper>
          <FieldWrapper label="Phone" htmlFor="sf-phone" error={errors.phone?.message}>
            <Input id="sf-phone" type="tel" {...staffForm.register('phone')} />
          </FieldWrapper>
          <FieldWrapper label="Email" htmlFor="sf-email" required error={errors.email?.message} hint="They sign in with this.">
            <Input id="sf-email" type="email" hasError={Boolean(errors.email)} {...staffForm.register('email')} />
          </FieldWrapper>
          <FieldWrapper label="Password" htmlFor="sf-password" error={errors.password?.message} hint="Leave empty to have one made.">
            <PasswordInput id="sf-password" autoComplete="new-password" {...staffForm.register('password')} />
          </FieldWrapper>
        </FormSection>

        <FormSection title="Job">
          <FieldWrapper label="Role" htmlFor="sf-role" required hint="This decides what they can see and do.">
            <SelectInput id="sf-role" value={staffCategory} onChange={(e) => handleStaffCategoryChange(e.target.value as StaffCategoryChoice)}>
              <option value="TEACHER">Teacher</option>
              {STAFF_CATEGORIES.filter(({ role }) => givableRoles.includes(role)).map(({ role, label }) => (
                <option key={role} value={role}>
                  {label}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
          <FieldWrapper label="Job title" htmlFor="sf-title" required error={errors.designation?.message} hint="Shown on payslips.">
            <Input id="sf-title" hasError={Boolean(errors.designation)} {...staffForm.register('designation')} />
          </FieldWrapper>
          <FieldWrapper label="Employee code" htmlFor="sf-code" required error={errors.employeeCode?.message}>
            <Input id="sf-code" hasError={Boolean(errors.employeeCode)} {...staffForm.register('employeeCode')} />
          </FieldWrapper>
          <FieldWrapper label="Department" htmlFor="sf-department" error={errors.department?.message}>
            <Input id="sf-department" {...staffForm.register('department')} />
          </FieldWrapper>
        </FormSection>

        {isTeacherRole ? (
          <FormSection title="Teaching">
            <div role="group" aria-label="Kind of teacher" className="flex flex-wrap gap-2 sm:col-span-2">
              {(
                [
                  { id: 'subject_only', label: 'Subject teacher' },
                  { id: 'class_only', label: 'Class teacher' },
                  { id: 'both', label: 'Both' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={teacherMode === option.id}
                  onClick={() => handleTeacherModeChange(option.id)}
                  className={`h-11 flex-[1_1_120px] cursor-pointer rounded-[10px] border px-3 font-semibold ${
                    teacherMode === option.id ? 'border-brand-700 bg-brand-50 text-brand-700 ring-1 ring-brand-700' : 'border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {showClassInChargeField ? (
              <FieldWrapper label="Class teacher of" htmlFor="sf-class">
                <SelectInput id="sf-class" {...staffForm.register('assignedClassTeacherClassId')}>
                  <option value="">Choose later</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.gradeName}-{c.section}
                      {c.classTeacherStaffId ? ' (has a class teacher)' : ''}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
            ) : null}
            {showSubjectField ? (
              <FieldWrapper label="Subject" htmlFor="sf-subject" hint={subjects.length === 0 ? 'Add subjects under Timetables first.' : undefined}>
                <SelectInput id="sf-subject" {...staffForm.register('teachingSubject')}>
                  <option value="">Choose later</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
            ) : null}
            {showSubjectField && teachingSubject && classes.length > 0 ? (
              <div className="sm:col-span-2">
                <p className="mb-1.5 text-[13px] font-semibold">Teaches {teachingSubject} in</p>
                <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                  {classes.map((c) => {
                    const active = selectedSubjectClassIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedSubjectClassIds((prev) => (active ? prev.filter((id) => id !== c.id) : [...prev, c.id]))}
                        className={`h-10 min-w-14 cursor-pointer rounded-lg border px-2.5 text-[13px] font-semibold ${
                          active ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-300 bg-white text-slate-700'
                        }`}
                      >
                        {c.gradeName}-{c.section}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </FormSection>
        ) : null}

        {watchedPrimaryRole === 'SUB_ADMIN' ? (
          <div className="space-y-2">
            <SubAdminPermissionsEditor
              value={watchedDeptPermissions}
              onChange={(next) =>
                staffForm.setValue('departmentPermissions', next, { shouldValidate: true })
              }
            />
            {errors.departmentPermissions?.message ? (
              <p className="text-xs font-medium text-rose-600">
                {errors.departmentPermissions.message}
              </p>
            ) : null}
          </div>
        ) : null}

        <FormSection title="Identity and documents">
          <FieldWrapper label="Aadhaar number" htmlFor="sf-aadhaar" error={errors.aadhaarNumber?.message}>
            <Input id="sf-aadhaar" inputMode="numeric" maxLength={14} hasError={Boolean(errors.aadhaarNumber)} {...staffForm.register('aadhaarNumber')} />
          </FieldWrapper>
          <FieldWrapper label="PAN" htmlFor="sf-pan" error={errors.panNumber?.message}>
            <Input id="sf-pan" maxLength={10} className="uppercase" hasError={Boolean(errors.panNumber)} {...staffForm.register('panNumber')} />
          </FieldWrapper>
          <FieldWrapper label="Document type" htmlFor="sf-doc">
            <SelectInput id="sf-doc" {...staffForm.register('documentType')}>
              {STAFF_DOCUMENT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
          <div className="flex items-end">
            <label className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-dashed border-slate-400 bg-white px-3 font-semibold text-brand-700 focus-within:ring-2 focus-within:ring-brand-700/40 hover:bg-slate-50">
              <Upload className="size-4" /> Choose PDF or photo
              <input
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.webp"
                className="sr-only"
                onChange={(e) => {
                  handleStaffFileChange(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          <div className="sm:col-span-2 empty:hidden">
            {pendingStaffUploads.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {pendingStaffUploads.map((item, idx) => (
                  <Badge key={`${item.file.name}-${idx}`} tone="emerald" className="pr-1.5">
                    <span>
                      {item.title ?? item.documentType}: {item.file.name} (
                      {Math.max(1, Math.round(item.file.size / 1024))} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingStaffUploads((prev) =>
                          prev.filter((_, itemIdx) => itemIdx !== idx),
                        )
                      }
                      aria-label={`Remove ${item.file.name}`}
                      className="ml-1 rounded-full p-0.5 text-brand-800 transition hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>
        </FormSection>

        {staffError ? <AlertBanner variant="error" message={staffError} /> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" size="lg" variant="outline" disabled={saving} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="lg" isLoading={saving}>
            Add staff member
          </Button>
        </div>
      </form>
    </Modal>
  );
}
