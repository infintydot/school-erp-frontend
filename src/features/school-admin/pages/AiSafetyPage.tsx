import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AiFlags } from '@/shared/components/AiFlags';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { Chip, DataTable, EmptyLine, ListFoot, NameCell, Note, Panel, Row } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { useConsentClasses, useConsentStudents, useRecordConsent, type ConsentStudent } from '@/shared/lib/aiSafety';
import { formatDateShort } from '@/shared/lib/formatters';
import { plural } from '@/shared/lib/labels';

/** Who may use the AI helper, and what went wrong with it. */
export function AiSafetyPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="AI safety" subtitle="Alerts about students, and consent from parents." />
      <AiFlags />
      <Consents />
    </div>
  );
}

function Consents() {
  const classes = useConsentClasses();
  const [picked, setPicked] = useState('');
  const list = classes.data ?? [];
  const current = list.find((c) => c.classId === picked) ?? list[0];
  const students = list.reduce((sum, c) => sum + c.students, 0);
  const granted = list.reduce((sum, c) => sum + c.granted, 0);
  return (
    <Panel
      flush
      title="Consent from parents"
      sub={`${granted} of ${plural(students, 'student')} can use the AI helper. Parents can agree in their own login, or sign a paper form.`}
      action={
        current ? (
          <div className="w-52">
            <SelectInput aria-label="Class" className="h-11" value={current.classId} onChange={(event) => setPicked(event.target.value)}>
              {list.map((c) => (
                <option key={c.classId} value={c.classId}>
                  {c.className} ({c.granted} of {c.students})
                </option>
              ))}
            </SelectInput>
          </div>
        ) : undefined
      }
    >
      {classes.error ? <AlertBanner variant="error" message={getSafeErrorMessage(classes.error)} /> : null}
      {classes.isLoading ? <SkeletonBlock className="m-5 h-40" /> : null}
      {classes.isSuccess && !current ? <EmptyLine>No classes yet.</EmptyLine> : null}
      {/* Ticks belong to one class, so another class starts without any. */}
      {current ? <ClassConsents key={current.classId} classId={current.classId} /> : null}
    </Panel>
  );
}

function statusText(student: ConsentStudent): string {
  if (student.status === 'missing') return 'Nobody has answered yet';
  const by = student.source === 'parent' ? `${student.guardianName ?? 'Parent'}, in their login` : 'From a paper form';
  return `${by}, ${formatDateShort(student.recordedAt)}`;
}

function ClassConsents({ classId }: { classId: string }) {
  const { toast } = useToast();
  const students = useConsentStudents(classId);
  const record = useRecordConsent();
  const [ticked, setTicked] = useState<string[]>([]);
  const [recording, setRecording] = useState(false);
  const [stopping, setStopping] = useState<ConsentStudent | null>(null);
  const list = students.data ?? [];
  // A parent's own "no" can only be changed by that parent.
  const canRecord = (s: ConsentStudent) => s.status !== 'granted' && !(s.status === 'declined' && s.source === 'parent');
  const open = list.filter(canRecord);
  const chosen = open.filter((s) => ticked.includes(s.studentId));

  const save = async (studentIds: string[], granted: boolean, done: string) => {
    try {
      await record.mutateAsync({ studentIds, granted });
      toast({ title: done, variant: 'success' });
      setTicked([]);
    } catch (error) {
      toast({ title: 'Not saved', description: getSafeErrorMessage(error), variant: 'error' });
    }
    setRecording(false);
    setStopping(null);
  };

  if (students.error) return <AlertBanner variant="error" message={getSafeErrorMessage(students.error)} />;
  if (students.isLoading) return <SkeletonBlock className="m-5 h-40" />;
  if (list.length === 0) return <EmptyLine>This class has no students yet.</EmptyLine>;
  return (
    <>
      <DataTable
        min={640}
        columns={[
          { label: 'Form', width: 9 },
          { label: 'Student', width: 28 },
          { label: 'AI helper', width: 18 },
          { label: 'Consent', width: 30 },
          { label: '', width: 15, align: 'right' },
        ]}
      >
        {list.map((s) => (
          <Row key={s.studentId} selected={ticked.includes(s.studentId)}>
            <td>
              {canRecord(s) ? (
                <input
                  type="checkbox"
                  className="size-6 accent-brand-700"
                  aria-label={`Signed form for ${s.fullName}`}
                  checked={ticked.includes(s.studentId)}
                  onChange={(event) => setTicked((ids) => (event.target.checked ? [...ids, s.studentId] : ids.filter((id) => id !== s.studentId)))}
                />
              ) : null}
            </td>
            <NameCell name={s.fullName} detail={s.rollNumber ? `Roll ${s.rollNumber}` : undefined} />
            <td>
              <Chip tone={s.status === 'granted' ? 'blue' : s.status === 'declined' ? 'dark' : 'grey'}>
                {s.status === 'granted' ? 'Allowed' : s.status === 'declined' ? 'Not allowed' : 'Waiting'}
              </Chip>
            </td>
            <td className="text-sm text-slate-600">{statusText(s)}</td>
            <td className="text-right">
              {s.status === 'granted' ? (
                <Button variant="outline" aria-label={`Stop the AI helper for ${s.fullName}`} onClick={() => setStopping(s)}>
                  Stop
                </Button>
              ) : null}
            </td>
          </Row>
        ))}
      </DataTable>
      <ListFoot
        action={
          open.length > 0 ? (
            <>
              <Button variant="outline" onClick={() => setTicked(chosen.length === open.length ? [] : open.map((s) => s.studentId))}>
                {chosen.length === open.length ? 'Untick all' : 'Tick all'}
              </Button>
              <Button disabled={chosen.length === 0} onClick={() => setRecording(true)}>
                Record signed forms
              </Button>
            </>
          ) : undefined
        }
      >
        {chosen.length > 0 ? `${plural(chosen.length, 'student')} ticked` : 'Tick the students whose signed form you have.'}
      </ListFoot>
      <Modal open={recording} onOpenChange={setRecording} title={`Record ${plural(chosen.length, 'signed form')}?`} description="Only do this when you hold the form signed by the parent. Your name and the date are saved.">
        <Note>
          The form should say what the{' '}
          <Link to="/ai-privacy" target="_blank" className="font-semibold text-brand-700 underline">
            AI and privacy page
          </Link>{' '}
          says. Keep the forms at school.
        </Note>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setRecording(false)}>
            Cancel
          </Button>
          <Button isLoading={record.isPending} onClick={() => void save(chosen.map((s) => s.studentId), true, `${plural(chosen.length, 'form')} recorded`)}>
            I have the signed forms
          </Button>
        </div>
      </Modal>
      <Modal
        open={stopping !== null}
        onOpenChange={(next) => !next && setStopping(null)}
        title={`Stop the AI helper for ${stopping?.fullName ?? 'this student'}?`}
        description="Their saved AI chats are deleted and cannot be brought back. Alerts and reports stay."
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setStopping(null)}>
            Cancel
          </Button>
          <Button variant="danger" isLoading={record.isPending} onClick={() => stopping && void save([stopping.studentId], false, `The AI helper is off for ${stopping.fullName}`)}>
            Stop and delete chats
          </Button>
        </div>
      </Modal>
    </>
  );
}
