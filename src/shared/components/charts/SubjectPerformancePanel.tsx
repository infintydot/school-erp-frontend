import { useState } from 'react';
import { Choice, Meter } from '@/shared/components/ui/Kit';
import { formatDateShort } from '@/shared/lib/formatters';
import type { ProgressExam } from '@/shared/types/progress';

const WIDTH = 340;
const HEIGHT = 178;
const yOf = (percent: number) => 138 - percent * 1.15;

/** The last tests as a line, with the score under each point. */
function Trend({ points, goal }: { points: Array<{ label: string; percentage: number }>; goal: number | null }) {
  const shown = points.slice(-6);
  const xOf = (i: number) => (shown.length === 1 ? WIDTH / 2 : 28 + (i * (WIDTH - 56)) / (shown.length - 1));
  const text = { fontSize: 12, fill: '#0b2f3d' } as const;
  return (
    <svg role="img" aria-label={`Scores: ${shown.map((p) => `${p.label} ${Math.round(p.percentage)} percent`).join(', ')}`} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="mt-1 block w-full max-w-lg">
      {goal !== null ? (
        <>
          <path d={`M8 ${yOf(goal)}H${WIDTH - 8}`} stroke="#0b6f86" strokeDasharray="4 5" />
          <text x={8} y={yOf(goal) - 5} {...text}>
            Goal {goal}
          </text>
        </>
      ) : null}
      <path d={`M${shown.map((p, i) => `${xOf(i)} ${yOf(p.percentage)}`).join(' L')}`} fill="none" stroke="#0b6f86" strokeWidth={3} strokeLinejoin="round" />
      {shown.map((p, i) => (
        <g key={i}>
          <circle cx={xOf(i)} cy={yOf(p.percentage)} r={5.5} fill={i === shown.length - 1 ? '#0b6f86' : '#ffffff'} stroke="#0b6f86" strokeWidth={3} />
          <text x={xOf(i)} y={yOf(p.percentage) + 21} textAnchor="middle" {...text}>
            {Math.round(p.percentage)}
          </text>
          <text x={xOf(i)} y={HEIGHT - 6} textAnchor="middle" {...text}>
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

/**
 * One subject at a time: the trend, how each kind of question went, and every exam.
 * Used by students and parents. Tests a student missed are left out of the trend.
 */
export function SubjectPerformancePanel({ exams, goalOf }: { exams: ProgressExam[]; goalOf?: (subjectId: string) => number | null }) {
  const [picked, setPicked] = useState<string | null>(null);
  const subjects = [...new Map(exams.map((e) => [e.subjectId, e.subjectName]))].sort((a, b) => a[1].localeCompare(b[1]));
  if (subjects.length === 0) {
    return <p className="rounded-[14px] bg-slate-100 px-4 py-5 text-slate-700">No marks yet. They show here as soon as teachers publish them.</p>;
  }
  const subjectId = subjects.find(([id]) => id === picked)?.[0] ?? subjects[0]![0];
  const own = exams.filter((e) => e.subjectId === subjectId).sort((a, b) => a.examDate.localeCompare(b.examDate));
  const scored = own.filter((e) => !e.isAbsent);
  const last = scored[scored.length - 1];
  const before = scored[scored.length - 2];
  const change = last && before ? Math.round(last.percentage) - Math.round(before.percentage) : null;
  const sections = [...scored].reverse().find((e) => e.sections.length > 0)?.sections ?? [];
  const month = (day: string) => new Date(`${day.slice(0, 10)}T12:00:00`).toLocaleDateString('en-IN', { month: 'short' });

  return (
    <div className="space-y-5">
      <Choice label="Subject" options={subjects.map(([value, label]) => ({ value, label }))} value={subjectId} onChange={setPicked} />
      {last ? (
        <section className="rounded-[18px] bg-[#c8f0f7] p-[18px] text-[#0b2f3d]">
          <p className="flex flex-wrap items-baseline gap-x-2.5">
            <span className="font-display text-[34px] leading-tight font-bold">{Math.round(last.percentage)}%</span>
            <span>
              in the last exam
              {change === null || change === 0 ? '' : change > 0 ? `, up ${change}` : `, down ${-change}`}
            </span>
          </p>
          <Trend points={scored.map((e) => ({ label: month(e.examDate), percentage: e.percentage }))} goal={goalOf?.(subjectId) ?? null} />
        </section>
      ) : null}
      {sections.length > 0 ? (
        <section>
          <h2 className="mb-2.5 text-lg font-semibold">By kind of question</h2>
          <div className="space-y-3">
            {sections.map((s) => (
              <div key={s.sectionId} className="grid grid-cols-[minmax(90px,130px)_minmax(0,1fr)_44px] items-center gap-3">
                <span>{s.label}</span>
                <Meter percent={s.percentage} warn={s.percentage < 70} label={`${Math.round(s.percentage)} percent`} />
                <strong className="text-right font-semibold">{Math.round(s.percentage)}%</strong>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      <section>
        <h2 className="text-lg font-semibold">All exams</h2>
        {[...own].reverse().map((e) => (
          <div key={e.examId} className="flex min-h-[52px] items-center justify-between gap-3 border-b border-hairline py-1.5">
            <span>
              <strong className="font-semibold">{e.title}</strong>
              <span className="block text-sm text-slate-600">{formatDateShort(e.examDate)}</span>
            </span>
            <strong className="font-semibold whitespace-nowrap">{e.isAbsent ? 'Absent' : `${e.marksObtained} of ${e.maxMarks}`}</strong>
          </div>
        ))}
      </section>
    </div>
  );
}
