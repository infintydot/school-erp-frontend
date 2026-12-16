import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { BookOpen, Calendar, CalendarClock, GraduationCap, Plus, Trash2 } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AnnouncementsFeedCard } from '@/shared/components/AnnouncementsFeedCard';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '@/shared/components/ui/Primitives';
import { formatDateShort } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { canDeleteImportant, hasUserPermission } from '@/shared/types/auth';
import { TimetableManager } from '../components/TimetableManager';
import {
  useAcademicYears,
  useAddTeacherMapping,
  useClasses,
  useCreateAcademicYear,
  useCreateClass,
  useCreateSubject,
  useDeleteAcademicYear,
  useDeleteClass,
  useDeleteSubject,
  useRemoveClassTeacher,
  useStaffList,
  useSubjects,
} from '../hooks/useSchoolAdmin';
import {
  createAcademicYearSchema,
  createClassSchema,
  createSubjectSchema,
  type CreateAcademicYearInput,
  type CreateClassInput,
  type CreateSubjectInput,
} from '../schemas/schoolAdminSchemas';

export function AcademicsPage() {
  const { user, activeRole } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const canDelete = canDeleteImportant(user, 'academics');

  const rawTab = searchParams.get('tab');
  const activeTab: 'years' | 'classes' | 'subjects' | 'timetable' =
    rawTab === 'classes' || rawTab === 'subjects' || rawTab === 'timetable' ? rawTab : 'years';
  const handleTabChange = (nextTab: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', nextTab);
    setSearchParams(next, { replace: true });
  };

  const years = useAcademicYears();
  const classes = useClasses();
  const subjects = useSubjects();
  const staff = useStaffList();
  const canAssignClassTeacher =
    hasUserPermission(user, 'school:master:manage') ||
    hasUserPermission(user, 'school:academics:manage') ||
    hasUserPermission(user, 'school:teachers:manage');

  const createYear = useCreateAcademicYear();
  const deleteYear = useDeleteAcademicYear();
  const createClass = useCreateClass();
  const deleteClass = useDeleteClass();
  const assignClassTeacher = useAddTeacherMapping();
  const removeClassTeacher = useRemoveClassTeacher();
  const createSubject = useCreateSubject();
  const deleteSubject = useDeleteSubject();

  const [yearError, setYearError] = useState<string | null>(null);
  const [classError, setClassError] = useState<string | null>(null);
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'year' | 'class' | 'subject';
    id: string;
    label: string;
  } | null>(null);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  const yearForm = useForm<CreateAcademicYearInput>({
    resolver: zodResolver(createAcademicYearSchema),
    defaultValues: { name: '2026-2027', startDate: '2026-06-01', endDate: '2027-04-30', isCurrent: true },
  });

  const classForm = useForm<CreateClassInput>({
    resolver: zodResolver(createClassSchema),
    defaultValues: { academicYearId: '', gradeName: '10', section: 'A', capacity: 40 },
  });

  useEffect(() => {
    const current = years.data?.find((y) => y.isCurrent) ?? years.data?.[0];
    if (current && !classForm.getValues('academicYearId')) {
      classForm.setValue('academicYearId', current.id);
    }
  }, [years.data, classForm]);

  const subjectForm = useForm<CreateSubjectInput>({
    resolver: zodResolver(createSubjectSchema),
    defaultValues: { code: '', name: '', department: 'STEM' },
  });

  const onYearSubmit = async (vals: CreateAcademicYearInput) => {
    setYearError(null);
    try {
      await createYear.mutateAsync(vals);
      toast({ title: 'Saved successfully', description: `Academic Year ${vals.name}`, variant: 'success' });
      yearForm.reset();
    } catch (err) {
      setYearError(applyApiErrorsToForm(err, yearForm.setError));
    }
  };

  const onClassSubmit = async (vals: CreateClassInput) => {
    setClassError(null);
    try {
      await createClass.mutateAsync(vals);
      toast({
        title: 'Saved successfully',
        description: `Grade ${vals.gradeName}-${vals.section} created.`,
        variant: 'success',
      });
      classForm.reset({ academicYearId: vals.academicYearId, gradeName: '', section: '', capacity: 40 });
    } catch (err) {
      setClassError(applyApiErrorsToForm(err, classForm.setError));
    }
  };

  const onSubjectSubmit = async (vals: CreateSubjectInput) => {
    setSubjectError(null);
    try {
      await createSubject.mutateAsync(vals);
      toast({ title: 'Saved successfully', description: `${vals.code} • ${vals.name}`, variant: 'success' });
      subjectForm.reset({ code: '', name: '', department: vals.department });
    } catch (err) {
      setSubjectError(applyApiErrorsToForm(err, subjectForm.setError));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteErr(null);
    try {
      if (deleteTarget.kind === 'year') {
        await deleteYear.mutateAsync(deleteTarget.id);
      } else if (deleteTarget.kind === 'class') {
        await deleteClass.mutateAsync(deleteTarget.id);
      } else {
        await deleteSubject.mutateAsync(deleteTarget.id);
      }
      toast({ title: 'Deleted successfully', description: deleteTarget.label, variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteErr(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Academic Setup"
        title="Academics, Classes, Subjects & Timetables"
        subtitle="Configure academic years, LKG–12th sections, curriculum subjects, and weekly class timetables."
      />

      {years.error ? <AlertBanner variant="error" message={getSafeErrorMessage(years.error)} /> : null}
      {classes.error ? <AlertBanner variant="error" message={getSafeErrorMessage(classes.error)} /> : null}
      {subjects.error ? <AlertBanner variant="error" message={getSafeErrorMessage(subjects.error)} /> : null}

      <TabsRoot value={activeTab} onValueChange={handleTabChange} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="years">
              <Calendar className="h-3.5 w-3.5" /> Academic Years
            </TabsTrigger>
            <TabsTrigger value="classes">
              <GraduationCap className="h-3.5 w-3.5" /> Classes (LKG–12th)
            </TabsTrigger>
            <TabsTrigger value="subjects">
              <BookOpen className="h-3.5 w-3.5" /> Subjects
            </TabsTrigger>
            <TabsTrigger value="timetable">
              <CalendarClock className="h-3.5 w-3.5" /> Class Timetables
            </TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-2">
            {activeRole === 'SCHOOL_ADMIN' || activeRole === 'SUB_ADMIN' ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => navigate('/school-admin/directory?tab=mapping')}
              >
                Assign Teachers →
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => navigate('/school-admin/exams')}
            >
              Exam Timetable →
            </Button>
          </div>
        </div>

        <TabsContent value="timetable" className="space-y-4">
          {(classes.data ?? []).length === 0 && !classes.isLoading ? (
            <AlertBanner
              variant="info"
              title="No Classes Configured Yet"
              message="Create an academic year and at least one class section before building weekly class timetables."
              action={
                <Button size="sm" onClick={() => handleTabChange('classes')}>
                  Create Class Section
                </Button>
              }
            />
          ) : null}
          <TimetableManager />
        </TabsContent>

        <TabsContent value="classes" className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader title="Create Class & Section" description="Supports LKG through Grade 12." />
            <CardContent>
              <form onSubmit={classForm.handleSubmit(onClassSubmit)} className="space-y-4" noValidate>
                {classError ? <AlertBanner variant="error" message={classError} /> : null}
                <FieldWrapper
                  label="Academic Year"
                  required
                  error={classForm.formState.errors.academicYearId?.message}
                >
                  <SelectInput {...classForm.register('academicYearId')}>
                    <option value="">Select academic year</option>
                    {(years.data ?? []).map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.name} {y.isCurrent ? '(Current)' : ''}
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>
                <div className="grid grid-cols-3 gap-3">
                  <FieldWrapper
                    label="Grade"
                    required
                    error={classForm.formState.errors.gradeName?.message}
                  >
                    <Input placeholder="10" {...classForm.register('gradeName')} />
                  </FieldWrapper>
                  <FieldWrapper
                    label="Section"
                    required
                    error={classForm.formState.errors.section?.message}
                  >
                    <Input placeholder="A" {...classForm.register('section')} />
                  </FieldWrapper>
                  <FieldWrapper
                    label="Capacity"
                    required
                    error={classForm.formState.errors.capacity?.message}
                  >
                    <Input type="number" {...classForm.register('capacity', { valueAsNumber: true })} />
                  </FieldWrapper>
                </div>
                <Button type="submit" className="w-full" isLoading={createClass.isPending}>
                  <Plus className="h-4 w-4" /> Add Class Section
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader title="Configured Classes" />
            <CardContent className="p-0">
              {classes.isLoading ? (
                <div className="p-5"><SkeletonBlock className="h-24" /></div>
              ) : (classes.data ?? []).length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">No classes created yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {(classes.data ?? []).map((c) => {
                    const staffOptions = (staff.data ?? []).filter((st) =>
                      ['CLASS_TEACHER', 'SUBJECT_TEACHER', 'ACADEMIC_COORDINATOR', 'SCHOOL_ADMIN'].includes(
                        st.primaryRole,
                      ),
                    );
                    const assignedName =
                      c.classTeacherName ||
                      (c.classTeacherStaffId
                        ? (staff.data ?? []).find((st) => st.id === c.classTeacherStaffId)?.fullName
                        : undefined);
                    return (
                      <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900">
                            Grade {c.gradeName} — Section {c.section}
                          </p>
                          <p className="text-xs text-slate-500">
                            Capacity: {c.capacity} • Class Teacher:{' '}
                            <span className={assignedName ? 'font-medium text-teal-800' : 'text-amber-700'}>
                              {assignedName ?? 'Unassigned'}
                            </span>
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {canAssignClassTeacher ? (
                            <SelectInput
                              aria-label={`Assign Class Teacher for Grade ${c.gradeName}-${c.section}`}
                              value={c.classTeacherStaffId ?? ''}
                              disabled={assignClassTeacher.isPending || removeClassTeacher.isPending}
                              onChange={async (e) => {
                                const nextStaffId = e.target.value;
                                setClassError(null);
                                try {
                                  if (!nextStaffId) {
                                    await removeClassTeacher.mutateAsync(c.id);
                                    toast({
                                      title: 'Class Teacher Removed',
                                      description: `Grade ${c.gradeName}-${c.section} is now unassigned.`,
                                      variant: 'success',
                                    });
                                  } else {
                                    await assignClassTeacher.mutateAsync({
                                      academicYearId: c.academicYearId,
                                      classId: c.id,
                                      staffId: nextStaffId,
                                      roleType: 'CLASS_TEACHER',
                                    });
                                    const chosenName =
                                      staffOptions.find((st) => st.id === nextStaffId)?.fullName ?? 'Teacher';
                                    toast({
                                      title: 'Class Teacher Assigned',
                                      description: `${chosenName} assigned to Grade ${c.gradeName}-${c.section}.`,
                                      variant: 'success',
                                    });
                                  }
                                } catch (err) {
                                  setClassError(getSafeErrorMessage(err));
                                }
                              }}
                              className="h-8 w-44 text-xs"
                            >
                              <option value="">Unassigned</option>
                              {staffOptions.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st.fullName} ({st.employeeCode})
                                </option>
                              ))}
                            </SelectInput>
                          ) : (
                            <Badge tone={assignedName ? 'teal' : 'amber'}>
                              {assignedName ? 'Assigned' : 'Unassigned'}
                            </Badge>
                          )}
                          {canDelete ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`Delete Grade ${c.gradeName}-${c.section}`}
                              onClick={() => {
                                setDeleteErr(null);
                                setDeleteTarget({
                                  kind: 'class',
                                  id: c.id,
                                  label: `Grade ${c.gradeName}-${c.section}`,
                                });
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="years" className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader title="Create Academic Year" />
            <CardContent>
              <form onSubmit={yearForm.handleSubmit(onYearSubmit)} className="space-y-4" noValidate>
                {yearError ? <AlertBanner variant="error" message={yearError} /> : null}
                <FieldWrapper label="Year Name" required error={yearForm.formState.errors.name?.message}>
                  <Input placeholder="2026-2027" {...yearForm.register('name')} />
                </FieldWrapper>
                <div className="grid grid-cols-2 gap-3">
                  <FieldWrapper label="Start Date" required error={yearForm.formState.errors.startDate?.message}>
                    <Input type="date" {...yearForm.register('startDate')} />
                  </FieldWrapper>
                  <FieldWrapper label="End Date" required error={yearForm.formState.errors.endDate?.message}>
                    <Input type="date" {...yearForm.register('endDate')} />
                  </FieldWrapper>
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input type="checkbox" className="h-4 w-4 accent-teal-700" {...yearForm.register('isCurrent')} />
                  Set as current active academic year
                </label>
                <Button type="submit" className="w-full" isLoading={createYear.isPending}>
                  Save Academic Year
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader title="Academic Years" />
            <CardContent className="divide-y divide-slate-100 p-0">
              {(years.data ?? []).map((y) => (
                <div key={y.id} className="flex items-center justify-between gap-2 px-5 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{y.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateShort(y.startDate)} – {formatDateShort(y.endDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {y.isCurrent ? <Badge tone="emerald">Current</Badge> : <Badge>Archived</Badge>}
                    {canDelete ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${y.name}`}
                        onClick={() => {
                          setDeleteErr(null);
                          setDeleteTarget({ kind: 'year', id: y.id, label: y.name });
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subjects" className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader title="Create Subject" />
            <CardContent>
              <form onSubmit={subjectForm.handleSubmit(onSubjectSubmit)} className="space-y-4" noValidate>
                {subjectError ? <AlertBanner variant="error" message={subjectError} /> : null}
                <FieldWrapper label="Subject Code" required error={subjectForm.formState.errors.code?.message}>
                  <Input placeholder="MATH-10" {...subjectForm.register('code')} />
                </FieldWrapper>
                <FieldWrapper label="Subject Name" required error={subjectForm.formState.errors.name?.message}>
                  <Input placeholder="Mathematics" {...subjectForm.register('name')} />
                </FieldWrapper>
                <FieldWrapper label="Department" required error={subjectForm.formState.errors.department?.message}>
                  <Input placeholder="STEM" {...subjectForm.register('department')} />
                </FieldWrapper>
                <Button type="submit" className="w-full" isLoading={createSubject.isPending}>
                  Add Subject
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader title="Subjects Catalog" />
            <CardContent className="divide-y divide-slate-100 p-0">
              {(subjects.data ?? []).map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 px-5 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{s.name}</p>
                    <p className="font-mono text-xs text-slate-500">{s.code}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge tone="indigo">{s.department ?? 'General'}</Badge>
                    {canDelete ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${s.name}`}
                        onClick={() => {
                          setDeleteErr(null);
                          setDeleteTarget({
                            kind: 'subject',
                            id: s.id,
                            label: `${s.name} (${s.code})`,
                          });
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </TabsRoot>

      {activeRole === 'ACADEMIC_COORDINATOR' ? <AnnouncementsFeedCard limit={4} /> : null}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Confirm Delete"
        itemName={deleteTarget?.label ?? ''}
        error={deleteErr}
        isLoading={deleteYear.isPending || deleteClass.isPending || deleteSubject.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
