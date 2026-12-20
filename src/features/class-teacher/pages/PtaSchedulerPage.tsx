import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, Textarea } from '@/shared/components/ui/FormControls';
import { Chip, Panel, Split } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { plural } from '@/shared/lib/labels';
import { useResolvePta, useTeacherPtaList } from '../hooks/useClassTeacher';
import { MEETING_STATUS, slotInput, slotLabel } from '../meetings';
import type { PtaAppointmentItem } from '../types/classTeacherTypes';

const slotOf = (m: PtaAppointmentItem) => m.rescheduledSlot ?? m.requestedSlot;

export function PtaSchedulerPage() {
  const { toast } = useToast();
  const meetings = useTeacherPtaList();
  const resolve = useResolvePta();
  const [editing, setEditing] = useState<{ meeting: PtaAppointmentItem; what: 'time' | 'notes' } | null>(null);

  const all = [...(meetings.data ?? [])].sort((a, b) => slotOf(a).localeCompare(slotOf(b)));
  const asked = all.filter((m) => m.status === 'pending');
  const agreed = all.filter((m) => m.status === 'approved' || m.status === 'rescheduled');
  const done = all.filter((m) => m.status === 'completed').reverse();

  const confirm = async (m: PtaAppointmentItem) => {
    try {
      await resolve.mutateAsync({ id: m.id, payload: { status: 'approved', meetingNotes: m.meetingNotes || undefined } });
      toast({ title: `Meeting with ${m.parentName} confirmed`, variant: 'success' });
    } catch (err) {
      toast({ title: 'Could not confirm the meeting', description: getSafeErrorMessage(err), variant: 'error' });
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Parent meetings" />
      {meetings.error ? <AlertBanner variant="error" message={getSafeErrorMessage(meetings.error)} /> : null}
      {meetings.isLoading ? <SkeletonBlock className="h-72" /> : null}
      {meetings.data ? (
        <Split even>
          <section className="min-w-0 space-y-3">
            <h2 className="text-lg font-semibold">{asked.length > 0 ? plural(asked.length, 'request') : 'No new requests'}</h2>
            {asked.length === 0 ? <p className="text-slate-600">When a parent asks to meet you, it shows here.</p> : null}
            {asked.map((m) => (
              <Panel key={m.id}>
                <Who meeting={m} />
                <p className="font-display text-xl font-bold">{slotLabel(slotOf(m))}</p>
                <p>{m.agenda}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button size="lg" variant="outline" className="h-12" aria-label={`Suggest another time to ${m.parentName}`} onClick={() => setEditing({ meeting: m, what: 'time' })}>
                    Other time
                  </Button>
                  <Button size="lg" className="h-12" disabled={resolve.isPending} aria-label={`Confirm the meeting with ${m.parentName}`} onClick={() => void confirm(m)}>
                    Confirm
                  </Button>
                </div>
              </Panel>
            ))}
          </section>
          <div className="min-w-0 space-y-6">
            <MeetingList title="Agreed" empty="No meetings are planned." meetings={agreed} onEdit={(meeting, what) => setEditing({ meeting, what })} />
            {done.length > 0 ? <MeetingList title="Done" meetings={done} onEdit={(meeting, what) => setEditing({ meeting, what })} /> : null}
          </div>
        </Split>
      ) : null}
      <Modal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing?.what === 'time' ? `Another time for ${editing.meeting.parentName}` : `Notes on ${editing?.meeting.studentName ?? ''}`}
      >
        {editing ? <EditMeeting key={`${editing.meeting.id}-${editing.what}`} {...editing} onSaved={() => setEditing(null)} /> : null}
      </Modal>
    </div>
  );
}

function Who({ meeting }: { meeting: PtaAppointmentItem }) {
  return (
    <div>
      <p className="text-base font-semibold">{meeting.parentName}</p>
      <p className="text-slate-600">Parent of {meeting.studentName}</p>
    </div>
  );
}

function MeetingList({
  title,
  empty,
  meetings,
  onEdit,
}: {
  title: string;
  empty?: string;
  meetings: PtaAppointmentItem[];
  onEdit: (meeting: PtaAppointmentItem, what: 'time' | 'notes') => void;
}) {
  return (
    <Panel flush title={title}>
      {meetings.length === 0 && empty ? <p className="border-t border-hairline px-5 py-6 text-slate-600 sm:px-6">{empty}</p> : null}
      {meetings.map((m) => (
        <div key={m.id} className="space-y-2 border-t border-hairline px-5 py-3.5 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{slotLabel(slotOf(m))}</p>
              <p className="text-slate-600">
                {m.parentName}, parent of {m.studentName}
              </p>
            </div>
            <Chip tone={MEETING_STATUS[m.status].tone}>{MEETING_STATUS[m.status].label}</Chip>
          </div>
          <p>{m.agenda}</p>
          {m.meetingNotes ? <p className="rounded-lg bg-slate-100 px-3 py-2 break-words whitespace-pre-wrap text-slate-700">{m.meetingNotes}</p> : null}
          <div className="flex flex-wrap gap-2">
            {m.status !== 'completed' ? (
              <Button variant="outline" aria-label={`Change the time with ${m.parentName}`} onClick={() => onEdit(m, 'time')}>
                Change time
              </Button>
            ) : null}
            <Button variant="outline" aria-label={`Notes on the meeting with ${m.parentName}`} onClick={() => onEdit(m, 'notes')}>
              {m.status === 'completed' ? (m.meetingNotes ? 'Edit notes' : 'Add notes') : 'Done, add notes'}
            </Button>
          </div>
        </div>
      ))}
    </Panel>
  );
}

function EditMeeting({ meeting, what, onSaved }: { meeting: PtaAppointmentItem; what: 'time' | 'notes'; onSaved: () => void }) {
  const { toast } = useToast();
  const resolve = useResolvePta();
  const [slot, setSlot] = useState(() => slotInput(slotOf(meeting)));
  const [notes, setNotes] = useState(meeting.meetingNotes ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setError(null);
    if (what === 'time' && !slot) return setError('Choose a day and time.');
    try {
      await resolve.mutateAsync({
        id: meeting.id,
        payload:
          what === 'time'
            ? { status: 'rescheduled', rescheduledSlot: new Date(slot).toISOString(), meetingNotes: meeting.meetingNotes || undefined }
            : { status: 'completed', meetingNotes: notes.trim() || undefined },
      });
      toast({ title: what === 'time' ? `New time sent to ${meeting.parentName}` : 'Notes saved', variant: 'success' });
      onSaved();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };
  return (
    <div className="space-y-3.5">
      {what === 'time' ? (
        <FieldWrapper label="Day and time" htmlFor="mt-slot" required>
          <Input id="mt-slot" type="datetime-local" className="h-12" value={slot} onChange={(e) => setSlot(e.target.value)} />
        </FieldWrapper>
      ) : (
        <FieldWrapper label="What did you agree?" htmlFor="mt-notes">
          <Textarea id="mt-notes" rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FieldWrapper>
      )}
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <Button size="lg" className="w-full" isLoading={resolve.isPending} onClick={() => void save()}>
        {what === 'time' ? 'Send new time' : 'Save notes'}
      </Button>
    </div>
  );
}
