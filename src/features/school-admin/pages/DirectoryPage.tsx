import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Check,
  Copy,
  FileCheck2,
  FolderOpen,
  GraduationCap,
  Link2,
  Plus,
  Search,
  Shield,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { CsvBulkImportModal } from '@/features/onboarding/components/CsvBulkImportModal';
import { OnboardingHubPanel } from '@/features/onboarding/components/OnboardingHubPanel';
import { useOnboardingRequests } from '@/features/onboarding/hooks/useOnboarding';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import {
  FieldWrapper,
  Input,
  PasswordInput,
  SelectInput,
} from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '@/shared/components/ui/Primitives';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import {
  STAFF_ROLES,
  canDeleteImportant,
  getPermissionGrantLabel,
  getRoleLabel,
  hasSubAdminDept,
  type StaffRole,
} from '@/shared/types/auth';
import {
  STAFF_DOCUMENT_TYPE_OPTIONS,
  StaffDocumentsModal,
} from '../components/StaffDocumentsModal';
import { SubAdminPermissionsEditor } from '../components/SubAdminPermissionsEditor';
import {
  useAcademicYears,
  useAddTeacherMapping,
  useAdmitStudent,
  useClasses,
  useCreateStaff,
  useDeleteStaff,
  useDeleteStudent,
  useDeleteTeacherMapping,
  useRemoveClassTeacher,
  useStaffList,
  useStudentsList,
  useSubjects,
  useTeacherMappings,
  useUpdateStaffPermissions,
} from '../hooks/useSchoolAdmin';
import {
  BLOOD_GROUP_ENUM,
  SUBJECT_ENUM_OPTIONS,
  admitStudentSchema,
  createStaffSchema,
  type AdmitStudentInput,
  type CreateStaffInput,
} from '../schemas/schoolAdminSchemas';
import type {
  PendingStaffUpload,
  StaffDocumentType,
  StaffMemberItem,
} from '../types/schoolAdminTypes';

const STUDENT_DOC_OPTIONS = [
  'Birth Certificate',
  'Transfer Certificate (TC)',
  'Student Aadhaar Copy',
  'Passport Photos',
];

type StaffCategoryChoice =
  | 'TEACHER'
  | Exclude<StaffRole, 'CLASS_TEACHER' | 'SUBJECT_TEACHER'>;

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

export function DirectoryPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isSchoolAdmin = Boolean(user?.effectiveRoles.includes('SCHOOL_ADMIN'));
  const canManageStudents = isSchoolAdmin || hasSubAdminDept(user, 'directory');
  const canManageTeachersOrStaff =
    isSchoolAdmin || hasSubAdminDept(user, 'directory') || hasSubAdminDept(user, 'teachers');
  const canManageTeacherMapping =
    canManageTeachersOrStaff || hasSubAdminDept(user, 'academics');
  const isStaffOnlyView = !canManageStudents && !canManageTeachersOrStaff && !canManageTeacherMapping;
  const canDeleteStudents = canDeleteImportant(user, 'directory');
  const canDeleteStaff = canDeleteImportant(user, 'teachers', 'hr', 'transport');
  const canDeleteMappings = canDeleteImportant(user, 'teachers', 'academics');

  const rawTab = searchParams.get('tab');
  const activeTab: 'students' | 'staff' | 'mapping' | 'onboarding' = isStaffOnlyView
    ? 'staff'
    : rawTab === 'staff' ||
        (rawTab === 'mapping' && canManageTeacherMapping) ||
        (rawTab === 'onboarding' && (canManageStudents || canManageTeachersOrStaff))
      ? rawTab
      : canManageStudents
        ? 'students'
        : 'staff';
  const handleTabChange = (nextTab: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  };

  const years = useAcademicYears();
  const students = useStudentsList();
  const staff = useStaffList();
  const classes = useClasses();
  const subjects = useSubjects();
  const mappings = useTeacherMappings();
  const pendingRequests = useOnboardingRequests({ status: 'pending' });

  const admitMutation = useAdmitStudent();
  const staffMutation = useCreateStaff();
  const mappingMutation = useAddTeacherMapping();
  const updatePermsMutation = useUpdateStaffPermissions();
  const deleteStaffMutation = useDeleteStaff();
  const deleteStudentMutation = useDeleteStudent();
  const removeClassTeacherMutation = useRemoveClassTeacher();
  const deleteMappingMutation = useDeleteTeacherMapping();

  const [studentModal, setStudentModal] = useState(false);
  const [staffModal, setStaffModal] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [studentError, setStudentError] = useState<string | null>(null);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('');
  const [staffRoleFilter, setStaffRoleFilter] = useState('');
  const [pendingStaffUploads, setPendingStaffUploads] = useState<PendingStaffUpload[]>([]);
  const [docsModalStaff, setDocsModalStaff] = useState<StaffMemberItem | null>(null);
  const [selectedSubjectClassIds, setSelectedSubjectClassIds] = useState<string[]>([]);
  const [studentDocsChecklist, setStudentDocsChecklist] = useState<string[]>([
    'Birth Certificate',
    'Student Aadhaar Copy',
  ]);
  const [editingPermsStaff, setEditingPermsStaff] = useState<{
    id: string;
    fullName: string;
    department: string;
    permissions: string[];
  } | null>(null);
  const [editPermsError, setEditPermsError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'student' | 'staff' | 'classTeacher' | 'subjectMapping';
    id: string;
    label: string;
  } | null>(null);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);
  const [copiedVal, setCopiedVal] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [provisionedCredInfo, setProvisionedCredInfo] = useState<{
    title: string;
    lines: { label: string; value: string }[];
    note?: string;
  } | null>(null);

  const [mapClassId, setMapClassId] = useState('');
  const [mapSubjectId, setMapSubjectId] = useState('');
  const [mapStaffId, setMapStaffId] = useState('');
  const [mapRoleType, setMapRoleType] = useState<'CLASS_TEACHER' | 'SUBJECT_TEACHER'>('SUBJECT_TEACHER');
  const [mapErr, setMapErr] = useState<string | null>(null);

  const studentForm = useForm<AdmitStudentInput>({
    resolver: zodResolver(admitStudentSchema),
    defaultValues: {
      admissionNumber: '',
      rollNumber: '',
      fullName: '',
      bloodGroup: 'O+',
      dateOfBirth: '',
      gender: 'male',
      aadhaarNumber: '',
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

  const staffForm = useForm<CreateStaffInput>({
    resolver: zodResolver(createStaffSchema),
    defaultValues: {
      employeeCode: '',
      fullName: '',
      email: '',
      phone: '',
      designation: 'Teacher',
      department: '',
      primaryRole: 'CLASS_TEACHER',
      departmentPermissions: [],
      assignedClassTeacherClassId: '',
      secondarySubjectTeacher: true,
      teachingSubject: '',
      aadhaarNumber: '',
      panNumber: '',
      documentType: 'aadhaar',
      password: '',
    },
  });

  const watchedPrimaryRole = staffForm.watch('primaryRole');
  const watchedSecondarySubject = staffForm.watch('secondarySubjectTeacher');
  const watchedDeptPermissions = staffForm.watch('departmentPermissions') ?? [];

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
      staffForm.setValue('primaryRole', 'CLASS_TEACHER', { shouldValidate: true });
      staffForm.setValue('secondarySubjectTeacher', true, { shouldValidate: true });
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

  const filteredStaff = (staff.data ?? []).filter((st) => {
    if (staffRoleFilter && st.primaryRole !== staffRoleFilter) return false;
    return true;
  });

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteErr(null);
    try {
      if (deleteTarget.kind === 'student') {
        await deleteStudentMutation.mutateAsync(deleteTarget.id);
      } else if (deleteTarget.kind === 'staff') {
        await deleteStaffMutation.mutateAsync(deleteTarget.id);
      } else if (deleteTarget.kind === 'classTeacher') {
        await removeClassTeacherMutation.mutateAsync(deleteTarget.id);
      } else {
        await deleteMappingMutation.mutateAsync(deleteTarget.id);
      }
      toast({
        title: 'Deleted Successfully',
        description: `${deleteTarget.label} has been removed.`,
        variant: 'success',
      });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteErr(getSafeErrorMessage(err));
    }
  };

  const handleSaveSubAdminPerms = async () => {
    if (!editingPermsStaff) return;
    setEditPermsError(null);
    if (editingPermsStaff.permissions.length === 0) {
      setEditPermsError('Select at least one department permission for this Sub Admin.');
      return;
    }
    try {
      await updatePermsMutation.mutateAsync({
        staffId: editingPermsStaff.id,
        departmentPermissions: editingPermsStaff.permissions,
        department: editingPermsStaff.department.trim() || null,
      });
      toast({
        title: 'Saved Successfully',
        description: `Updated department permissions for ${editingPermsStaff.fullName}.`,
        variant: 'success',
      });
      setEditingPermsStaff(null);
    } catch (err) {
      setEditPermsError(getSafeErrorMessage(err));
    }
  };

  const availableSubjectsEnum = Array.from(
    new Set([
      ...(subjects.data ?? []).map((s) => s.name),
      ...SUBJECT_ENUM_OPTIONS,
    ]),
  );

  const classLabelById = new Map(
    (classes.data ?? []).map((c) => [c.id, `Grade ${c.gradeName}-${c.section}`]),
  );
  const subjectNameById = new Map((subjects.data ?? []).map((s) => [s.id, s.name]));
  const staffNameById = new Map((staff.data ?? []).map((s) => [s.id, s.fullName]));
  const activeAcademicYearId =
    years.data?.find((y) => y.isCurrent)?.id ?? years.data?.[0]?.id ?? '';

  const filteredStudents = (students.data ?? []).filter((s) => {
    if (studentClassFilter && s.classId !== studentClassFilter) return false;
    if (studentSearch.trim()) {
      const q = studentSearch.toLowerCase();
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.admissionNumber.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const copyText = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedVal(val);
      window.setTimeout(() => setCopiedVal(null), 2000);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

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

  const copyAllCredentials = async (title: string, lines: { label: string; value: string }[]) => {
    const text = [title, ...lines.map((l) => `${l.label}: ${l.value}`)].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAll(true);
      toast({ title: 'All Credentials Copied', variant: 'success' });
      window.setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  const openAddStaffModal = () => {
    setStaffError(null);
    setSelectedSubjectClassIds([]);
    const existingCodes = new Set(
      (staff.data ?? []).map((s) => s.employeeCode.trim().toUpperCase()),
    );
    let nextNum = 101 + (staff.data?.length ?? 0);
    while (existingCodes.has(`EMP-${nextNum}`)) {
      nextNum++;
    }
    staffForm.setValue('employeeCode', `EMP-${nextNum}`);
    setStaffModal(true);
  };

  const openAdmitStudentModal = () => {
    setStudentError(null);
    const existingAdm = new Set(
      (students.data ?? []).map((s) => s.admissionNumber.trim().toUpperCase()),
    );
    let nextNum = 1 + (students.data?.length ?? 0);
    while (existingAdm.has(`ADM-2026-${String(nextNum).padStart(3, '0')}`)) {
      nextNum++;
    }
    studentForm.setValue('admissionNumber', `ADM-2026-${String(nextNum).padStart(3, '0')}`);
    setStudentModal(true);
  };

  const onAdmitStudent = async (vals: AdmitStudentInput) => {
    setStudentError(null);
    const admNorm = vals.admissionNumber.trim().toUpperCase();
    if ((students.data ?? []).some((s) => s.admissionNumber.trim().toUpperCase() === admNorm)) {
      studentForm.setError('admissionNumber', {
        type: 'manual',
        message: `Admission number "${vals.admissionNumber}" already exists in this school.`,
      });
      return;
    }
    try {
      const res = await admitMutation.mutateAsync({
        ...vals,
        documentsChecklist: studentDocsChecklist,
      });
      toast({ title: 'Student Admitted', description: vals.fullName, variant: 'success' });
      studentForm.reset();
      setStudentModal(false);
      if (res.generatedCredentials) {
        const lines: { label: string; value: string }[] = [];
        if (res.generatedCredentials.studentEmail) {
          lines.push({ label: 'Student Login Email', value: res.generatedCredentials.studentEmail });
        }
        if (res.generatedCredentials.studentPassword) {
          lines.push({ label: 'Student Password', value: res.generatedCredentials.studentPassword });
        }
        if (res.generatedCredentials.parentEmail) {
          lines.push({ label: 'Parent Login Email', value: res.generatedCredentials.parentEmail });
        }
        if (res.generatedCredentials.parentPassword) {
          lines.push({ label: 'Parent Password', value: res.generatedCredentials.parentPassword });
        }
        if (lines.length > 0) {
          const missingPass =
            (vals.createParentLogin && !res.generatedCredentials.parentPassword) ||
            (vals.createStudentLogin && !res.generatedCredentials.studentPassword);
          setProvisionedCredInfo({
            title: `Login Credentials — ${vals.fullName}`,
            lines,
            note: missingPass
              ? 'Backend created the account(s) without returning plain-text password(s) in the response. Check backend logs or set optional passwords.'
              : undefined,
          });
        }
      }
    } catch (err) {
      setStudentError(applyApiErrorsToForm(err, studentForm.setError));
    }
  };

  const onCreateStaff = async (vals: CreateStaffInput) => {
    setStaffError(null);
    const codeNorm = vals.employeeCode.trim().toUpperCase();
    const emailNorm = vals.email.trim().toLowerCase();
    const existingStaff = staff.data ?? [];
    if (existingStaff.some((s) => s.employeeCode.trim().toUpperCase() === codeNorm)) {
      staffForm.setError('employeeCode', {
        type: 'manual',
        message: `Employee Code "${vals.employeeCode}" already exists. Use a unique code.`,
      });
      return;
    }
    if (existingStaff.some((s) => s.email.trim().toLowerCase() === emailNorm)) {
      staffForm.setError('email', {
        type: 'manual',
        message: `Email "${vals.email}" is already registered in this school.`,
      });
      return;
    }
    try {
      const assignedClassTeacherLabel = vals.assignedClassTeacherClassId
        ? classLabelById.get(vals.assignedClassTeacherClassId)
        : undefined;
      const subjectClassLabels = selectedSubjectClassIds
        .map((id) => classLabelById.get(id))
        .filter((v): v is string => Boolean(v));

      const res = await staffMutation.mutateAsync({
        ...vals,
        pendingUploads: pendingStaffUploads,
        assignedClassTeacherLabel,
        subjectClassIds: selectedSubjectClassIds,
        subjectClassLabels,
      });

      // Persist Class Teacher / Subject Teacher DB assignments when IDs are available
      if (res.id) {
        if (vals.primaryRole === 'CLASS_TEACHER' && vals.assignedClassTeacherClassId) {
          try {
            await mappingMutation.mutateAsync({
              academicYearId: activeAcademicYearId,
              classId: vals.assignedClassTeacherClassId,
              staffId: res.id,
              roleType: 'CLASS_TEACHER',
            });
          } catch {
            // Staff created; teacher mapping tab can adjust class assignment if needed
          }
        }
        const matchedSubject = (subjects.data ?? []).find(
          (sub) => sub.name.toLowerCase() === vals.teachingSubject?.trim().toLowerCase(),
        );
        if (matchedSubject && activeAcademicYearId && selectedSubjectClassIds.length > 0) {
          for (const cid of selectedSubjectClassIds) {
            try {
              await mappingMutation.mutateAsync({
                academicYearId: activeAcademicYearId,
                classId: cid,
                subjectId: matchedSubject.id,
                staffId: res.id,
                roleType: 'SUBJECT_TEACHER',
              });
            } catch {
              // Continue assigning remaining classes
            }
          }
        }
      }

      toast({
        title: 'Staff Provisioned',
        description:
          res.uploadWarnings && res.uploadWarnings.length > 0
            ? `${vals.fullName} created, but some documents failed to upload: ${res.uploadWarnings.join('; ')}`
            : `${vals.fullName} login created${pendingStaffUploads.length > 0 ? ' & documents uploaded to Neon Storage' : ''}.`,
        variant: res.uploadWarnings && res.uploadWarnings.length > 0 ? 'error' : 'success',
      });
      staffForm.reset();
      setPendingStaffUploads([]);
      setSelectedSubjectClassIds([]);
      setStaffModal(false);
      setProvisionedCredInfo({
        title: `Staff Credentials — ${vals.fullName}`,
        lines: [
          { label: 'Login Email', value: vals.email },
          ...(res.temporaryPassword
            ? [{ label: 'Temporary Password', value: res.temporaryPassword }]
            : []),
        ],
        note: res.temporaryPassword
          ? undefined
          : 'Backend provisioned the staff account without returning a plain-text password in the response.',
      });
    } catch (err) {
      setStaffError(applyApiErrorsToForm(err, staffForm.setError));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Campus Directory"
        title={isStaffOnlyView ? 'Staff Directory' : 'Students, Staff & Role Governance'}
        subtitle={
          isStaffOnlyView
            ? 'View and manage existing school staff records.'
            : 'Manage student admissions, employee onboarding, KYC verification, Sub-Admin permissions, and teaching assignments.'
        }
        actions={
          !canManageStudents && !canManageTeachersOrStaff ? undefined : (
            <div className="flex flex-wrap gap-2">
              {canManageStudents || canManageTeachersOrStaff ? (
                <Button variant="secondary" onClick={() => setCsvModalOpen(true)}>
                  <Upload className="h-4 w-4" /> Import CSV
                </Button>
              ) : null}
              {canManageTeachersOrStaff ? (
                <Button variant="outline" onClick={openAddStaffModal}>
                  <Plus className="h-4 w-4" /> Add Staff
                </Button>
              ) : null}
              {canManageStudents ? (
                <Button onClick={openAdmitStudentModal}>
                  <Plus className="h-4 w-4" /> Admit Student
                </Button>
              ) : null}
            </div>
          )
        }
      />

      {canManageStudents && students.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(students.error)} />
      ) : null}
      {staff.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(staff.error)} />
      ) : null}

      <TabsRoot value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            {canManageStudents ? (
              <TabsTrigger value="students">
                <GraduationCap className="h-3.5 w-3.5" /> Students ({students.data?.length ?? 0})
              </TabsTrigger>
            ) : null}
            <TabsTrigger value="staff">
              <Users className="h-3.5 w-3.5" /> Staff ({staff.data?.length ?? 0})
            </TabsTrigger>
            {canManageTeacherMapping ? (
              <TabsTrigger value="mapping">Teacher Mapping</TabsTrigger>
            ) : null}
            {canManageStudents || canManageTeachersOrStaff ? (
              <TabsTrigger value="onboarding">
                <Link2 className="h-3.5 w-3.5" /> Invites &amp; Approvals ({pendingRequests.data?.length ?? 0})
              </TabsTrigger>
            ) : null}
          </TabsList>
          {canManageTeacherMapping ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => navigate('/school-admin/academics?tab=classes')}
            >
              Classes &amp; Timetables →
            </Button>
          ) : null}
        </div>

        <TabsContent value="students">
          <Card>
            <CardHeader
              title="Student Directory"
              description="Enrolled students with guardian contacts and verified admission documents."
              action={
                <div className="flex flex-wrap gap-2">
                  <SelectInput
                    value={studentClassFilter}
                    onChange={(e) => setStudentClassFilter(e.target.value)}
                    className="w-36"
                  >
                    <option value="">All Classes</option>
                    {(classes.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        Grade {c.gradeName}-{c.section}
                      </option>
                    ))}
                  </SelectInput>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-3 left-3 h-3.5 w-3.5 text-slate-400" />
                    <Input
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Search student..."
                      className="w-44 pl-8"
                    />
                  </div>
                </div>
              }
            />
            <CardContent className="p-0">
              {students.isLoading ? (
                <div className="p-5"><SkeletonBlock className="h-24" /></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-hairline bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Student</th>
                        <th className="px-5 py-3">Class</th>
                        <th className="px-5 py-3">Admission / Roll</th>
                        <th className="px-5 py-3">Aadhaar / Blood</th>
                        <th className="px-5 py-3">Parent Contact</th>
                        {canDeleteStudents ? <th className="px-5 py-3 text-right">Actions</th> : null}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStudents.map((s) => (
                        <tr key={s.id}>
                          <td className="px-5 py-3">
                            <p className="font-semibold text-slate-900">{s.fullName}</p>
                            {s.documentsChecklist && s.documentsChecklist.length > 0 ? (
                              <p className="text-[11px] text-emerald-700">
                                {s.documentsChecklist.length} docs verified
                              </p>
                            ) : null}
                          </td>
                          <td className="px-5 py-3 text-xs text-slate-600">
                            {s.className ?? (s.classId ? classLabelById.get(s.classId) : undefined) ?? 'Unassigned'}
                          </td>
                          <td className="px-5 py-3 font-mono text-xs text-slate-600">
                            {s.admissionNumber} • {s.rollNumber}
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge tone="rose">{s.bloodGroup ?? '—'}</Badge>
                              {s.aadhaarMasked ? (
                                <Badge tone="slate" className="font-mono">
                                  {s.aadhaarMasked}
                                </Badge>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-5 py-3 text-xs text-slate-600">
                            {s.parentName ?? '—'} {s.parentPhone ? `(${s.parentPhone})` : ''}
                          </td>
                          {canDeleteStudents ? (
                            <td className="px-5 py-3 text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label={`Delete ${s.fullName}`}
                                onClick={() => {
                                  setDeleteErr(null);
                                  setDeleteTarget({
                                    kind: 'student',
                                    id: s.id,
                                    label: `${s.fullName} (${s.admissionNumber})`,
                                  });
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                              </Button>
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="staff">
          <Card>
            <CardHeader
              title="Staff Directory, Roles, Sub-Admin Departments & KYC"
              description="Displays all school roles (Admin, Sub Admin, HR, Coordinators, Accounts, Teachers, Van Drivers) and department permissions."
              action={
                <SelectInput
                  value={staffRoleFilter}
                  onChange={(e) => setStaffRoleFilter(e.target.value)}
                  className="w-44"
                >
                  <option value="">All Roles</option>
                  {STAFF_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {getRoleLabel(r)}
                    </option>
                  ))}
                </SelectInput>
              }
            />
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-hairline bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Name &amp; Code</th>
                      <th className="px-5 py-3">Contact &amp; Assignment</th>
                      <th className="px-5 py-3">Roles &amp; Departments</th>
                      <th className="px-5 py-3">KYC &amp; Docs</th>
                      {canManageTeachersOrStaff || isSchoolAdmin || canDeleteStaff ? (
                        <th className="px-5 py-3 text-right">Actions</th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStaff.map((st) => (
                      <tr key={st.id}>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900">{st.fullName}</p>
                          <p className="font-mono text-xs text-slate-500">
                            {st.employeeCode} • {st.designation}
                          </p>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600">
                          <p>{st.email}</p>
                          {st.phone ? <p className="text-[11px] text-slate-500">{st.phone}</p> : null}
                          <div className="mt-1 flex flex-wrap gap-1">
                            {st.department ? <Badge tone="slate">{st.department}</Badge> : null}
                            {st.assignedClassTeacherLabel ? (
                              <Badge tone="emerald">
                                Class In-Charge: {st.assignedClassTeacherLabel}
                              </Badge>
                            ) : null}
                            {st.teachingSubject ? (
                              <Badge tone="indigo">
                                Subject: {st.teachingSubject}
                                {st.subjectClassLabels && st.subjectClassLabels.length > 0
                                  ? ` (${st.subjectClassLabels.join(', ')})`
                                  : ''}
                              </Badge>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap gap-1">
                            <Badge tone="teal">{getRoleLabel(st.primaryRole)}</Badge>
                            {(st.secondaryRoles ?? []).map((r) => (
                              <Badge key={r} tone="indigo">
                                {getRoleLabel(r)}
                              </Badge>
                            ))}
                          </div>
                          {st.departmentPermissions && st.departmentPermissions.length > 0 ? (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {st.departmentPermissions.map((dept) => (
                                <Badge key={dept} tone="amber">
                                  {getPermissionGrantLabel(dept)}
                                </Badge>
                              ))}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-5 py-3 text-xs">
                          <div className="flex flex-wrap gap-1">
                            {st.aadhaarMasked ? (
                              <Badge tone="slate" className="font-mono">UID: {st.aadhaarMasked}</Badge>
                            ) : null}
                            {st.panMasked ? (
                              <Badge tone="amber" className="font-mono">PAN: {st.panMasked}</Badge>
                            ) : null}
                            {(st.documentsCount ?? st.documents?.length ?? 0) > 0 ? (
                              <Badge tone="emerald">
                                <FileCheck2 className="h-3 w-3" />{' '}
                                {st.documentsCount ?? st.documents?.length} file(s)
                              </Badge>
                            ) : (
                              <span className="text-[11px] text-slate-400">No files</span>
                            )}
                          </div>
                        </td>
                        {canManageTeachersOrStaff || isSchoolAdmin || canDeleteStaff ? (
                          <td className="px-5 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setDocsModalStaff(st)}
                              >
                                <FolderOpen className="h-3.5 w-3.5" /> Docs
                              </Button>
                              {isSchoolAdmin && st.primaryRole === 'SUB_ADMIN' ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setEditPermsError(null);
                                    setEditingPermsStaff({
                                      id: st.id,
                                      fullName: st.fullName,
                                      department: st.department ?? '',
                                      permissions: [...(st.departmentPermissions ?? [])],
                                    });
                                  }}
                                >
                                  <Shield className="h-3.5 w-3.5" /> Permissions
                                </Button>
                              ) : null}
                              {canDeleteStaff ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  aria-label={`Delete ${st.fullName}`}
                                  onClick={() => {
                                    setDeleteErr(null);
                                    setDeleteTarget({
                                      kind: 'staff',
                                      id: st.id,
                                      label: `${st.fullName} (${st.employeeCode})`,
                                    });
                                  }}
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                                </Button>
                              ) : null}
                            </div>
                          </td>
                        ) : null}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="mapping">
          <Card>
            <CardHeader
              title="Class & Subject Teacher Mapping"
              description="Assign Class Teachers and Subject Teachers directly in the school database."
            />
            <CardContent className="space-y-4">
              {mapErr ? <AlertBanner variant="error" message={mapErr} /> : null}
              <div className="grid gap-3 sm:grid-cols-4">
                <SelectInput
                  value={mapRoleType}
                  onChange={(e) =>
                    setMapRoleType(e.target.value as 'CLASS_TEACHER' | 'SUBJECT_TEACHER')
                  }
                >
                  <option value="SUBJECT_TEACHER">Subject Teacher</option>
                  <option value="CLASS_TEACHER">Class Teacher (In-Charge)</option>
                </SelectInput>
                <SelectInput value={mapClassId} onChange={(e) => setMapClassId(e.target.value)}>
                  <option value="">Select Class</option>
                  {(classes.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      Grade {c.gradeName}-{c.section}
                    </option>
                  ))}
                </SelectInput>
                {mapRoleType === 'SUBJECT_TEACHER' ? (
                  <SelectInput
                    value={mapSubjectId}
                    onChange={(e) => setMapSubjectId(e.target.value)}
                  >
                    <option value="">Select Subject</option>
                    {(subjects.data ?? []).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </SelectInput>
                ) : (
                  <Input value="Class In-Charge" disabled />
                )}
                <div className="flex gap-2">
                  <SelectInput value={mapStaffId} onChange={(e) => setMapStaffId(e.target.value)}>
                    <option value="">Select Teacher</option>
                    {(staff.data ?? []).map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.fullName}
                      </option>
                    ))}
                  </SelectInput>
                  <Button
                    type="button"
                    isLoading={mappingMutation.isPending}
                    onClick={async () => {
                      setMapErr(null);
                      if (!mapClassId || !mapStaffId) {
                        setMapErr('Please select both a class and a teacher.');
                        return;
                      }
                      if (mapRoleType === 'SUBJECT_TEACHER' && (!mapSubjectId || !activeAcademicYearId)) {
                        setMapErr('Please select a subject and ensure an academic year exists.');
                        return;
                      }
                      try {
                        await mappingMutation.mutateAsync({
                          academicYearId: activeAcademicYearId,
                          classId: mapClassId,
                          subjectId: mapRoleType === 'SUBJECT_TEACHER' ? mapSubjectId : undefined,
                          staffId: mapStaffId,
                          roleType: mapRoleType,
                        });
                        toast({
                          title: 'Teacher Assigned',
                          description: 'Mapping saved to school records.',
                          variant: 'success',
                        });
                        setMapStaffId('');
                      } catch (err) {
                        setMapErr(getSafeErrorMessage(err));
                      }
                    }}
                  >
                    Assign
                  </Button>
                </div>
              </div>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                {(classes.data ?? [])
                  .filter((c) => Boolean(c.classTeacherStaffId))
                  .map((c) => (
                    <div
                      key={`ct-${c.id}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm"
                    >
                      <span>
                        <strong>Grade {c.gradeName}-{c.section}</strong> • Class In-Charge →{' '}
                        {(c.classTeacherStaffId && staffNameById.get(c.classTeacherStaffId)) ||
                          c.classTeacherName ||
                          'Assigned Staff'}
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge tone="emerald">Class Teacher</Badge>
                        {canDeleteMappings ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Remove class teacher for Grade ${c.gradeName}-${c.section}`}
                            onClick={() => {
                              setDeleteErr(null);
                              setDeleteTarget({
                                kind: 'classTeacher',
                                id: c.id,
                                label: `Class Teacher for Grade ${c.gradeName}-${c.section}`,
                              });
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                {(mappings.data ?? []).map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
                    <span>
                      <strong>{classLabelById.get(m.classId) ?? m.classId.slice(0, 8)}</strong> •{' '}
                      {subjectNameById.get(m.subjectId) ?? m.subjectId.slice(0, 8)} →{' '}
                      {staffNameById.get(m.staffId) ?? m.staffId.slice(0, 8)}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge tone="teal">Subject Teacher</Badge>
                      {canDeleteMappings ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Remove subject teacher assignment"
                          onClick={() => {
                            setDeleteErr(null);
                            setDeleteTarget({
                              kind: 'subjectMapping',
                              id: m.id,
                              label: `${classLabelById.get(m.classId) ?? 'Class'} — ${subjectNameById.get(m.subjectId) ?? 'Subject'}`,
                            });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
                {(mappings.data ?? []).length === 0 &&
                (classes.data ?? []).every((c) => !c.classTeacherStaffId) ? (
                  <p className="p-4 text-center text-xs text-slate-500">
                    No teacher assignments yet. Assign a Class Teacher or Subject Teacher above.
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="onboarding">
          <OnboardingHubPanel mode="admin" />
        </TabsContent>
      </TabsRoot>

      {/* Admit Student Modal */}
      <Modal
        open={studentModal}
        onOpenChange={setStudentModal}
        title="Admit New Student"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={studentForm.handleSubmit(onAdmitStudent)} className="space-y-3" noValidate>
          {studentError ? <AlertBanner variant="error" message={studentError} /> : null}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <FieldWrapper label="Admission No." required error={studentForm.formState.errors.admissionNumber?.message}>
              <Input placeholder="ADM-2026-001" {...studentForm.register('admissionNumber')} />
            </FieldWrapper>
            <FieldWrapper label="Roll Number" required error={studentForm.formState.errors.rollNumber?.message}>
              <Input placeholder="10A-01" {...studentForm.register('rollNumber')} />
            </FieldWrapper>
            <FieldWrapper label="Class & Section">
              <SelectInput {...studentForm.register('classId')}>
                <option value="">Assign later</option>
                {(classes.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    Grade {c.gradeName}-{c.section}
                  </option>
                ))}
              </SelectInput>
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <FieldWrapper label="Full Name" required error={studentForm.formState.errors.fullName?.message}>
              <Input placeholder="Arjun Kumar" {...studentForm.register('fullName')} />
            </FieldWrapper>
            <FieldWrapper label="Date of Birth">
              <Input type="date" {...studentForm.register('dateOfBirth')} />
            </FieldWrapper>
            <FieldWrapper label="Gender" required>
              <SelectInput {...studentForm.register('gender')}>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </SelectInput>
            </FieldWrapper>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Blood Group" required error={studentForm.formState.errors.bloodGroup?.message}>
              <SelectInput {...studentForm.register('bloodGroup')}>
                {BLOOD_GROUP_ENUM.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </SelectInput>
            </FieldWrapper>
            <FieldWrapper
              label="Student Aadhaar Number (12 Digits)"
              error={studentForm.formState.errors.aadhaarNumber?.message}
            >
              <Input maxLength={12} placeholder="123456789012" {...studentForm.register('aadhaarNumber')} />
            </FieldWrapper>
          </div>

          <FieldWrapper label="Residential Address">
            <Input placeholder="12, Gandhi Nagar, Cuddalore" {...studentForm.register('address')} />
          </FieldWrapper>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
            <p className="mb-2 text-xs font-semibold text-slate-700">Student Verification Documents Checklist</p>
            <div className="flex flex-wrap gap-3">
              {STUDENT_DOC_OPTIONS.map((doc) => {
                const checked = studentDocsChecklist.includes(doc);
                return (
                  <label key={doc} className="flex items-center gap-1.5 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setStudentDocsChecklist((prev) =>
                          e.target.checked ? [...prev, doc] : prev.filter((item) => item !== doc),
                        )
                      }
                      className="h-3.5 w-3.5 accent-teal-700"
                    />
                    {doc}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Student Login Email" error={studentForm.formState.errors.studentEmail?.message}>
              <Input type="email" placeholder="arjun.student@school.edu.in" {...studentForm.register('studentEmail')} />
            </FieldWrapper>
            <FieldWrapper label="Student Password (Optional)" error={studentForm.formState.errors.studentPassword?.message}>
              <PasswordInput placeholder="Optional (min 8 chars)" {...studentForm.register('studentPassword')} />
            </FieldWrapper>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" className="h-4 w-4 accent-teal-700" {...studentForm.register('createStudentLogin')} />
            Create Student portal login
          </label>

          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Parent Name" required error={studentForm.formState.errors.parentName?.message}>
              <Input placeholder="Ramesh Kumar" {...studentForm.register('parentName')} />
            </FieldWrapper>
            <FieldWrapper label="Parent Phone" required error={studentForm.formState.errors.parentPhone?.message}>
              <Input placeholder="+919876543210" {...studentForm.register('parentPhone')} />
            </FieldWrapper>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Parent Email" required error={studentForm.formState.errors.parentEmail?.message}>
              <Input type="email" placeholder="ramesh@example.com" {...studentForm.register('parentEmail')} />
            </FieldWrapper>
            <FieldWrapper label="Parent Password (Optional)" error={studentForm.formState.errors.parentPassword?.message}>
              <PasswordInput placeholder="Optional (min 8 chars)" {...studentForm.register('parentPassword')} />
            </FieldWrapper>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input type="checkbox" className="h-4 w-4 accent-teal-700" {...studentForm.register('createParentLogin')} />
            Create Parent portal login
          </label>
          <Button type="submit" className="w-full" isLoading={admitMutation.isPending}>
            Admit Student
          </Button>
        </form>
      </Modal>

      {/* Add Staff Modal */}
      <Modal
        open={staffModal}
        onOpenChange={setStaffModal}
        title="Add Staff & Provision Login"
        maxWidth="max-w-xl"
      >
        <form onSubmit={staffForm.handleSubmit(onCreateStaff)} className="space-y-3" noValidate>
          {staffError ? <AlertBanner variant="error" message={staffError} /> : null}
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Employee Code" required error={staffForm.formState.errors.employeeCode?.message}>
              <Input placeholder="EMP-101" {...staffForm.register('employeeCode')} />
            </FieldWrapper>
            <FieldWrapper label="Full Name" required error={staffForm.formState.errors.fullName?.message}>
              <Input placeholder="Meena Krishnan" {...staffForm.register('fullName')} />
            </FieldWrapper>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Work Email" required error={staffForm.formState.errors.email?.message}>
              <Input type="email" placeholder="meena@stmarysdemo.edu.in" {...staffForm.register('email')} />
            </FieldWrapper>
            <FieldWrapper
              label="Initial Password (Optional)"
              error={staffForm.formState.errors.password?.message}
              hint="Leave blank if backend auto-generates."
            >
              <PasswordInput placeholder="Optional (min 8 chars)" {...staffForm.register('password')} />
            </FieldWrapper>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper label="Phone Number" error={staffForm.formState.errors.phone?.message}>
              <Input placeholder="+919876543210" {...staffForm.register('phone')} />
            </FieldWrapper>
            <FieldWrapper label="Department (Optional)" error={staffForm.formState.errors.department?.message}>
              <Input placeholder="e.g. Accounts, Transport, Science" {...staffForm.register('department')} />
            </FieldWrapper>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper
              label="Portal Access Role"
              required
              hint="Determines which portal & permissions this employee receives."
            >
              <SelectInput
                value={staffCategory}
                onChange={(e) => handleStaffCategoryChange(e.target.value as StaffCategoryChoice)}
              >
                <option value="TEACHER">Teacher (Class / Subject / Both)</option>
                <option value="SCHOOL_ADMIN">School Admin</option>
                <option value="SUB_ADMIN">Sub Admin (Department Scoped)</option>
                <option value="HR">HR &amp; Payroll</option>
                <option value="ACADEMIC_COORDINATOR">Academic Coordinator</option>
                <option value="EXAM_COORDINATOR">Exam Coordinator</option>
                <option value="ACCOUNTS_STAFF">Accounts Staff</option>
                <option value="VAN_DRIVER">Van Driver</option>
              </SelectInput>
            </FieldWrapper>
            <FieldWrapper
              label="Job Title"
              required
              error={staffForm.formState.errors.designation?.message}
              hint="HR title on directory & payslips (e.g. Teacher, Senior Lecturer)."
            >
              <Input placeholder="e.g. Teacher, Maths Lecturer, Accountant" {...staffForm.register('designation')} />
            </FieldWrapper>
          </div>

          {isTeacherRole ? (
            <div className="space-y-3 rounded-xl border border-brand-200 bg-brand-50/60 p-3.5">
              <div>
                <p className="text-xs font-semibold text-brand-900">
                  Teacher Role Assignment
                </p>
                <p className="mt-0.5 text-[11px] text-brand-700/80">
                  Teachers start as faculty — choose whether they act as Subject Teacher, Class Teacher, or both (you can also assign classes later in Teacher Mapping).
                </p>
              </div>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-brand-200 bg-white p-1">
                {(
                  [
                    { id: 'subject_only', label: 'Subject Teacher' },
                    { id: 'class_only', label: 'Class Teacher' },
                    { id: 'both', label: 'Both (Class & Subject)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleTeacherModeChange(opt.id)}
                    className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                      teacherMode === opt.id
                        ? 'bg-brand-700 font-semibold text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {showClassInChargeField ? (
                <FieldWrapper
                  label="Class Teacher For (Optional)"
                  hint="Select an In-Charge class now or assign later in Teacher Mapping."
                >
                  <SelectInput {...staffForm.register('assignedClassTeacherClassId')}>
                    <option value="">Assign later</option>
                    {(classes.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        Grade {c.gradeName}-{c.section}
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>
              ) : null}

              {showSubjectField ? (
                <div className="space-y-2.5 border-t border-brand-200/80 pt-2.5">
                  <FieldWrapper
                    label="Teaching Subject (Optional)"
                    error={staffForm.formState.errors.teachingSubject?.message}
                    hint="Leave unselected to assign subjects later in Teacher Mapping."
                  >
                    <SelectInput
                      hasError={Boolean(staffForm.formState.errors.teachingSubject)}
                      {...staffForm.register('teachingSubject')}
                    >
                      <option value="">Assign subject later</option>
                      {availableSubjectsEnum.map((subName) => (
                        <option key={subName} value={subName}>
                          {subName}
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>

                  {(classes.data ?? []).length > 0 ? (
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-slate-700">
                        Classes Taught for this Subject (Optional)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(classes.data ?? []).map((c) => {
                          const active = selectedSubjectClassIds.includes(c.id);
                          return (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() =>
                                setSelectedSubjectClassIds((prev) =>
                                  active ? prev.filter((id) => id !== c.id) : [...prev, c.id],
                                )
                              }
                              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                                active
                                  ? 'border-brand-700 bg-brand-700 text-white'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-brand-700/40'
                              }`}
                            >
                              Grade {c.gradeName}-{c.section}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {watchedPrimaryRole === 'SUB_ADMIN' ? (
            <div className="space-y-2">
              <SubAdminPermissionsEditor
                value={watchedDeptPermissions}
                onChange={(next) =>
                  staffForm.setValue('departmentPermissions', next, { shouldValidate: true })
                }
              />
              {staffForm.formState.errors.departmentPermissions?.message ? (
                <p className="text-xs font-medium text-rose-600">
                  {staffForm.formState.errors.departmentPermissions.message}
                </p>
              ) : null}
            </div>
          ) : null}



          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper
              label="Staff Aadhaar Number (12 Digits)"
              error={staffForm.formState.errors.aadhaarNumber?.message}
            >
              <Input maxLength={12} placeholder="123456789012" {...staffForm.register('aadhaarNumber')} />
            </FieldWrapper>
            <FieldWrapper
              label="PAN Number"
              error={staffForm.formState.errors.panNumber?.message}
            >
              <Input maxLength={10} placeholder="ABCDE1234F" className="uppercase" {...staffForm.register('panNumber')} />
            </FieldWrapper>
          </div>

          <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <FieldWrapper label="Document Type">
                <SelectInput {...staffForm.register('documentType')}>
                  {STAFF_DOCUMENT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper label="Attach Staff Documents (Neon Storage)">
                <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-teal-400 bg-white px-3 text-xs font-semibold text-teal-800 hover:bg-teal-50">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Select PDF / Image</span>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    className="hidden"
                    onChange={(e) => {
                      handleStaffFileChange(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </FieldWrapper>
            </div>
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
                      className="ml-1 rounded-full p-0.5 text-emerald-800 transition hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            ) : null}
          </div>

          <Button type="submit" className="w-full" isLoading={staffMutation.isPending}>
            Provision Staff Account
          </Button>
        </form>
      </Modal>

      {/* Provisioned Credentials Modal */}
      <Modal
        open={Boolean(provisionedCredInfo)}
        onOpenChange={(o) => !o && setProvisionedCredInfo(null)}
        title={provisionedCredInfo?.title ?? 'Login Credentials'}
        description="Save these one-time initial credentials before closing."
      >
        <div className="space-y-3">
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
            {(provisionedCredInfo?.lines ?? []).map((line, i) => (
              <div key={i} className="flex items-center justify-between gap-2">
                <p>
                  {line.label}:{' '}
                  <span className="font-mono font-semibold text-teal-900 select-all">
                    {line.value}
                  </span>
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void copyText(line.value)}
                >
                  {copiedVal === line.value ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  Copy
                </Button>
              </div>
            ))}
            {provisionedCredInfo?.note ? (
              <p className="mt-2 text-amber-700">{provisionedCredInfo.note}</p>
            ) : null}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={() =>
                void copyAllCredentials(
                  provisionedCredInfo?.title ?? 'Login Credentials',
                  provisionedCredInfo?.lines ?? [],
                )
              }
            >
              {copiedAll ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copiedAll ? 'Copied All!' : 'Copy All Credentials'}
            </Button>
            <Button className="flex-1" onClick={() => setProvisionedCredInfo(null)}>
              Done
            </Button>
          </div>
        </div>
      </Modal>

      {/* Edit Sub-Admin Permissions Modal */}
      <Modal
        open={Boolean(editingPermsStaff)}
        onOpenChange={(o) => !o && setEditingPermsStaff(null)}
        title={`Sub Admin Permissions — ${editingPermsStaff?.fullName ?? ''}`}
        description="Grant or revoke department access for this Sub Admin."
        maxWidth="max-w-xl"
      >
        {editingPermsStaff ? (
          <div className="space-y-4">
            {editPermsError ? <AlertBanner variant="error" message={editPermsError} /> : null}
            <FieldWrapper label="Department Label (Optional)">
              <Input
                value={editingPermsStaff.department}
                onChange={(e) =>
                  setEditingPermsStaff((prev) =>
                    prev ? { ...prev, department: e.target.value } : null,
                  )
                }
                placeholder="e.g. Operations & Transport"
              />
            </FieldWrapper>
            <SubAdminPermissionsEditor
              value={editingPermsStaff.permissions}
              onChange={(next) =>
                setEditingPermsStaff((prev) => (prev ? { ...prev, permissions: next } : null))
              }
            />
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setEditingPermsStaff(null)}>
                Cancel
              </Button>
              <Button
                isLoading={updatePermsMutation.isPending}
                onClick={() => void handleSaveSubAdminPerms()}
              >
                Save Permissions
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={
          deleteTarget?.kind === 'student'
            ? 'Delete Student'
            : deleteTarget?.kind === 'staff'
              ? 'Delete Staff Member'
              : 'Remove Teacher Assignment'
        }
        itemName={deleteTarget?.label ?? ''}
        error={deleteErr}
        isLoading={
          deleteStudentMutation.isPending ||
          deleteStaffMutation.isPending ||
          removeClassTeacherMutation.isPending ||
          deleteMappingMutation.isPending
        }
        onConfirm={handleConfirmDelete}
      />

      <StaffDocumentsModal
        staff={docsModalStaff}
        onOpenChange={(o) => !o && setDocsModalStaff(null)}
        canManage={canManageTeachersOrStaff}
        canDelete={canDeleteStaff}
      />

      <CsvBulkImportModal open={csvModalOpen} onOpenChange={setCsvModalOpen} />
    </div>
  );
}
