import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import { FeatureGuard } from '@/app/guards/FeatureGuard';
import { FeeIsolationGuard } from '@/app/guards/FeeIsolationGuard';
import { ProtectedRoute } from '@/app/guards/ProtectedRoute';
import { RoleGuard } from '@/app/guards/RoleGuard';
import { TenantGuard } from '@/app/guards/TenantGuard';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { MyLeavesPage } from '@/features/auth/pages/MyLeavesPage';
import { SettingsPage } from '@/features/auth/pages/SettingsPage';
import { AttendancePage } from '@/features/class-teacher/pages/AttendancePage';
import { BehaviorPage } from '@/features/class-teacher/pages/BehaviorPage';
import { BroadcastsPage } from '@/features/class-teacher/pages/BroadcastsPage';
import { ClassRosterPage } from '@/features/class-teacher/pages/ClassRosterPage';
import { ClassStudentProfilePage } from '@/features/class-teacher/pages/ClassStudentProfilePage';
import { ClassTimetablePage } from '@/features/class-teacher/pages/ClassTimetablePage';
import { MyClassPage } from '@/features/class-teacher/pages/MyClassPage';
import { PtaSchedulerPage } from '@/features/class-teacher/pages/PtaSchedulerPage';
import { HomeworkDetailPage } from '@/features/homework/pages/HomeworkDetailPage';
import { StudentHomeworkPage } from '@/features/homework/pages/StudentHomeworkPage';
import { TeacherHomeworkPage } from '@/features/homework/pages/TeacherHomeworkPage';
import { PublicJoinPage } from '@/features/onboarding/pages/PublicJoinPage';
import { ParentActivityPage } from '@/features/parent/pages/ParentActivityPage';
import { ParentBusPage } from '@/features/parent/pages/ParentBusPage';
import { ParentFeesPage } from '@/features/parent/pages/ParentFeesPage';
import { ParentOverviewPage } from '@/features/parent/pages/ParentOverviewPage';
import { ParentPtaPage } from '@/features/parent/pages/ParentPtaPage';
import { AcademicsPage } from '@/features/school-admin/pages/AcademicsPage';
import { AnnouncementsPage } from '@/features/school-admin/pages/AnnouncementsPage';
import { DirectoryPage } from '@/features/school-admin/pages/DirectoryPage';
import { ExamTimetablePage } from '@/features/school-admin/pages/ExamTimetablePage';
import { ExpensesPage } from '@/features/school-admin/pages/ExpensesPage';
import { FeesFinancePage } from '@/features/school-admin/pages/FeesFinancePage';
import { HrPayrollPage } from '@/features/school-admin/pages/HrPayrollPage';
import { InventoryPage } from '@/features/school-admin/pages/InventoryPage';
import { SchoolDashboardPage } from '@/features/school-admin/pages/SchoolDashboardPage';
import { TransportPage } from '@/features/school-admin/pages/TransportPage';
import { VanDriverPortalPage } from '@/features/van-driver/pages/VanDriverPortalPage';
import { StudentAiNotesPage } from '@/features/student/pages/StudentAiNotesPage';
import { StudentDashboardPage } from '@/features/student/pages/StudentDashboardPage';
import { StudentDoubtsPage } from '@/features/student/pages/StudentDoubtsPage';
import { StudentLibraryPage } from '@/features/student/pages/StudentLibraryPage';
import { StudentGoalsPage } from '@/features/student/pages/StudentGoalsPage';
import { AiDoubtChatPage } from '@/features/student/pages/AiDoubtChatPage';
import { PlatformAiSettingsPage } from '@/features/platform/pages/PlatformAiSettingsPage';
import { KnowledgeBasePage } from '@/features/subject-teacher/pages/KnowledgeBasePage';
import { PlatformAiUsagePage } from '@/features/platform/pages/PlatformAiUsagePage';
import { SchoolAiUsagePage } from '@/features/school-admin/pages/SchoolAiUsagePage';
import { StudentAiUsagePage } from '@/features/subject-teacher/pages/StudentAiUsagePage';
import { StudentProgressPage } from '@/features/student/pages/StudentProgressPage';
import { AiQuestionPaperPage } from '@/features/subject-teacher/pages/AiQuestionPaperPage';
import { DoubtQueuePage } from '@/features/subject-teacher/pages/DoubtQueuePage';
import { MarksBucketingPage } from '@/features/subject-teacher/pages/MarksBucketingPage';
import { SubjectExamsPage } from '@/features/subject-teacher/pages/SubjectExamsPage';
import { SyllabusTrackerPage } from '@/features/subject-teacher/pages/SyllabusTrackerPage';
import { AppShell } from '@/shared/layouts/AppShell';
import { getDefaultRouteForRole } from '@/shared/types/auth';

const GuidePage = lazy(() => import('@/features/GuidePage'));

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
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (isSubdomainFixed) return;

    const currentParam = searchParams.get('tenant');

    if (tenantSlug && currentParam !== tenantSlug) {
      const next = new URLSearchParams(searchParams);
      next.set('tenant', tenantSlug);
      setSearchParams(next, { replace: true });
    }
  }, [tenantSlug, isSubdomainFixed, searchParams, setSearchParams]);

  return null;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <TenantUrlSync />
      <Routes>
        <Route path="/docs" element={<Suspense fallback={<p>Loading guide…</p>}><GuidePage /></Suspense>} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/join" element={<PublicJoinPage />} />
        <Route path="/join/:code" element={<PublicJoinPage />} />
        <Route path="/" element={<RootRedirect />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<TenantGuard />}>
            <Route element={<AppShell />}>
              <Route path="/settings" element={<SettingsPage />} />
              <Route element={<RoleGuard allowedRoles={['SUPER_ADMIN']} />}>
                <Route path="/platform/ai" element={<PlatformAiSettingsPage />} />
                <Route path="/platform/ai-usage" element={<PlatformAiUsagePage />} />
              </Route>
              <Route path="/profile" element={<Navigate to="/settings" replace />} />
              <Route
                element={
                  <RoleGuard
                    allowedRoles={[
                      'SUB_ADMIN',
                      'HR',
                      'ACADEMIC_COORDINATOR',
                      'EXAM_COORDINATOR',
                      'ACCOUNTS_STAFF',
                      'CLASS_TEACHER',
                      'SUBJECT_TEACHER',
                      'VAN_DRIVER',
                    ]}
                  />
                }
              >
                <Route path="/staff/leaves" element={<MyLeavesPage />} />
              </Route>

              {/* Tier 2: School Management, Sub Admin, Coordinators, HR & Accounts */}
              <Route element={<RoleGuard allowedRoles={['SCHOOL_ADMIN', 'SUB_ADMIN']} />}>
                <Route path="/school-admin" element={<SchoolDashboardPage />} />
              </Route>

              <Route element={<RoleGuard allowedRoles={['SCHOOL_ADMIN']} />}>
                <Route path="/school-admin/ai-usage" element={<SchoolAiUsagePage />} />
              </Route>

              <Route
                element={
                  <RoleGuard
                    allowedRoles={['SCHOOL_ADMIN', 'SUB_ADMIN', 'ACADEMIC_COORDINATOR']}
                    subAdminDepartments={['academics']}
                  />
                }
              >
                <Route path="/school-admin/academics" element={<AcademicsPage />} />
              </Route>

              <Route
                element={
                  <RoleGuard
                    allowedRoles={[
                      'SCHOOL_ADMIN',
                      'SUB_ADMIN',
                      'EXAM_COORDINATOR',
                      'ACADEMIC_COORDINATOR',
                    ]}
                    subAdminDepartments={['exams']}
                  />
                }
              >
                <Route path="/school-admin/exams" element={<ExamTimetablePage />} />
              </Route>

              <Route
                element={
                  <RoleGuard
                    allowedRoles={['SCHOOL_ADMIN', 'SUB_ADMIN', 'HR']}
                    subAdminDepartments={['directory', 'teachers', 'hr', 'transport']}
                  />
                }
              >
                <Route path="/school-admin/directory" element={<DirectoryPage />} />
              </Route>

              <Route
                element={
                  <RoleGuard
                    allowedRoles={['SCHOOL_ADMIN', 'SUB_ADMIN', 'HR']}
                    subAdminDepartments={['hr']}
                  />
                }
              >
                <Route path="/school-admin/hr" element={<HrPayrollPage />} />
              </Route>

              <Route
                element={
                  <RoleGuard
                    allowedRoles={['SCHOOL_ADMIN', 'SUB_ADMIN', 'ACCOUNTS_STAFF']}
                    subAdminDepartments={['accounts']}
                  />
                }
              >
                <Route element={<FeeIsolationGuard />}>
                  <Route path="/school-admin/fees" element={<FeesFinancePage />} />
                </Route>
              </Route>

              <Route
                element={
                  <RoleGuard
                    allowedRoles={['SCHOOL_ADMIN', 'SUB_ADMIN', 'ACCOUNTS_STAFF']}
                    subAdminDepartments={['expenses', 'accounts']}
                  />
                }
              >
                <Route path="/school-admin/expenses" element={<ExpensesPage />} />
                <Route path="/school-admin/inventory" element={<InventoryPage />} />
                <Route
                  path="/school-admin/operations"
                  element={<Navigate to="/school-admin/expenses" replace />}
                />
              </Route>

              <Route
                element={
                  <RoleGuard
                    allowedRoles={['SCHOOL_ADMIN', 'SUB_ADMIN']}
                    subAdminDepartments={['announcements']}
                  />
                }
              >
                <Route path="/school-admin/announcements" element={<AnnouncementsPage />} />
              </Route>

              <Route
                element={
                  <RoleGuard
                    allowedRoles={['SCHOOL_ADMIN', 'SUB_ADMIN']}
                    subAdminDepartments={['transport']}
                  />
                }
              >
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
                <Route path="/class-teacher/timetable" element={<ClassTimetablePage />} />
                <Route path="/class-teacher/attendance" element={<AttendancePage />} />
                <Route path="/class-teacher/broadcasts" element={<BroadcastsPage />} />
                <Route path="/class-teacher/behavior" element={<BehaviorPage />} />
                <Route path="/class-teacher/pta" element={<PtaSchedulerPage />} />
              </Route>

              {/* Tier 3B: Subject Teacher & Academic/Exam Coordinator shared teaching routes (Fees Strictly Hidden) */}
              <Route element={<RoleGuard allowedRoles={['SUBJECT_TEACHER']} />}>
                <Route path="/subject-teacher" element={<SubjectExamsPage />} />
                <Route path="/subject-teacher/doubts" element={<DoubtQueuePage />} />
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
              <Route
                element={
                  <RoleGuard
                    allowedRoles={[
                      'SUBJECT_TEACHER',
                      'CLASS_TEACHER',
                      'EXAM_COORDINATOR',
                      'SCHOOL_ADMIN',
                      'SUB_ADMIN',
                    ]}
                    subAdminDepartments={['exams']}
                  />
                }
              >
                <Route path="/subject-teacher/marks" element={<MarksBucketingPage />} />
              </Route>
              <Route
                element={
                  <RoleGuard
                    allowedRoles={['SUBJECT_TEACHER', 'ACADEMIC_COORDINATOR', 'SCHOOL_ADMIN', 'SUB_ADMIN']}
                    subAdminDepartments={['academics']}
                  />
                }
              >
                <Route path="/subject-teacher/syllabus" element={<SyllabusTrackerPage />} />
                <Route path="/subject-teacher/knowledge" element={<KnowledgeBasePage />} />
                <Route path="/subject-teacher/ai-usage" element={<StudentAiUsagePage />} />
                <Route path="/subject-teacher/homework" element={<TeacherHomeworkPage />} />
                <Route path="/subject-teacher/homework/:homeworkId" element={<HomeworkDetailPage />} />
              </Route>

              {/* Tier 3E: Van Driver Portal (Fees Strictly Hidden) */}
              <Route element={<RoleGuard allowedRoles={['VAN_DRIVER']} />}>
                <Route path="/van-driver" element={<VanDriverPortalPage />} />
              </Route>

              {/* Tier 3C: Student Portal (Fees Strictly Hidden) */}
              <Route element={<RoleGuard allowedRoles={['STUDENT']} />}>
                <Route path="/student" element={<StudentDashboardPage />} />
                <Route path="/student/homework" element={<StudentHomeworkPage />} />
                <Route path="/student/progress" element={<StudentProgressPage />} />
                <Route path="/student/goals" element={<StudentGoalsPage />} />
                <Route path="/student/ai-doubts" element={<AiDoubtChatPage />} />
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
