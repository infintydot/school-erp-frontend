import { useState } from 'react';
import { CalendarCheck2, Check, Clock } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { formatDateTime } from '@/shared/lib/formatters';
import { useResolvePta, useTeacherPtaList } from '../hooks/useClassTeacher';
import type { PtaAppointmentItem } from '../types/classTeacherTypes';

export function PtaSchedulerPage() {
  const { toast } = useToast();
  const ptaQuery = useTeacherPtaList();
  const resolvePta = useResolvePta();

  const [activeItem, setActiveItem] = useState<PtaAppointmentItem | null>(null);
  const [status, setStatus] = useState<'approved' | 'rescheduled' | 'completed'>('approved');
  const [notes, setNotes] = useState('');
  const [rescheduledSlot, setRescheduledSlot] = useState('');
  const [saveErr, setSaveErr] = useState<string | null>(null);

  const handleSave = async () => {
    if (!activeItem) return;
    setSaveErr(null);
    try {
      await resolvePta.mutateAsync({
        id: activeItem.id,
        payload: {
          status,
          meetingNotes: notes || undefined,
          rescheduledSlot: status === 'rescheduled' ? rescheduledSlot : undefined,
        },
      });
      toast({
        title: 'PTA Request Updated',
        description: `${activeItem.studentName} (${status})`,
        variant: 'success',
      });
      setActiveItem(null);
    } catch (err) {
      setSaveErr(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="PTA 1-on-1 Meeting Scheduler"
        subtitle="Review parent appointment requests, approve/reschedule slots, and log follow-up notes."
      />

      {ptaQuery.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(ptaQuery.error)} />
      ) : null}

      <Card>
        <CardHeader
          title="Parent Appointment Queue"
          description="Approve, reschedule, or record follow-up notes directly against the tenant database."
        />
        <CardContent>
          {ptaQuery.isLoading ? (
            <SkeletonBlock className="h-24" />
          ) : (ptaQuery.data ?? []).length === 0 ? (
            <EmptyState
              icon={<CalendarCheck2 className="h-5 w-5" />}
              title="No PTA appointments pending"
              description="Parent 1-on-1 meeting requests will appear here automatically."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {(ptaQuery.data ?? []).map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.studentName} • <span className="text-slate-600">{item.parentName}</span>
                    </p>
                    <p className="text-xs text-slate-600">Agenda: {item.agenda}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="h-3 w-3" />
                      Slot: {formatDateTime(item.rescheduledSlot ?? item.requestedSlot)}
                    </p>
                    {item.meetingNotes ? (
                      <p className="mt-1 rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-700">
                        Notes: {item.meetingNotes}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        item.status === 'approved' || item.status === 'completed'
                          ? 'emerald'
                          : item.status === 'rescheduled'
                            ? 'indigo'
                            : 'amber'
                      }
                    >
                      {item.status}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setActiveItem(item);
                        setSaveErr(null);
                        setStatus('approved');
                        setNotes(item.meetingNotes ?? '');
                        setRescheduledSlot(item.rescheduledSlot ?? item.requestedSlot ?? '');
                      }}
                    >
                      <Check className="h-3.5 w-3.5" /> Manage
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(activeItem)}
        onOpenChange={(o) => !o && setActiveItem(null)}
        title={`PTA Meeting — ${activeItem?.studentName ?? ''}`}
      >
        <div className="space-y-4">
          {saveErr ? <AlertBanner variant="error" message={saveErr} /> : null}
          <FieldWrapper label="Decision">
            <SelectInput
              value={status}
              onChange={(e) => setStatus(e.target.value as 'approved' | 'rescheduled' | 'completed')}
            >
              <option value="approved">Approve Requested Slot</option>
              <option value="rescheduled">Reschedule Slot</option>
              <option value="completed">Mark Completed + Log Notes</option>
            </SelectInput>
          </FieldWrapper>
          {status === 'rescheduled' ? (
            <FieldWrapper label="New Slot Date & Time">
              <Input
                type="datetime-local"
                value={(rescheduledSlot || '').slice(0, 16)}
                onChange={(e) => setRescheduledSlot(e.target.value)}
              />
            </FieldWrapper>
          ) : null}
          <FieldWrapper label="Meeting Notes & Follow-Up Log">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Action items discussed with parent..."
            />
          </FieldWrapper>
          <Button className="w-full" onClick={() => void handleSave()}>
            Save PTA Update
          </Button>
        </div>
      </Modal>
    </div>
  );
}
