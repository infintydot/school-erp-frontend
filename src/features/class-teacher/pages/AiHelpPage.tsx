import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AiFlags } from '@/shared/components/AiFlags';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { EmptyLine, Note, Panel } from '@/shared/components/ui/Kit';
import type { ClassTeacherAiClass } from '@/shared/types/aiUsage';
import { useClassAi, useSetStudentAi } from '../hooks/useClassAi';

export function AiHelpPage() {
  const { toast } = useToast();
  const classes = useClassAi();
  const setStudentAi = useSetStudentAi();
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');

  const list = classes.data ?? [];
  const cls = list.find((c) => c.classId === classId) ?? list[0];
  const subject = cls?.subjects.find((s) => s.subjectId === subjectId) ?? cls?.subjects[0];
  const on = cls && subject ? cls.students.filter((s) => !s.pausedSubjectIds.includes(subject.subjectId)).length : 0;

  const change = async (student: ClassTeacherAiClass['students'][number], enabled: boolean) => {
    if (!subject) return;
    try {
      await setStudentAi.mutateAsync({ subjectId: subject.subjectId, studentId: student.studentId, enabled });
    } catch (error) {
      toast({ title: `Could not change ${student.fullName}`, description: getSafeErrorMessage(error), variant: 'error' });
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader title={cls ? `AI help in ${cls.className}` : 'AI help'} subtitle="Choose who can ask the AI for help, subject by subject." />
      {classes.error ? <AlertBanner variant="error" message={getSafeErrorMessage(classes.error)} /> : null}
      {classes.isLoading ? <SkeletonBlock className="h-96" /> : null}
      {classes.isSuccess && !cls ? <Note>You are not the class teacher of a class yet.</Note> : null}
      {cls ? <AiFlags /> : null}
      {cls && !cls.aiEnabled ? <Note tone="amber">AI help is paused for this whole class, so no one can use it now. Your choices below count again once it is back on.</Note> : null}
      {cls && !subject ? <Note>This class has no subjects yet.</Note> : null}

      {cls && subject ? (
        <>
          <div className="flex flex-wrap gap-3">
            {list.length > 1 ? (
              <div className="w-36">
                <SelectInput aria-label="Class" className="h-12" value={cls.classId} onChange={(event) => setClassId(event.target.value)}>
                  {list.map((c) => (
                    <option key={c.classId} value={c.classId}>
                      {c.className}
                    </option>
                  ))}
                </SelectInput>
              </div>
            ) : null}
            <div className="min-w-48 flex-1">
              <SelectInput aria-label="Subject" className="h-12" value={subject.subjectId} onChange={(event) => setSubjectId(event.target.value)}>
                {cls.subjects.map((s) => (
                  <option key={s.subjectId} value={s.subjectId}>
                    {s.subjectName}
                  </option>
                ))}
              </SelectInput>
            </div>
          </div>
          <p aria-live="polite" className="text-sm font-semibold">
            {on} of {cls.students.length} students can ask about {subject.subjectName}
          </p>
          <Panel flush>
            {cls.students.length === 0 ? <EmptyLine>This class has no students yet.</EmptyLine> : null}
            {cls.students.map((student) => (
              <label key={student.studentId} className="flex min-h-[60px] cursor-pointer items-center gap-3 border-b border-hairline px-5 last:border-0 sm:px-6">
                <span className="min-w-7 whitespace-nowrap text-slate-600">{student.rollNumber ?? '–'}</span>
                <strong className="flex-1 text-[15px] font-semibold">{student.fullName}</strong>
                <input
                  type="checkbox"
                  className="size-6 accent-brand-700"
                  checked={!student.pausedSubjectIds.includes(subject.subjectId)}
                  disabled={setStudentAi.isPending}
                  onChange={(event) => void change(student, event.target.checked)}
                />
              </label>
            ))}
          </Panel>
        </>
      ) : null}
    </div>
  );
}
