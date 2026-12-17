import { useMemo, useState } from 'react';
import type { ProgressExam } from '@/shared/types/progress';
import { ScoreTrendChart, SectionChart } from './ScoreCharts';

/**
 * A subject picker with the score trend and the latest section strengths.
 * Used for students, parents and class teachers; absent tests are left out of the trend.
 */
export function SubjectPerformancePanel({ exams }: { exams: ProgressExam[] }) {
  const subjects = useMemo(() => {
    const byId = new Map<string, string>();
    for (const exam of exams) byId.set(exam.subjectId, exam.subjectName);
    return Array.from(byId, ([id, name]) => ({ id, name })).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [exams]);

  const [picked, setPicked] = useState<string | null>(null);

  if (subjects.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No published marks yet. Charts appear once the subject teachers publish results.
      </p>
    );
  }

  const subjectId =
    picked && subjects.some((s) => s.id === picked) ? picked : subjects[0]!.id;
  const subjectExams = exams
    .filter((exam) => exam.subjectId === subjectId)
    .sort((a, b) => a.examDate.localeCompare(b.examDate));
  const points = subjectExams
    .filter((exam) => !exam.isAbsent)
    .map((exam) => ({ label: exam.title, percentage: exam.percentage }));
  const latestWithSections = [...subjectExams]
    .reverse()
    .find((exam) => !exam.isAbsent && exam.sections.length > 0);
  const sectionPoints = (latestWithSections?.sections ?? []).map((section) => ({
    label: section.label,
    percentage: section.percentage,
  }));

  return (
    <div className="space-y-6">
      <label className="flex items-center gap-2 text-sm text-slate-600">
        Subject
        <select
          value={subjectId}
          onChange={(event) => setPicked(event.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900"
        >
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>
      </label>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Score over time
        </p>
        {points.length === 0 ? (
          <p className="text-sm text-slate-500">No scored tests yet for this subject.</p>
        ) : (
          <ScoreTrendChart points={points} />
        )}
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          Section strengths
          {latestWithSections ? ` · ${latestWithSections.title}` : ''}
        </p>
        {sectionPoints.length === 0 ? (
          <p className="text-sm text-slate-500">No section-wise marks for this subject yet.</p>
        ) : (
          <SectionChart sections={sectionPoints} />
        )}
      </div>
    </div>
  );
}
