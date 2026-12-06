import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bell, CalendarCheck2, MessageSquare } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { useAnnouncements } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, Textarea } from '@/shared/components/ui/FormControls';
import { formatDateTime } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { ChildSwitcher } from '../components/ChildSwitcher';
import { useBookPta, useChildTeacherNotes } from '../hooks/useParent';
import { useSelectedChild } from '../hooks/useSelectedChild';
import { bookPtaSchema, type BookPtaInput } from '../schemas/parentSchemas';

export function ParentPtaPage() {
  const { toast } = useToast();
  const { childrenList, selectedChildId, setSelectedChildId } = useSelectedChild();
  const teacherNotes = useChildTeacherNotes(selectedChildId);
  const announcements = useAnnouncements();
  const bookPta = useBookPta(selectedChildId);
  const [formErr, setFormErr] = useState<string | null>(null);

  const form = useForm<BookPtaInput>({
    resolver: zodResolver(bookPtaSchema),
    defaultValues: { requestedSlot: '', agenda: '' },
  });

  const onBookPta = async (vals: BookPtaInput) => {
    setFormErr(null);
    if (!selectedChildId) {
      setFormErr('No linked student profile selected.');
      return;
    }
    try {
      await bookPta.mutateAsync(vals);
      toast({
        title: 'PTA Request Sent',
        description: 'Class Teacher will confirm your 1-on-1 slot shortly.',
        variant: 'success',
      });
      form.reset();
    } catch (err) {
      setFormErr(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Teacher Notes, Alerts & PTA Booking"
        subtitle="Direct structured reminders from your Class Teacher and 1-on-1 PTA appointment booking."
        actions={
          <ChildSwitcher
            childrenList={childrenList}
            selectedId={selectedChildId}
            onSelect={setSelectedChildId}
          />
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Book 1-on-1 PTA Slot" action={<CalendarCheck2 className="h-4 w-4 text-teal-700" />} />
          <CardContent>
            <form onSubmit={form.handleSubmit(onBookPta)} className="space-y-3" noValidate>
              {formErr ? <AlertBanner variant="error" message={formErr} /> : null}
              <FieldWrapper
                label="Preferred Date & Time"
                required
                error={form.formState.errors.requestedSlot?.message}
              >
                <Input type="datetime-local" {...form.register('requestedSlot')} />
              </FieldWrapper>
              <FieldWrapper
                label="Discussion Agenda"
                required
                error={form.formState.errors.agenda?.message}
              >
                <Textarea
                  placeholder="Discuss quarterly Maths progress and homework schedule..."
                  {...form.register('agenda')}
                />
              </FieldWrapper>
              <Button type="submit" className="w-full" isLoading={bookPta.isPending}>
                Request PTA Appointment
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader
              title="Direct Class Teacher Notes"
              description="Local adapter (TODO: wire GET /api/v1/parent/children/:studentId/notes)."
              action={<MessageSquare className="h-4 w-4 text-teal-700" />}
            />
            <CardContent className="divide-y divide-slate-100 p-0">
              {(teacherNotes.data ?? []).map((n) => (
                <div key={n.id} className="px-5 py-3.5">
                  <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {n.senderName} • {formatDateTime(n.sentAt)}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="School Announcements" action={<Bell className="h-4 w-4 text-teal-700" />} />
            <CardContent className="divide-y divide-slate-100 p-0">
              {(announcements.data ?? []).slice(0, 5).map((a) => (
                <div key={a.id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                    <Badge tone="teal">{a.category}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{a.body}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
