import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
  MessageSquare,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { getSafeErrorMessage } from '@/api/errors';
import { useClasses, useStudentsList } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { Input, SelectInput } from '@/shared/components/ui/FormControls';
import { getInitials } from '@/shared/lib/formatters';

export function MyClassPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const classes = useClasses();
  const students = useStudentsList();

  const defaultAssignedClass = useMemo(() => {
    const list = classes.data ?? [];
    if (user?.assignedClassId) {
      return list.find((c) => c.id === user.assignedClassId) ?? null;
    }
    if (user?.staffId) {
      return list.find((c) => c.classTeacherStaffId === user.staffId) ?? null;
    }
    return null;
  }, [classes.data, user]);

  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [search, setSearch] = useState('');

  const effectiveClassId = selectedClassId || defaultAssignedClass?.id || '';
  const activeClassObj = (classes.data ?? []).find((c) => c.id === effectiveClassId) ?? null;

  const classLabelById = new Map(
    (classes.data ?? []).map((c) => [c.id, `Grade ${c.gradeName}-${c.section}`]),
  );

  const classStudents = useMemo(() => {
    return (students.data ?? []).filter((s) => {
      if (effectiveClassId && s.classId && s.classId !== effectiveClassId) return false;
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
  }, [students.data, effectiveClassId, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Class & Student Profiles"
        subtitle="Tap any student in your class to view their full academic percentage, marks, attendance, and behavior profile."
        badge={
          <Badge tone="emerald">
            <ShieldCheck className="h-3 w-3" /> Fees Strictly Hidden
          </Badge>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/class-teacher/attendance">
              <Button size="sm" variant="outline">
                <ClipboardCheck className="h-4 w-4" /> 30s Attendance
              </Button>
            </Link>
            <Link to="/class-teacher/broadcasts">
              <Button size="sm">
                <MessageSquare className="h-4 w-4" /> Broadcast
              </Button>
            </Link>
          </div>
        }
      />

      {students.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(students.error)} />
      ) : null}
      {classes.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(classes.error)} />
      ) : null}
      {!classes.isLoading && !defaultAssignedClass && !user?.assignedClassName ? (
        <AlertBanner
          variant="warning"
          title="No Class Assigned Yet"
          message="Ask your School Admin or Academic Coordinator to assign you as Class Teacher under Academics → Classes or Directory → Teacher Mapping."
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Assigned Class"
          value={
            activeClassObj
              ? `Grade ${activeClassObj.gradeName}-${activeClassObj.section}`
              : user?.assignedClassName ?? 'Not Assigned'
          }
          subtext={
            activeClassObj
              ? `Capacity: ${activeClassObj.capacity} seats`
              : 'Select a class filter below or contact Admin'
          }
          icon={<GraduationCap className="h-5 w-5" />}
          tone={activeClassObj || user?.assignedClassName ? 'teal' : 'amber'}
        />
        <StatCard
          label="Students in View"
          value={classStudents.length}
          subtext="Click any student for detailed profile"
          icon={<Users className="h-5 w-5" />}
          tone="indigo"
        />
        <StatCard
          label="Bias-Free Mode"
          value="Protected"
          subtext="Zero fee visibility for teachers"
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="emerald"
        />
      </div>

      <Card>
        <CardHeader
          title={`Class Student Directory (${classStudents.length})`}
          description="Select a student card to inspect attendance %, recent test marks, and conduct history."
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
              <div className="relative">
                <Search className="pointer-events-none absolute top-3 left-3 h-3.5 w-3.5 text-slate-400" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search roll or name..."
                  className="w-48 pl-8"
                />
              </div>
            </div>
          }
        />
        <CardContent className="p-0">
          {students.isLoading ? (
            <div className="space-y-3 p-5">
              <SkeletonBlock className="h-16" />
              <SkeletonBlock className="h-16" />
            </div>
          ) : classStudents.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title="No students found in this class"
                description="Once students are admitted or approved via Self-Join Invites, they will appear here."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {classStudents.map((s) => {
                const clsLabel =
                  s.className ?? (s.classId ? classLabelById.get(s.classId) : undefined) ?? 'Class';
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => navigate(`/class-teacher/my-class/${s.id}`)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-teal-50/40 sm:px-5 cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-100 text-xs font-bold text-teal-800">
                        {getInitials(s.fullName)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-bold text-slate-900">{s.fullName}</p>
                          <Badge tone="teal">{clsLabel}</Badge>
                        </div>
                        <p className="mt-0.5 truncate font-mono text-xs text-slate-500">
                          Roll {s.rollNumber} • {s.admissionNumber}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone="rose" className="hidden sm:inline-flex">
                        {s.bloodGroup ?? '—'}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                        Profile <ChevronRight className="h-4 w-4" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
