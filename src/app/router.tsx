import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import { lazyPage } from '@/app/lazyPage';
import { FeatureGuard } from '@/app/guards/FeatureGuard';
import { FeeIsolationGuard } from '@/app/guards/FeeIsolationGuard';
import { ProtectedRoute } from '@/app/guards/ProtectedRoute';
import { RoleGuard } from '@/app/guards/RoleGuard';
import { TenantGuard } from '@/app/guards/TenantGuard';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { AppShell } from '@/shared/layouts/AppShell';
import { getDefaultRouteForRole } from '@/shared/types/auth';

const MyLeavesPage = lazyPage(() => import('@/features/auth/pages/MyLeavesPage'), 'MyLeavesPage');
const SettingsPage = lazyPage(() => import('@/features/auth/pages/SettingsPage'), 'SettingsPage');
const AiHelpPage = lazyPage(() => import('@/features/class-teacher/pages/AiHelpPage'), 'AiHelpPage');
const AttendancePage = lazyPage(() => import('@/features/class-teacher/pages/AttendancePage'), 'AttendancePage');
const BehaviorPage = lazyPage(() => import('@/features/class-teacher/pages/BehaviorPage'), 'BehaviorPage');
const BroadcastsPage = lazyPage(() => import('@/features/class-teacher/pages/BroadcastsPage'), 'BroadcastsPage');
const ClassRosterPage = lazyPage(() => import('@/features/class-teacher/pages/ClassRosterPage'), 'ClassRosterPage');
const ClassStudentProfilePage = lazyPage(() => import('@/features/class-teacher/pages/ClassStudentProfilePage'), 'ClassStudentProfilePage');
const ClassTimetablePage = lazyPage(() => import('@/features/class-teacher/pages/ClassTimetablePage'), 'ClassTimetablePage');
const PtaSchedulerPage = lazyPage(() => import('@/features/class-teacher/pages/PtaSchedulerPage'), 'PtaSchedulerPage');
const HomeworkDetailPage = lazyPage(() => import('@/features/homework/pages/HomeworkDetailPage'), 'HomeworkDetailPage');
const StudentHomeworkPage = lazyPage(() => import('@/features/homework/pages/StudentHomeworkPage'), 'StudentHomeworkPage');
const TeacherHomeworkPage = lazyPage(() => import('@/features/homework/pages/TeacherHomeworkPage'), 'TeacherHomeworkPage');
const PublicJoinPage = lazyPage(() => import('@/features/onboarding/pages/PublicJoinPage'), 'PublicJoinPage');
const ParentActivityPage = lazyPage(() => import('@/features/parent/pages/ParentActivityPage'), 'ParentActivityPage');
const ParentBusPage = lazyPage(() => import('@/features/parent/pages/ParentBusPage'), 'ParentBusPage');
const ParentFeesPage = lazyPage(() => import('@/features/parent/pages/ParentFeesPage'), 'ParentFeesPage');
const ParentOverviewPage = lazyPage(() => import('@/features/parent/pages/ParentOverviewPage'), 'ParentOverviewPage');
const ParentPtaPage = lazyPage(() => import('@/features/parent/pages/ParentPtaPage'), 'ParentPtaPage');
const AcademicsPage = lazyPage(() => import('@/features/school-admin/pages/AcademicsPage'), 'AcademicsPage');
const AnnouncementsPage = lazyPage(() => import('@/features/school-admin/pages/AnnouncementsPage'), 'AnnouncementsPage');
const DirectoryPage = lazyPage(() => import('@/features/school-admin/pages/DirectoryPage'), 'DirectoryPage');
const CoverTeachersPage = lazyPage(() => import('@/features/school-admin/pages/CoverTeachersPage'), 'CoverTeachersPage');
const ExamTimetablePage = lazyPage(() => import('@/features/school-admin/pages/ExamTimetablePage'), 'ExamTimetablePage');
const ExpensesPage = lazyPage(() => import('@/features/school-admin/pages/ExpensesPage'), 'ExpensesPage');
const FeesFinancePage = lazyPage(() => import('@/features/school-admin/pages/FeesFinancePage'), 'FeesFinancePage');
const HrPayrollPage = lazyPage(() => import('@/features/school-admin/pages/HrPayrollPage'), 'HrPayrollPage');
const InventoryPage = lazyPage(() => import('@/features/school-admin/pages/InventoryPage'), 'InventoryPage');
const SchoolDashboardPage = lazyPage(() => import('@/features/school-admin/pages/SchoolDashboardPage'), 'SchoolDashboardPage');
const TransportPage = lazyPage(() => import('@/features/school-admin/pages/TransportPage'), 'TransportPage');
const DriverNoticesPage = lazyPage(() => import('@/features/van-driver/pages/DriverNoticesPage'), 'DriverNoticesPage');
const VanDriverPortalPage = lazyPage(() => import('@/features/van-driver/pages/VanDriverPortalPage'), 'VanDriverPortalPage');
const StudentAiNotesPage = lazyPage(() => import('@/features/student/pages/StudentAiNotesPage'), 'StudentAiNotesPage');
const StudentDashboardPage = lazyPage(() => import('@/features/student/pages/StudentDashboardPage'), 'StudentDashboardPage');
const StudentDoubtsPage = lazyPage(() => import('@/features/student/pages/StudentDoubtsPage'), 'StudentDoubtsPage');
const StudentLibraryPage = lazyPage(() => import('@/features/student/pages/StudentLibraryPage'), 'StudentLibraryPage');
const StudentGoalsPage = lazyPage(() => import('@/features/student/pages/StudentGoalsPage'), 'StudentGoalsPage');
const AiDoubtChatPage = lazyPage(() => import('@/features/student/pages/AiDoubtChatPage'), 'AiDoubtChatPage');
const KnowledgeBasePage = lazyPage(() => import('@/features/subject-teacher/pages/KnowledgeBasePage'), 'KnowledgeBasePage');
const SchoolAiUsagePage = lazyPage(() => import('@/features/school-admin/pages/SchoolAiUsagePage'), 'SchoolAiUsagePage');
const ClassAttendancePage = lazyPage(() => import('@/features/subject-teacher/pages/ClassAttendancePage'), 'ClassAttendancePage');
const ClassWorkspacePage = lazyPage(() => import('@/features/subject-teacher/pages/ClassWorkspacePage'), 'ClassWorkspacePage');
const MyClassesPage = lazyPage(() => import('@/features/subject-teacher/pages/MyClassesPage'), 'MyClassesPage');
const StudentAiUsagePage = lazyPage(() => import('@/features/subject-teacher/pages/StudentAiUsagePage'), 'StudentAiUsagePage');
const StudentProgressPage = lazyPage(() => import('@/features/student/pages/StudentProgressPage'), 'StudentProgressPage');
const AiQuestionPaperPage = lazyPage(() => import('@/features/subject-teacher/pages/AiQuestionPaperPage'), 'AiQuestionPaperPage');
const DoubtQueuePage = lazyPage(() => import('@/features/subject-teacher/pages/DoubtQueuePage'), 'DoubtQueuePage');
const MarksBucketingPage = lazyPage(() => import('@/features/subject-teacher/pages/MarksBucketingPage'), 'MarksBucketingPage');
const SubjectExamsPage = lazyPage(() => import('@/features/subject-teacher/pages/SubjectExamsPage'), 'SubjectExamsPage');
const SyllabusTrackerPage = lazyPage(() => import('@/features/subject-teacher/pages/SyllabusTrackerPage'), 'SyllabusTrackerPage');
const AiSafetyPage = lazyPage(() => import('@/features/school-admin/pages/AiSafetyPage'), 'AiSafetyPage');
const ParentAiHelperPage = lazyPage(() => import('@/features/parent/pages/ParentAiHelperPage'), 'ParentAiHelperPage');
const AiPrivacyPage = lazy(() => import('@/features/AiPrivacyPage'));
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
      {/* Pages inside the shell have their own placeholder there, so the menu stays in place. */}
      <Suspense fallback={null}>
      <Routes>
        <Route path="/docs" element={<GuidePage />} />
        <Route path="/ai-privacy" element={<AiPrivacyPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/join" element={<PublicJoinPage />} />
        <Route path="/join/:code" element={<PublicJoinPage />} />
        <Route path="/" element={<RootRedirect />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<TenantGuard />}>
            <Route element={<AppShell />}>
              <Route path="/settings" element={<SettingsPage />} />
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
                <Route path="/school-admin/ai-safety" element={<AiSafetyPage />} />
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
                <Route path="/school-admin/covers" element={<CoverTeachersPage />} />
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
                <Route path="/class-teacher/my-class" element={<Navigate to="/class-teacher" replace />} />
                <Route path="/class-teacher/my-class/:studentId" element={<ClassStudentProfilePage />} />
                <Route path="/class-teacher/timetable" element={<ClassTimetablePage />} />
                <Route path="/class-teacher/attendance" element={<AttendancePage />} />
                <Route path="/class-teacher/broadcasts" element={<BroadcastsPage />} />
                <Route path="/class-teacher/behavior" element={<BehaviorPage />} />
                <Route path="/class-teacher/ai-help" element={<AiHelpPage />} />
                <Route path="/class-teacher/pta" element={<PtaSchedulerPage />} />
              </Route>

              {/* Tier 3B: Subject Teacher & Academic/Exam Coordinator shared teaching routes (Fees Strictly Hidden) */}
              <Route element={<RoleGuard allowedRoles={['SUBJECT_TEACHER']} />}>
                <Route path="/subject-teacher" element={<MyClassesPage />} />
                <Route path="/subject-teacher/classes/:classId/:subjectId" element={<ClassWorkspacePage />} />
                <Route path="/subject-teacher/attendance/:classId" element={<ClassAttendancePage />} />
                <Route path="/subject-teacher/exams" element={<SubjectExamsPage />} />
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
                <Route path="/van-driver/notices" element={<DriverNoticesPage />} />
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
                <Route path="/parent/ai-helper" element={<ParentAiHelperPage />} />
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
      </Suspense>
    </BrowserRouter>
  );
}
