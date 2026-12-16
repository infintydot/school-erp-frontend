import { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Send } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useClasses, useStudentsList } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { Input, SelectInput } from '@/shared/components/ui/FormControls';
import { cn } from '@/shared/lib/cn';
import { useMarkBulkAttendance } from '../hooks/useClassTeacher';
import { bulkAttendanceSchema } from '../schemas/classTeacherSchemas';

type AttStatus = 'present' | 'absent' | 'late';

export function AttendancePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const classes = useClasses();
  const students = useStudentsList();
  const markMutation = useMarkBulkAttendance();

  const [classId, setClassId] = useState<string>('');
  const [attendanceDate, setAttendanceDate] = useState<string>(
    new Date().toISOString().slice(0, 10),
  );
  const [statusMap, setStatusMap] = useState<Record<string, AttStatus>>({});
  const [validationErr, setValidationErr] = useState<string | null>(null);

  const effectiveClassId = classId || user?.assignedClassId || classes.data?.[0]?.id || '';

  const roster = useMemo(
    () =>
      (students.data ?? []).filter((s) =>
        effectiveClassId && s.classId ? s.classId === effectiveClassId : true,
      ),
    [students.data, effectiveClassId],
  );

  const getStatus = (studentId: string): AttStatus => statusMap[studentId] ?? 'present';

  const counts = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    for (const s of roster) {
      const st = statusMap[s.id] ?? 'present';
      if (st === 'present') present++;
      else if (st === 'absent') absent++;
      else late++;
    }
    return { present, absent, late };
  }, [roster, statusMap]);

  const markAllPresent = () => {
    const next: Record<string, AttStatus> = {};
    for (const s of roster) next[s.id] = 'present';
    setStatusMap(next);
  };

  const handleSubmit = async () => {
    setValidationErr(null);
    const payload = {
      classId: effectiveClassId,
      attendanceDate,
      entries: roster.map((s) => ({
        studentId: s.id,
        status: getStatus(s.id),
      })),
    };

    const parsed = bulkAttendanceSchema.safeParse(payload);
    if (!parsed.success) {
      setValidationErr(parsed.error.issues[0]?.message ?? 'Invalid attendance submission');
      return;
    }

    try {
      await markMutation.mutateAsync(parsed.data);
      toast({
        title: 'Attendance Synced',
        description: `${counts.present} Present, ${counts.absent} Absent. Parent alerts triggered for absentees.`,
        variant: 'success',
      });
    } catch (err) {
      setValidationErr(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="30-Second Daily Attendance"
        subtitle="Tap Present/Absent/Late. Syncs immediately to Management & sends instant Parent alerts."
        badge={<Badge tone="teal">{roster.length} Students</Badge>}
      />

      {validationErr ? <AlertBanner variant="error" message={validationErr} /> : null}
      {students.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(students.error)} />
      ) : null}
      {classes.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(classes.error)} />
      ) : null}

      <Card>
        <CardHeader
          title="Attendance Sheet"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <SelectInput
                value={effectiveClassId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-40"
              >
                <option value="">Select class</option>
                {(classes.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    Grade {c.gradeName}-{c.section}
                  </option>
                ))}
              </SelectInput>
              <Input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="w-40"
              />
              <Button type="button" variant="outline" size="sm" onClick={markAllPresent}>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> All Present
              </Button>
            </div>
          }
        />
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 p-3 text-xs font-semibold">
            <Badge tone="emerald">Present: {counts.present}</Badge>
            <Badge tone="rose">Absent: {counts.absent}</Badge>
            <Badge tone="amber">Late: {counts.late}</Badge>
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
            {roster.map((s) => {
              const st = getStatus(s.id);
              return (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{s.fullName}</p>
                    <p className="font-mono text-xs text-slate-500">Roll {s.rollNumber}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['present', 'absent', 'late'] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setStatusMap((prev) => ({ ...prev, [s.id]: option }))}
                        className={cn(
                          'rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition cursor-pointer',
                          st === option
                            ? option === 'present'
                              ? 'bg-emerald-600 text-white'
                              : option === 'absent'
                                ? 'bg-rose-600 text-white'
                                : 'bg-amber-500 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                        )}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <Button
              size="lg"
              onClick={() => void handleSubmit()}
              isLoading={markMutation.isPending}
              disabled={roster.length === 0}
            >
              <ClipboardCheck className="h-4 w-4" />
              <Send className="h-3.5 w-3.5" />
              Submit &amp; Sync Attendance
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
