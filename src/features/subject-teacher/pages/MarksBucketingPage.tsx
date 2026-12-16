import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Save, Sparkles, TrendingUp } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { useStudentsList } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { Input, SelectInput } from '@/shared/components/ui/FormControls';
import { useCreatedExams, useExamBucketing, useSaveBulkMarks } from '../hooks/useSubjectTeacher';
import { bulkMarksSchema } from '../schemas/subjectTeacherSchemas';

export function MarksBucketingPage() {
  const { activeRole } = useAuth();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const initialExamId = searchParams.get('examId') ?? '';
  const createExamPath =
    activeRole === 'EXAM_COORDINATOR' || activeRole === 'SCHOOL_ADMIN' || activeRole === 'SUB_ADMIN'
      ? '/school-admin/exams'
      : '/subject-teacher';

  const exams = useCreatedExams();
  const students = useStudentsList();

  const [selectedExamId, setSelectedExamId] = useState(initialExamId);
  const [manualExamId, setManualExamId] = useState(initialExamId);
  const activeExamId = selectedExamId || manualExamId || exams.data?.[0]?.id || '';

  const bucketing = useExamBucketing(activeExamId || null);
  const saveMarks = useSaveBulkMarks();

  const [marksMap, setMarksMap] = useState<Record<string, string>>({});
  const [errBanner, setErrBanner] = useState<string | null>(null);

  const activeExam = (exams.data ?? []).find((e) => e.id === activeExamId);
  const maxMarks = activeExam?.maxMarks && activeExam.maxMarks > 0 ? activeExam.maxMarks : 100;

  // Real-time local bucket preview while typing (percentage-based to match backend bucketing)
  const livePreview = useMemo(() => {
    let weak = 0;
    let avg = 0;
    let high = 0;
    for (const s of students.data ?? []) {
      const raw = marksMap[s.id];
      if (raw === undefined || raw === '') continue;
      const val = Number(raw);
      if (Number.isNaN(val)) continue;
      const pct = (val / maxMarks) * 100;
      if (pct < 40) weak++;
      else if (pct >= 90) high++;
      else avg++;
    }
    return { weak, avg, high };
  }, [marksMap, students.data, maxMarks]);

  const handleSaveMarks = async () => {
    setErrBanner(null);
    const entries = (students.data ?? [])
      .filter((s) => marksMap[s.id] !== undefined && marksMap[s.id] !== '')
      .map((s) => ({
        studentId: s.id,
        marksObtained: Number(marksMap[s.id]),
      }));

    const parsed = bulkMarksSchema.safeParse({ examId: activeExamId, entries });
    if (!parsed.success) {
      setErrBanner(parsed.error.issues[0]?.message ?? 'Enter valid marks before saving.');
      return;
    }

    try {
      await saveMarks.mutateAsync(parsed.data);
      toast({
        title: 'Marks Saved & Smart Buckets Updated',
        description: 'Students with <40 automatically flagged for AI Smart Notes.',
        variant: 'success',
      });
    } catch (err) {
      setErrBanner(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Assessment Analytics"
        title="Marks Entry & Smart Grouping"
        subtitle="Enter student scores to classify Weak (<40), Average (40–89), and High (90+) performance tiers."
        actions={
          <Link to={createExamPath}>
            <Button size="sm" variant="outline">
              Manage Exams →
            </Button>
          </Link>
        }
      />

      {errBanner ? <AlertBanner variant="error" message={errBanner} /> : null}
      {students.error ? <AlertBanner variant="error" message={getSafeErrorMessage(students.error)} /> : null}
      {bucketing.error ? <AlertBanner variant="error" message={getSafeErrorMessage(bucketing.error)} /> : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
          <p className="text-xs font-semibold text-rose-700">Weak (&lt;40) — Needs Coaching</p>
          <p className="mt-1 text-2xl font-bold text-rose-900">
            {bucketing.data?.weak.length ?? livePreview.weak}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-rose-700">
            <Sparkles className="h-3 w-3" /> Auto-triggers AI Short Notes
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <p className="text-xs font-semibold text-amber-800">Average (40–89)</p>
          <p className="mt-1 text-2xl font-bold text-amber-950">
            {bucketing.data?.average.length ?? livePreview.avg}
          </p>
          <p className="mt-1 text-[11px] text-amber-800">Steady classroom progression</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <p className="text-xs font-semibold text-emerald-800">High Achievers (90+)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-950">
            {bucketing.data?.high.length ?? livePreview.high}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-emerald-800">
            <TrendingUp className="h-3 w-3" /> Unlocks AI HOTS Prep
          </p>
        </div>
      </div>

      <Card>
        <CardHeader
          title="Fast Bulk Marks Grid"
          action={
            <div className="flex flex-wrap items-center gap-2">
              {(exams.data ?? []).length > 0 ? (
                <SelectInput
                  value={activeExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                  className="w-52"
                >
                  {(exams.data ?? []).map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title}
                    </option>
                  ))}
                </SelectInput>
              ) : (
                <Input
                  value={manualExamId}
                  onChange={(e) => setManualExamId(e.target.value)}
                  placeholder="Enter Exam UUID"
                  className="w-52"
                />
              )}
              <Button onClick={() => void handleSaveMarks()} isLoading={saveMarks.isPending}>
                <Save className="h-4 w-4" /> Save All Marks
              </Button>
            </div>
          }
        />
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-5 py-3">Roll No.</th>
                  <th className="px-5 py-3">Student Name</th>
                  <th className="px-5 py-3 w-40">Marks Obtained</th>
                  <th className="px-5 py-3">Live Bucket</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(students.data ?? []).map((s) => {
                  const valStr = marksMap[s.id] ?? '';
                  const num = valStr === '' ? null : Number(valStr);
                  const pct = num === null || Number.isNaN(num) ? null : (num / maxMarks) * 100;
                  const bucket =
                    pct === null
                      ? null
                      : pct < 40
                        ? 'Weak'
                        : pct >= 90
                          ? 'High'
                          : 'Average';
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/50">
                      <td className="px-5 py-2.5 font-mono text-xs text-slate-600">{s.rollNumber}</td>
                      <td className="px-5 py-2.5 font-medium text-slate-900">{s.fullName}</td>
                      <td className="px-5 py-2.5">
                        <Input
                          type="number"
                          min={0}
                          max={maxMarks}
                          placeholder={`0 - ${maxMarks}`}
                          value={valStr}
                          onChange={(e) =>
                            setMarksMap((prev) => ({ ...prev, [s.id]: e.target.value }))
                          }
                          className="h-8 font-mono"
                        />
                      </td>
                      <td className="px-5 py-2.5">
                        {bucket === 'Weak' ? (
                          <Badge tone="rose">Weak (&lt;40)</Badge>
                        ) : bucket === 'High' ? (
                          <Badge tone="emerald">High (90+)</Badge>
                        ) : bucket === 'Average' ? (
                          <Badge tone="amber">Average (40–89)</Badge>
                        ) : (
                          <span className="text-xs text-slate-400">Pending</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
