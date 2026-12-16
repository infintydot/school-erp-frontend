import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  CalendarClock,
  ClipboardCheck,
  Link2,
  MessageSquare,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { getSafeErrorMessage } from '@/api/errors';
import { OnboardingHubPanel } from '@/features/onboarding/components/OnboardingHubPanel';
import { useOnboardingRequests } from '@/features/onboarding/hooks/useOnboarding';
import { useClasses, useStudentsList } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AnnouncementsFeedCard } from '@/shared/components/AnnouncementsFeedCard';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Input, SelectInput } from '@/shared/components/ui/FormControls';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '@/shared/components/ui/Primitives';

export function ClassRosterPage() {
  const { user, switchActiveRole } = useAuth();
  const navigate = useNavigate();
  const students = useStudentsList();
  const classes = useClasses();
  const pendingStudentRequests = useOnboardingRequests({
    status: 'pending',
    targetType: 'student',
  });

  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const canSwitchToSubject = user?.effectiveRoles.includes('SUBJECT_TEACHER');

  const assignedClassObj = (classes.data ?? []).find(
    (c) =>
      (user?.assignedClassId && c.id === user.assignedClassId) ||
      (user?.staffId && c.classTeacherStaffId === user.staffId),
  );
  const effectiveClassId =
    selectedClassId !== null ? selectedClassId : (assignedClassObj?.id ?? user?.assignedClassId ?? '');
  const assignedClassLabel = assignedClassObj
    ? `Grade ${assignedClassObj.gradeName} — Section ${assignedClassObj.section}`
    : user?.assignedClassName ?? null;

  const filtered = (students.data ?? []).filter((s) => {
    if (effectiveClassId && s.classId !== effectiveClassId) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.admissionNumber.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Classroom Workspace"
        title={assignedClassLabel ? `Class Roster — ${assignedClassLabel}` : 'Class Roster'}
        subtitle="Student profiles, guardian contacts, and onboarding approvals for your assigned class."
        badge={
          <Badge tone={assignedClassLabel ? 'emerald' : 'amber'}>
            <ShieldCheck className="h-3 w-3" />{' '}
            {assignedClassLabel ? `Class In-Charge: ${assignedClassLabel}` : 'No Class Assigned Yet'}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => navigate('/class-teacher/attendance')}>
              <ClipboardCheck className="h-4 w-4" />
              Attendance
            </Button>
            <Button variant="outline" onClick={() => navigate('/class-teacher/timetable')}>
              <CalendarClock className="h-4 w-4" />
              Timetable
            </Button>
            <Button variant="outline" onClick={() => navigate('/class-teacher/broadcasts')}>
              <MessageSquare className="h-4 w-4" />
              Broadcast
            </Button>
            {canSwitchToSubject ? (
              <Button
                variant="secondary"
                onClick={() => {
                  switchActiveRole('SUBJECT_TEACHER');
                  navigate('/subject-teacher');
                }}
              >
                <ArrowLeftRight className="h-4 w-4" />
                Switch to Subject Mode
              </Button>
            ) : null}
          </div>
        }
      />

      {students.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(students.error)} />
      ) : null}

      {!classes.isLoading && !assignedClassLabel ? (
        <AlertBanner
          variant="warning"
          title="No Class Assigned to Your Account Yet"
          message="Your School Admin or Academic Coordinator assigns each Class Teacher to a class section (Academics → Classes or Directory → Teacher Mapping). Once assigned, your Grade & Section number will appear here automatically."
        />
      ) : null}

      <TabsRoot defaultValue="roster" className="space-y-4">
        <TabsList>
          <TabsTrigger value="roster">
            <Users className="h-3.5 w-3.5" /> Class Student Roster ({filtered.length})
          </TabsTrigger>
          <TabsTrigger value="onboarding">
            <Link2 className="h-3.5 w-3.5" /> Self-Join Invites &amp; Approvals ({pendingStudentRequests.data?.length ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="roster">
          <Card>
            <CardHeader
              title={`Class Student Roster (${filtered.length})`}
              action={
                <div className="flex flex-wrap gap-2">
                  <SelectInput
                    value={effectiveClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="w-40"
                  >
                    <option value="">All Classes</option>
                    {(classes.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        Grade {c.gradeName}-{c.section}
                      </option>
                    ))}
                  </SelectInput>
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search roll or name..."
                    className="w-48"
                  />
                </div>
              }
            />
            <CardContent className="p-0">
              {students.isLoading ? (
                <div className="p-5"><SkeletonBlock className="h-24" /></div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center gap-2 p-8 text-center text-sm text-slate-500">
                  <Users className="h-6 w-6 text-slate-400" />
                  No students match your filter.
                </div>
              ) : (
                <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => navigate(`/class-teacher/my-class/${s.id}`)}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 text-left transition hover:border-teal-300 hover:bg-teal-50/30 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{s.fullName}</p>
                          <p className="font-mono text-xs text-slate-500">
                            Roll {s.rollNumber} • {s.admissionNumber}
                          </p>
                        </div>
                        <Badge tone="rose">{s.bloodGroup ?? 'N/A'}</Badge>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-2 text-xs text-slate-600">
                        <div>
                          <p>Parent: {s.parentName ?? '—'}</p>
                          <p>Contact: {s.parentPhone ?? '—'}</p>
                        </div>
                        <span className="font-semibold text-teal-700">Profile →</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="onboarding">
          <OnboardingHubPanel mode="class-teacher" />
        </TabsContent>
      </TabsRoot>

      <AnnouncementsFeedCard limit={4} />
    </div>
  );
}
