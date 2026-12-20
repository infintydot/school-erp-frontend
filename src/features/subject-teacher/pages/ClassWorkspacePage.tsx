import { useState } from 'react';
import { BookOpen, ClipboardCheck, FileText, Gauge, TrendingUp } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useStaffStudentProgress } from '@/features/class-teacher/hooks/useStaffStudentProgress';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Avatar, Chip, EmptyLine, Meter, Panel, Split } from '@/shared/components/ui/Kit';
import { cn } from '@/shared/lib/cn';
import { formatDateShort } from '@/shared/lib/formatters';
import { plural } from '@/shared/lib/labels';
import { useTeachingDay, useTeachingRoster } from '@/shared/lib/teaching';
import type { TeachingRoster } from '@/shared/types/teaching';

/** Everything for one class and one subject. */
export function ClassWorkspacePage() {
  const { classId = '', subjectId = '' } = useParams();
  const navigate = useNavigate();
  const day = useTeachingDay();
  const roster = useTeachingRoster(classId, subjectId);
  const [search, setSearch] = useState('');
  const [pickedId, setPickedId] = useState<string | null>(null);
  const data = roster.data;
  const scope = `?classId=${classId}&subjectId=${subjectId}`;
  const tools = [
    { label: 'Attendance', hint: 'Open the register', to: `/subject-teacher/attendance/${classId}`, icon: ClipboardCheck },
    { label: 'Homework', hint: 'Give and review', to: `/subject-teacher/homework${scope}`, icon: FileText },
    { label: 'Marks', hint: 'Enter and publish', to: `/subject-teacher/marks${scope}`, icon: TrendingUp },
    { label: 'Syllabus', hint: 'Chapters done', to: `/subject-teacher/syllabus${scope}`, icon: BookOpen },
    { label: 'AI help', hint: 'What they ask', to: `/subject-teacher/ai-usage${scope}`, icon: Gauge },
  ];
  const text = search.trim().toLowerCase();
  const students = (data?.students ?? []).filter((s) => `${s.fullName} ${s.rollNumber ?? ''}`.toLowerCase().includes(text));
  const picked = students.find((s) => s.studentId === pickedId) ?? students[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title={data ? `${data.subjectName} in ${data.className}` : 'Class'}
        actions={
          (day.data?.classes.length ?? 0) > 1 ? (
            <div className="w-48">
              <SelectInput aria-label="Class" className="h-11" value={`${classId}/${subjectId}`} onChange={(e) => navigate(`/subject-teacher/classes/${e.target.value}`)}>
                {day.data!.classes.map((c) => (
                  <option key={`${c.classId}/${c.subjectId}`} value={`${c.classId}/${c.subjectId}`}>
                    {c.className} {c.subjectName}
                  </option>
                ))}
              </SelectInput>
            </div>
          ) : undefined
        }
      />
      {roster.error ? <AlertBanner variant="error" message={getSafeErrorMessage(roster.error)} /> : null}
      {roster.isLoading ? <SkeletonBlock className="h-96" /> : null}
      {data ? (
        <>
          <nav aria-label="Class tools" className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3 lg:grid-cols-5">
            {tools.map((tool) => (
              <Link key={tool.label} to={tool.to} className="flex items-center gap-3 rounded-[14px] border border-hairline bg-white px-4 py-3.5 shadow-panel hover:border-brand-300 hover:bg-slate-50">
                <tool.icon className="size-6 shrink-0 text-brand-700" />
                <span className="min-w-0">
                  <span className="block font-semibold">{tool.label}</span>
                  <span className="block text-[13px] text-slate-600">{tool.hint}</span>
                </span>
              </Link>
            ))}
          </nav>
          <Split>
            <Panel
              flush
              title={plural(data.students.length, 'student')}
              action={<Input type="search" aria-label="Find a student" placeholder="Find a student" className="w-52" value={search} onChange={(e) => setSearch(e.target.value)} />}
            >
              {students.length === 0 ? <EmptyLine>{text ? 'No student matches this search.' : 'This class has no students yet.'}</EmptyLine> : null}
              <ul className="sm:grid sm:grid-cols-2">
                {students.map((s) => {
                  const on = s.studentId === picked?.studentId;
                  return (
                    <li key={s.studentId} className="border-t border-hairline">
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          setPickedId(s.studentId);
                          document.getElementById('student')?.scrollIntoView({ block: 'nearest' });
                        }}
                        className={cn('flex min-h-[52px] w-full cursor-pointer items-center gap-3 px-5 text-left sm:px-6', on ? 'bg-brand-50/60 text-brand-700' : 'hover:bg-slate-50')}
                      >
                        <span className="min-w-6 whitespace-nowrap text-slate-600">{s.rollNumber ?? '–'}</span>
                        <span className="font-semibold">{s.fullName}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Panel>
            {picked ? <StudentMarks key={picked.studentId} student={picked} subjectId={subjectId} subjectName={data.subjectName} /> : null}
          </Split>
        </>
      ) : null}
    </div>
  );
}

function StudentMarks({ student, subjectId, subjectName }: { student: TeachingRoster['students'][number]; subjectId: string; subjectName: string }) {
  const progress = useStaffStudentProgress(student.studentId);
  const exams = (progress.data?.recentExams ?? []).filter((e) => e.subjectId === subjectId).slice(0, 6);
  return (
    <Panel id="student">
      <div className="flex items-center gap-3">
        <Avatar name={student.fullName} className="size-12" />
        <div>
          <h2 className="text-lg font-semibold">{student.fullName}</h2>
          <p className="text-slate-600">{student.rollNumber ? `Roll ${student.rollNumber}` : 'No roll number'}</p>
        </div>
      </div>
      <h3 className="pt-1 font-sans text-sm font-semibold">{subjectName} results</h3>
      {progress.error ? <AlertBanner variant="error" message={getSafeErrorMessage(progress.error)} /> : null}
      {progress.isLoading ? <SkeletonBlock className="h-28" /> : null}
      {progress.data && exams.length === 0 ? <p className="text-slate-600">No marks in this subject yet.</p> : null}
      {exams.map((e) => (
        <div key={e.examId}>
          <div className="mb-1.5 flex justify-between gap-3">
            <span>
              {e.title}
              <span className="block text-[13px] text-slate-600">{formatDateShort(e.examDate)}</span>
            </span>
            <span className="text-right">
              {e.isAbsent ? 'Absent' : `${e.marksObtained} of ${e.maxMarks}`}
              {e.isDraft ? (
                <Chip tone="amber" className="ml-2">
                  Draft
                </Chip>
              ) : null}
            </span>
          </div>
          {e.isAbsent ? null : <Meter className="h-2" percent={e.percentage} warn={e.percentage < 40} label={`${Math.round(e.percentage)} percent`} />}
        </div>
      ))}
    </Panel>
  );
}
