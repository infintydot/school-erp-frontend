import { Link } from 'react-router-dom';
import { Bell, Clock, GraduationCap, Sparkles, UserCheck } from 'lucide-react';
import { useTenant } from '@/app/providers/TenantContext';
import { getSafeErrorMessage } from '@/api/errors';
import { useAnnouncements } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { formatDateTime } from '@/shared/lib/formatters';
import { useStudentDashboard } from '../hooks/useStudent';

export function StudentDashboardPage() {
  const { hasFeature } = useTenant();
  const dash = useStudentDashboard();
  const announcements = useAnnouncements();

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${dash.data?.profile.fullName ?? 'Student'}`}
        subtitle={
          dash.data
            ? `Class ${dash.data.profile.className} • Roll ${dash.data.profile.rollNumber} • Class Teacher: ${dash.data.profile.classTeacherName}`
            : 'Daily timetable, staff directory, and school alerts.'
        }
        actions={
          hasFeature('ai_smart_notes') ? (
            <Link to="/student/ai-notes">
              <Button>
                <Sparkles className="h-4 w-4 text-amber-300" />
                Open ★ AI Smart Notes
              </Button>
            </Link>
          ) : null
        }
      />

      {dash.error ? <AlertBanner variant="error" message={getSafeErrorMessage(dash.error)} /> : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader title="Daily Class Timetable" action={<Clock className="h-4 w-4 text-teal-700" />} />
          <CardContent className="divide-y divide-slate-100 p-0">
            {dash.isLoading ? (
              <div className="p-5"><SkeletonBlock className="h-24" /></div>
            ) : (dash.data?.timetable ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">Timetable will appear once published.</p>
            ) : (
              (dash.data?.timetable ?? []).map((slot, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{slot.subject}</p>
                    <p className="text-xs text-slate-500">{slot.teacher}</p>
                  </div>
                  <div className="text-right">
                    <Badge tone="teal">{slot.period}</Badge>
                    <p className="mt-1 font-mono text-[11px] text-slate-500">{slot.time}</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader title="My Teachers Directory" action={<UserCheck className="h-4 w-4 text-teal-700" />} />
            <CardContent className="divide-y divide-slate-100 p-0">
              {(dash.data?.staffDirectory ?? []).length === 0 ? (
                <p className="p-5 text-center text-xs text-slate-500">
                  Class Teacher: {dash.data?.profile.classTeacherName ?? 'Assigned'}
                </p>
              ) : (
                (dash.data?.staffDirectory ?? []).map((st, idx) => (
                  <div key={idx} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{st.name}</p>
                      <p className="text-xs text-slate-500">{st.subject}</p>
                    </div>
                    <Badge tone="slate">
                      <GraduationCap className="h-3 w-3" /> {st.role}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="School Announcements" action={<Bell className="h-4 w-4 text-teal-700" />} />
            <CardContent className="divide-y divide-slate-100 p-0">
              {(announcements.data ?? []).slice(0, 4).map((a) => (
                <div key={a.id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-slate-900">{a.title}</p>
                    <Badge tone="teal">{a.category}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{a.body}</p>
                  <p className="mt-1 text-[10px] text-slate-400">{formatDateTime(a.createdAt)}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
