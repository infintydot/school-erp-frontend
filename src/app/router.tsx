import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import { FeatureGuard } from '@/app/guards/FeatureGuard';
import { FeeIsolationGuard } from '@/app/guards/FeeIsolationGuard';
import { ProtectedRoute } from '@/app/guards/ProtectedRoute';
import { RoleGuard } from '@/app/guards/RoleGuard';
import { TenantGuard } from '@/app/guards/TenantGuard';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { ProfilePage } from '@/features/auth/pages/ProfilePage';
import { AttendancePage } from '@/features/class-teacher/pages/AttendancePage';
import { BehaviorPage } from '@/features/class-teacher/pages/BehaviorPage';
import { BroadcastsPage } from '@/features/class-teacher/pages/BroadcastsPage';
import { ClassRosterPage } from '@/features/class-teacher/pages/ClassRosterPage';
import { ClassStudentProfilePage } from '@/features/class-teacher/pages/ClassStudentProfilePage';
import { MyClassPage } from '@/features/class-teacher/pages/MyClassPage';
import { PtaSchedulerPage } from '@/features/class-teacher/pages/PtaSchedulerPage';
import { PublicJoinPage } from '@/features/onboarding/pages/PublicJoinPage';
import { ParentActivityPage } from '@/features/parent/pages/ParentActivityPage';
import { ParentBusPage } from '@/features/parent/pages/ParentBusPage';
import { ParentFeesPage } from '@/features/parent/pages/ParentFeesPage';
import { ParentOverviewPage } from '@/features/parent/pages/ParentOverviewPage';
import { ParentPtaPage } from '@/features/parent/pages/ParentPtaPage';
import { AcademicsPage } from '@/features/school-admin/pages/AcademicsPage';
import { AnnouncementsPage } from '@/features/school-admin/pages/AnnouncementsPage';
import { DirectoryPage } from '@/features/school-admin/pages/DirectoryPage';
import { FeesFinancePage } from '@/features/school-admin/pages/FeesFinancePage';
import { HrPayrollPage } from '@/features/school-admin/pages/HrPayrollPage';
import { OperationsPage } from '@/features/school-admin/pages/OperationsPage';
import { SchoolDashboardPage } from '@/features/school-admin/pages/SchoolDashboardPage';
import { TransportPage } from '@/features/school-admin/pages/TransportPage';
import { StudentAiNotesPage } from '@/features/student/pages/StudentAiNotesPage';
import { StudentDashboardPage } from '@/features/student/pages/StudentDashboardPage';
import { StudentDoubtsPage } from '@/features/student/pages/StudentDoubtsPage';
import { StudentHomeworkPage } from '@/features/student/pages/StudentHomeworkPage';
import { StudentLibraryPage } from '@/features/student/pages/StudentLibraryPage';
import { StudentProgressPage } from '@/features/student/pages/StudentProgressPage';
import { AiQuestionPaperPage } from '@/features/subject-teacher/pages/AiQuestionPaperPage';
import { DoubtQueuePage } from '@/features/subject-teacher/pages/DoubtQueuePage';
import { MarksBucketingPage } from '@/features/subject-teacher/pages/MarksBucketingPage';
import { SubjectExamsPage } from '@/features/subject-teacher/pages/SubjectExamsPage';
import { SyllabusTrackerPage } from '@/features/subject-teacher/pages/SyllabusTrackerPage';
import { AuditSecurityPage } from '@/features/super-admin/pages/AuditSecurityPage';
import { SubscriptionsPage } from '@/features/super-admin/pages/SubscriptionsPage';
import { SuperAdminOverviewPage } from '@/features/super-admin/pages/SuperAdminOverviewPage';
import { TenantsOnboardingPage } from '@/features/super-admin/pages/TenantsOnboardingPage';
import { AppShell } from '@/shared/layouts/AppShell';
import { getDefaultRouteForRole } from '@/shared/types/auth';

function RootRedirect() {
  const { isAuthenticated, isLoading, activeRole } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated || !activeRole) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDefaultRouteForRole(activeRole)} replace />;
}

function TenantUrlSync() {
  const { tenantSlug, isSubdomainFixed } = useTenant();
  const { activeRole } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (isSubdomainFixed) return;

    const currentParam = searchParams.get('tenant');
    if (activeRole === 'SUPER_ADMIN') {
      if (currentParam) {
        const next = new URLSearchParams(searchParams);
        next.delete('tenant');
        setSearchParams(next, { replace: true });
      }
      return;
    }

    if (tenantSlug && currentParam !== tenantSlug) {
      const next = new URLSearchParams(searchParams);
      next.set('tenant', tenantSlug);
      setSearchParams(next, { replace: true });
    }
  }, [tenantSlug, isSubdomainFixed, activeRole, searchParams, setSearchParams]);

  return null;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <TenantUrlSync />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/join" element={<PublicJoinPage />} />
        <Route path="/join/:code" element={<PublicJoinPage />} />
        <Route path="/" element={<RootRedirect />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<TenantGuard />}>
            <Route element={<AppShell />}>
              <Route path="/profile" element={<ProfilePage />} />

              {/* Tier 1: Super Admin */}
              <Route element={<RoleGuard allowedRoles={['SUPER_ADMIN']} />}>
                <Route path="/super-admin" element={<SuperAdminOverviewPage />} />
                <Route path="/super-admin/tenants" element={<TenantsOnboardingPage />} />
                <Route path="/super-admin/subscriptions" element={<SubscriptionsPage />} />
                <Route path="/super-admin/audit" element={<AuditSecurityPage />} />
              </Route>

              {/* Tier 2: School Management */}
              <Route element={<RoleGuard allowedRoles={['SCHOOL_ADMIN']} />}>
                <Route path="/school-admin" element={<SchoolDashboardPage />} />
                <Route path="/school-admin/academics" element={<AcademicsPage />} />
                <Route path="/school-admin/directory" element={<DirectoryPage />} />
                <Route path="/school-admin/hr" element={<HrPayrollPage />} />
                <Route path="/school-admin/operations" element={<OperationsPage />} />
                <Route path="/school-admin/announcements" element={<AnnouncementsPage />} />
                <Route element={<FeeIsolationGuard />}>
                  <Route path="/school-admin/fees" element={<FeesFinancePage />} />
                </Route>
                <Route
                  element={<FeatureGuard feature="bus_tracking" label="Transport & Live GPS" />}
                >
                  <Route path="/school-admin/transport" element={<TransportPage />} />
                </Route>
              </Route>

              {/* Tier 3A: Class Teacher (Fees Strictly Hidden) */}
              <Route element={<RoleGuard allowedRoles={['CLASS_TEACHER']} />}>
                <Route path="/class-teacher" element={<ClassRosterPage />} />
                <Route path="/class-teacher/my-class" element={<MyClassPage />} />
                <Route path="/class-teacher/my-class/:studentId" element={<ClassStudentProfilePage />} />
                <Route path="/class-teacher/attendance" element={<AttendancePage />} />
                <Route path="/class-teacher/broadcasts" element={<BroadcastsPage />} />
                <Route path="/class-teacher/behavior" element={<BehaviorPage />} />
                <Route path="/class-teacher/pta" element={<PtaSchedulerPage />} />
              </Route>

              {/* Tier 3B: Subject Teacher (Fees Strictly Hidden) */}
              <Route element={<RoleGuard allowedRoles={['SUBJECT_TEACHER']} />}>
                <Route path="/subject-teacher" element={<SubjectExamsPage />} />
                <Route path="/subject-teacher/marks" element={<MarksBucketingPage />} />
                <Route path="/subject-teacher/doubts" element={<DoubtQueuePage />} />
                <Route path="/subject-teacher/syllabus" element={<SyllabusTrackerPage />} />
                <Route
                  element={
                    <FeatureGuard
                      feature="ai_question_paper"
                      label="AI Question Paper Generator"
                    />
                  }
                >
                  <Route path="/subject-teacher/ai-paper" element={<AiQuestionPaperPage />} />
                </Route>
              </Route>

              {/* Tier 3C: Student Portal (Fees Strictly Hidden) */}
              <Route element={<RoleGuard allowedRoles={['STUDENT']} />}>
                <Route path="/student" element={<StudentDashboardPage />} />
                <Route path="/student/homework" element={<StudentHomeworkPage />} />
                <Route path="/student/progress" element={<StudentProgressPage />} />
                <Route path="/student/doubts" element={<StudentDoubtsPage />} />
                <Route path="/student/library" element={<StudentLibraryPage />} />
                <Route
                  element={<FeatureGuard feature="ai_smart_notes" label="AI Smart Notes" />}
                >
                  <Route path="/student/ai-notes" element={<StudentAiNotesPage />} />
                </Route>
              </Route>

              {/* Tier 3D: Parent Portal */}
              <Route element={<RoleGuard allowedRoles={['PARENT']} />}>
                <Route path="/parent" element={<ParentOverviewPage />} />
                <Route path="/parent/activity" element={<ParentActivityPage />} />
                <Route path="/parent/pta" element={<ParentPtaPage />} />
                <Route element={<FeeIsolationGuard />}>
                  <Route path="/parent/fees" element={<ParentFeesPage />} />
                </Route>
                <Route
                  element={<FeatureGuard feature="bus_tracking" label="Live School Bus Tracking" />}
                >
                  <Route path="/parent/bus" element={<ParentBusPage />} />
                </Route>
              </Route>
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}
