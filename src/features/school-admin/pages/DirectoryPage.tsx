import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Upload } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { CsvBulkImportModal } from '@/features/onboarding/components/CsvBulkImportModal';
import { OnboardingHubPanel } from '@/features/onboarding/components/OnboardingHubPanel';
import { useOnboardingRequests } from '@/features/onboarding/hooks/useOnboarding';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '@/shared/components/ui/Primitives';
import { canDeleteImportant, hasSubAdminDept, hasUserPermission, rolesUserMayGive } from '@/shared/types/auth';
import { AddStaffModal } from '../components/people/AddStaffModal';
import { AdmitStudentModal } from '../components/people/AdmitStudentModal';
import { CredentialsModal, type Credentials } from '../components/people/CredentialsModal';
import { StaffTab } from '../components/people/StaffTab';
import { StudentsTab } from '../components/people/StudentsTab';
import { SubAdminPermissionsModal } from '../components/people/SubAdminPermissionsModal';
import { TeachingTab } from '../components/people/TeachingTab';
import { StaffDocumentsModal } from '../components/StaffDocumentsModal';
import { StaffRolesModal } from '../components/StaffRolesModal';
import {
  useAcademicYears,
  useClasses,
  useDeleteStaff,
  useDeleteStudent,
  useDeleteTeacherMapping,
  useRemoveClassTeacher,
  useStaffList,
  useStudentsPage,
  useSubjects,
  useTeacherMappings,
} from '../hooks/useSchoolAdmin';
import type { StaffMemberItem } from '../types/schoolAdminTypes';

/** Staff who can have an extra coordinator role. */
const ROLES_WITH_EXTRAS: readonly string[] = [
  'CLASS_TEACHER',
  'SUBJECT_TEACHER',
  'ACADEMIC_COORDINATOR',
  'EXAM_COORDINATOR',
];

type DeleteTarget = { kind: 'student' | 'staff' | 'classTeacher' | 'subjectMapping'; id: string; label: string };
const DELETE_TITLES: Record<DeleteTarget['kind'], string> = {
  student: 'Delete student',
  staff: 'Delete staff member',
  classTeacher: 'Remove class teacher',
  subjectMapping: 'Remove subject teacher',
};

export function DirectoryPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const isSchoolAdmin = Boolean(user?.effectiveRoles.includes('SCHOOL_ADMIN'));
  const canManageRoles = hasUserPermission(user, 'staff:roles:manage');
  const givableRoles = rolesUserMayGive(user);
  const canManageStudents = isSchoolAdmin || hasSubAdminDept(user, 'directory');
  const canManageTeachersOrStaff =
    isSchoolAdmin || hasSubAdminDept(user, 'directory') || hasSubAdminDept(user, 'teachers');
  const canManageTeacherMapping =
    canManageTeachersOrStaff || hasSubAdminDept(user, 'academics');
  const isStaffOnlyView = !canManageStudents && !canManageTeachersOrStaff && !canManageTeacherMapping;
  const canDeleteStudents = canDeleteImportant(user, 'directory');
  const canDeleteStaff = canDeleteImportant(user, 'teachers', 'hr', 'transport');
  const canDeleteMappings = canDeleteImportant(user, 'teachers', 'academics');

  const canSeeRequests = canManageStudents || canManageTeachersOrStaff;

  const rawTab = searchParams.get('tab');
  const tabs = [
    ...(canManageStudents ? ['students'] : []),
    'staff',
    ...(canManageTeacherMapping ? ['mapping'] : []),
    ...(canSeeRequests ? ['onboarding'] : []),
  ];
  const activeTab = tabs.find((tab) => tab === rawTab) ?? tabs[0]!;
  const handleTabChange = (nextTab: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  };

  const years = useAcademicYears();
  const staff = useStaffList();
  const classesQuery = useClasses();
  const subjects = useSubjects();
  const mappings = useTeacherMappings();
  const requests = useOnboardingRequests({ status: 'pending' }, canSeeRequests);
  // Only for the number on the tab and the next admission number.
  const studentCount = useStudentsPage({ page: 1, limit: 1, search: '', classId: '' }, canManageStudents).data?.total;

  const deleteStaff = useDeleteStaff();
  const deleteStudent = useDeleteStudent();
  const removeClassTeacher = useRemoveClassTeacher();
  const deleteMapping = useDeleteTeacherMapping();

  const [open, setOpen] = useState<'student' | 'staff' | 'csv' | null>(null);
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [docsStaff, setDocsStaff] = useState<StaffMemberItem | null>(null);
  const [rolesStaff, setRolesStaff] = useState<StaffMemberItem | null>(null);
  const [permissionsStaff, setPermissionsStaff] = useState<StaffMemberItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const yearId = years.data?.find((y) => y.isCurrent)?.id ?? years.data?.[0]?.id ?? '';
  // Last year's classes stay in the records, but nobody joins them now.
  const allClasses = classesQuery.data ?? [];
  const thisYear = allClasses.filter((c) => c.academicYearId === yearId);
  const classes = thisYear.length > 0 ? thisYear : allClasses;
  const admissionNumber = `ADM-${new Date().getFullYear()}-${String((studentCount ?? 0) + 1).padStart(3, '0')}`;

  const askDelete = (target: DeleteTarget) => {
    setDeleteError(null);
    setDeleteTarget(target);
  };
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    const { kind, id } = deleteTarget;
    try {
      if (kind === 'student') await deleteStudent.mutateAsync(id);
      else if (kind === 'staff') await deleteStaff.mutateAsync(id);
      else if (kind === 'classTeacher') await removeClassTeacher.mutateAsync(id);
      else await deleteMapping.mutateAsync(id);
      toast({ title: kind === 'student' || kind === 'staff' ? 'Deleted' : 'Teacher removed', variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={isStaffOnlyView ? 'Staff' : 'Students & staff'}
        actions={
          canSeeRequests ? (
            <>
              <Button size="lg" variant="outline" onClick={() => setOpen('csv')}>
                <Upload className="size-[18px]" /> Import a list
              </Button>
              {activeTab === 'students' ? (
                <Button size="lg" onClick={() => setOpen('student')}>
                  <Plus className="size-[18px]" /> Admit student
                </Button>
              ) : canManageTeachersOrStaff ? (
                <Button size="lg" onClick={() => setOpen('staff')}>
                  <Plus className="size-[18px]" /> Add staff
                </Button>
              ) : null}
            </>
          ) : undefined
        }
      />
      {staff.error ? <AlertBanner variant="error" message={getSafeErrorMessage(staff.error)} /> : null}

      <TabsRoot value={activeTab} onValueChange={handleTabChange} className="space-y-5">
        <TabsList>
          {canManageStudents ? (
            <TabsTrigger value="students">
              Students <span className="font-normal">{studentCount?.toLocaleString('en-IN')}</span>
            </TabsTrigger>
          ) : null}
          <TabsTrigger value="staff">
            Staff <span className="font-normal">{staff.data?.length}</span>
          </TabsTrigger>
          {canManageTeacherMapping ? <TabsTrigger value="mapping">Teaching</TabsTrigger> : null}
          {canSeeRequests ? (
            <TabsTrigger value="onboarding">
              Join requests <span className="font-normal">{requests.data?.length || ''}</span>
            </TabsTrigger>
          ) : null}
        </TabsList>
        <TabsContent value="students">
          <StudentsTab
            classes={classes}
            initialSearch={searchParams.get('search') ?? ''}
            onDelete={canDeleteStudents ? (s) => askDelete({ kind: 'student', id: s.id, label: `${s.fullName} (${s.admissionNumber})` }) : undefined}
          />
        </TabsContent>
        <TabsContent value="staff">
          {staff.error ? null : (
            <StaffTab
              staff={staff.data}
              classes={classes}
              subjects={subjects.data ?? []}
              mappings={mappings.data ?? []}
              canHaveExtraRoles={(s) => ROLES_WITH_EXTRAS.includes(s.primaryRole)}
              onDocuments={canManageTeachersOrStaff || canDeleteStaff ? setDocsStaff : undefined}
              onRoles={canManageRoles ? setRolesStaff : undefined}
              onPermissions={isSchoolAdmin ? setPermissionsStaff : undefined}
              onDelete={canDeleteStaff ? (s) => askDelete({ kind: 'staff', id: s.id, label: `${s.fullName} (${s.employeeCode})` }) : undefined}
            />
          )}
        </TabsContent>
        <TabsContent value="mapping">
          {mappings.error ? (
            <AlertBanner variant="error" message={getSafeErrorMessage(mappings.error)} />
          ) : (
            <TeachingTab
              classes={classes}
              subjects={subjects.data ?? []}
              staff={staff.data ?? []}
              mappings={classesQuery.data && staff.data ? mappings.data : undefined}
              academicYearId={yearId}
              onRemove={canDeleteMappings ? askDelete : undefined}
            />
          )}
        </TabsContent>
        <TabsContent value="onboarding">
          <OnboardingHubPanel mode="admin" />
        </TabsContent>
      </TabsRoot>

      {open === 'student' ? (
        <AdmitStudentModal
          classes={classes}
          suggestedNumber={admissionNumber}
          onClose={() => setOpen(null)}
          onAdmitted={(made) => {
            setOpen(null);
            setCredentials(made);
          }}
        />
      ) : null}
      {open === 'staff' ? (
        <AddStaffModal
          staff={staff.data ?? []}
          classes={classes}
          subjects={subjects.data ?? []}
          academicYearId={yearId}
          givableRoles={givableRoles}
          onClose={() => setOpen(null)}
          onAdded={(made) => {
            setOpen(null);
            setCredentials(made);
          }}
        />
      ) : null}
      {open === 'csv' ? (
        <CsvBulkImportModal open onOpenChange={(next) => !next && setOpen(null)} defaultTab={activeTab === 'students' ? 'students' : 'staff'} />
      ) : null}
      {credentials ? <CredentialsModal credentials={credentials} onClose={() => setCredentials(null)} /> : null}
      {permissionsStaff ? <SubAdminPermissionsModal staff={permissionsStaff} onClose={() => setPermissionsStaff(null)} /> : null}
      {rolesStaff ? <StaffRolesModal staffId={rolesStaff.id} fullName={rolesStaff.fullName} onClose={() => setRolesStaff(null)} /> : null}
      <StaffDocumentsModal
        staff={docsStaff}
        onOpenChange={(next) => !next && setDocsStaff(null)}
        canManage={canManageTeachersOrStaff}
        canDelete={canDeleteStaff}
      />
      <ConfirmDeleteModal
        open={deleteTarget !== null}
        onOpenChange={(next) => !next && setDeleteTarget(null)}
        title={deleteTarget ? DELETE_TITLES[deleteTarget.kind] : 'Delete'}
        itemName={deleteTarget?.label ?? ''}
        error={deleteError}
        isLoading={deleteStudent.isPending || deleteStaff.isPending || removeClassTeacher.isPending || deleteMapping.isPending}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
