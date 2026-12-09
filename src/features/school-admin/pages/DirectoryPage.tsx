import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Check,
  Copy,
  FileCheck2,
  GraduationCap,
  Link2,
  Plus,
  Search,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { CsvBulkImportModal } from '@/features/onboarding/components/CsvBulkImportModal';
import { OnboardingHubPanel } from '@/features/onboarding/components/OnboardingHubPanel';
import { useOnboardingRequests } from '@/features/onboarding/hooks/useOnboarding';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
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
import { getRoleLabel } from '@/shared/types/auth';
import {
  useAcademicYears,
  useAddTeacherMapping,
  useAdmitStudent,
  useClasses,
  useCreateStaff,
  useStaffList,
  useStudentsList,
  useSubjects,
  useTeacherMappings,
} from '../hooks/useSchoolAdmin';
import {
  BLOOD_GROUP_ENUM,
  SUBJECT_ENUM_OPTIONS,
  admitStudentSchema,
  createStaffSchema,
  type AdmitStudentInput,
  type CreateStaffInput,
} from '../schemas/schoolAdminSchemas';
import type { StaffDocumentRef } from '../types/schoolAdminTypes';

const STUDENT_DOC_OPTIONS = [
  'Birth Certificate',
  'Transfer Certificate (TC)',
  'Student Aadhaar Copy',
  'Passport Photos',
];

export function DirectoryPage() {
  const { toast } = useToast();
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

  const [studentModal, setStudentModal] = useState(false);
  const [staffModal, setStaffModal] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [studentError, setStudentError] = useState<string | null>(null);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('');
  const [staffDocs, setStaffDocs] = useState<StaffDocumentRef[]>([]);
  const [selectedSubjectClassIds, setSelectedSubjectClassIds] = useState<string[]>([]);
  const [studentDocsChecklist, setStudentDocsChecklist] = useState<string[]>([
    'Birth Certificate',
    'Student Aadhaar Copy',
  ]);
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
      designation: 'Class Teacher',
      primaryRole: 'CLASS_TEACHER',
      assignedClassTeacherClassId: '',
      secondarySubjectTeacher: true,
      teachingSubject: '',
      aadhaarNumber: '',
      panNumber: '',
      documentType: 'PAN & Aadhaar Verification',
      password: '',
    },
  });

  const watchedPrimaryRole = staffForm.watch('primaryRole');
  const watchedSecondarySubject = staffForm.watch('secondarySubjectTeacher');
  const showSubjectField =
    watchedPrimaryRole === 'SUBJECT_TEACHER' ||
    (watchedPrimaryRole === 'CLASS_TEACHER' && watchedSecondarySubject);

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
    const docType = staffForm.getValues('documentType') || 'Verification Document';
    const next: StaffDocumentRef[] = Array.from(files).map((f) => ({
      name: f.name,
      docType,
      sizeKb: Math.max(1, Math.round(f.size / 1024)),
    }));
    setStaffDocs((prev) => [...prev, ...next]);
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
        documents: staffDocs,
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
        description: `${vals.fullName} login created.`,
        variant: 'success',
      });
      staffForm.reset();
      setStaffDocs([]);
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
        title="Student & Staff Master"
        subtitle="Manage zero-leak student profiles, staff Better Auth provisioning, KYC (Aadhaar/PAN), documents, and subject mappings."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setCsvModalOpen(true)}>
              <Upload className="h-4 w-4" /> Import CSV
            </Button>
            <Button variant="outline" onClick={openAddStaffModal}>
              <Plus className="h-4 w-4" /> Add Staff
            </Button>
            <Button onClick={openAdmitStudentModal}>
              <Plus className="h-4 w-4" /> Admit Student
            </Button>
          </div>
        }
      />

      {students.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(students.error)} />
      ) : null}
      {staff.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(staff.error)} />
      ) : null}

      <TabsRoot defaultValue="students" className="space-y-4">
        <TabsList>
          <TabsTrigger value="students">
            <GraduationCap className="h-3.5 w-3.5" /> Students ({students.data?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="staff">
            <Users className="h-3.5 w-3.5" /> Staff ({staff.data?.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="mapping">Teacher Mapping</TabsTrigger>
          <TabsTrigger value="onboarding">
            <Link2 className="h-3.5 w-3.5" /> Invites &amp; Approvals ({pendingRequests.data?.length ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="students">
          <Card>
            <CardHeader
              title="Students Directory (Zero-Leak DTO)"
              description="Fee fields are strictly excluded; Aadhaar values are masked in directory views."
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
                    <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Student</th>
                        <th className="px-5 py-3">Class</th>
                        <th className="px-5 py-3">Admission / Roll</th>
                        <th className="px-5 py-3">Aadhaar / Blood</th>
                        <th className="px-5 py-3">Parent Contact</th>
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
              title="Staff Directory, Subject Assignment & KYC"
              description="Displays assigned teaching subjects, masked Aadhaar/PAN, and uploaded document counts."
            />
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Name &amp; Code</th>
                      <th className="px-5 py-3">Email &amp; Subject</th>
                      <th className="px-5 py-3">Roles</th>
                      <th className="px-5 py-3">KYC &amp; Docs</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(staff.data ?? []).map((st) => (
                      <tr key={st.id}>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900">{st.fullName}</p>
                          <p className="font-mono text-xs text-slate-500">{st.employeeCode}</p>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600">
                          <p>{st.email}</p>
                          <div className="mt-1 flex flex-wrap gap-1">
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
                        </td>
                        <td className="px-5 py-3 text-xs">
                          <div className="flex flex-wrap gap-1">
                            {st.aadhaarMasked ? (
                              <Badge tone="slate" className="font-mono">UID: {st.aadhaarMasked}</Badge>
                            ) : null}
                            {st.panMasked ? (
                              <Badge tone="amber" className="font-mono">PAN: {st.panMasked}</Badge>
                            ) : null}
                            {st.documents && st.documents.length > 0 ? (
                              <Badge tone="emerald">
                                <FileCheck2 className="h-3 w-3" /> {st.documents.length} file(s)
                              </Badge>
                            ) : null}
                          </div>
                        </td>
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
                      className="flex items-center justify-between px-4 py-2.5 text-sm"
                    >
                      <span>
                        <strong>Grade {c.gradeName}-{c.section}</strong> • Class In-Charge →{' '}
                        {(c.classTeacherStaffId && staffNameById.get(c.classTeacherStaffId)) ||
                          c.classTeacherName ||
                          'Assigned Staff'}
                      </span>
                      <Badge tone="emerald">Class Teacher</Badge>
                    </div>
                  ))}
                {(mappings.data ?? []).map((m) => (
                  <div key={m.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span>
                      <strong>{classLabelById.get(m.classId) ?? m.classId.slice(0, 8)}</strong> •{' '}
                      {subjectNameById.get(m.subjectId) ?? m.subjectId.slice(0, 8)} →{' '}
                      {staffNameById.get(m.staffId) ?? m.staffId.slice(0, 8)}
                    </span>
                    <Badge tone="teal">Subject Teacher</Badge>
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
            <FieldWrapper label="Designation" required error={staffForm.formState.errors.designation?.message}>
              <Input placeholder="Class Teacher" {...staffForm.register('designation')} />
            </FieldWrapper>
            <FieldWrapper label="Primary Role" required>
              <SelectInput {...staffForm.register('primaryRole')}>
                <option value="CLASS_TEACHER">Class Teacher</option>
                <option value="SUBJECT_TEACHER">Subject Teacher</option>
                <option value="SCHOOL_ADMIN">School Admin</option>
              </SelectInput>
            </FieldWrapper>
          </div>

          {watchedPrimaryRole === 'CLASS_TEACHER' ? (
            <div className="space-y-3 rounded-xl border border-teal-100 bg-teal-50/40 p-3">
              <FieldWrapper
                label="Class Teacher For (In-Charge Class)"
                hint="Select which class this teacher manages as Class Teacher."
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
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-teal-700"
                  {...staffForm.register('secondarySubjectTeacher')}
                />
                Grant secondary Subject Teacher switcher access (Dual-Role)
              </label>
            </div>
          ) : null}

          {showSubjectField ? (
            <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3">
              <FieldWrapper
                label="Assigned Teaching Subject"
                required
                error={staffForm.formState.errors.teachingSubject?.message}
              >
                <SelectInput
                  hasError={Boolean(staffForm.formState.errors.teachingSubject)}
                  {...staffForm.register('teachingSubject')}
                >
                  <option value="">Select subject</option>
                  {availableSubjectsEnum.map((subName) => (
                    <option key={subName} value={subName}>
                      {subName}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>

              {(classes.data ?? []).length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">
                    Classes Taught for this Subject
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
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                            active
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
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
                  <option value="PAN & Aadhaar Verification">PAN &amp; Aadhaar Copy</option>
                  <option value="Degree / B.Ed Certificate">Degree / B.Ed Certificate</option>
                  <option value="Experience & Police Verification">Experience &amp; Police Verification</option>
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper label="Attach Staff Documents">
                <label className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-teal-400 bg-white px-3 text-xs font-semibold text-teal-800 hover:bg-teal-50">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Select PDF / Image</span>
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.png,.jpg,.jpeg"
                    className="hidden"
                    onChange={(e) => {
                      handleStaffFileChange(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
              </FieldWrapper>
            </div>
            {staffDocs.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {staffDocs.map((doc, idx) => (
                  <Badge key={`${doc.name}-${idx}`} tone="emerald" className="pr-1.5">
                    <span>
                      {doc.name} ({doc.sizeKb} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setStaffDocs((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                      }
                      aria-label={`Remove ${doc.name}`}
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

      <CsvBulkImportModal open={csvModalOpen} onOpenChange={setCsvModalOpen} />
    </div>
  );
}
