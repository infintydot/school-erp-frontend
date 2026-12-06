import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Megaphone } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { formatDateTime } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { useAnnouncements, useCreateAnnouncement } from '../hooks/useSchoolAdmin';
import {
  createAnnouncementSchema,
  type CreateAnnouncementInput,
} from '../schemas/schoolAdminSchemas';

export function AnnouncementsPage() {
  const { toast } = useToast();
  const announcements = useAnnouncements();
  const createAnnouncement = useCreateAnnouncement();
  const [formErr, setFormErr] = useState<string | null>(null);

  const form = useForm<CreateAnnouncementInput>({
    resolver: zodResolver(createAnnouncementSchema),
    defaultValues: { title: '', body: '', category: 'general', targetAudience: 'all' },
  });

  const onSubmit = async (vals: CreateAnnouncementInput) => {
    setFormErr(null);
    try {
      await createAnnouncement.mutateAsync(vals);
      toast({
        title: 'Announcement Published',
        description: `Sent to ${vals.targetAudience}.`,
        variant: 'success',
      });
      form.reset({ title: '', body: '', category: 'general', targetAudience: 'all' });
    } catch (err) {
      setFormErr(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="School Announcements & Circulars"
        subtitle="Publish holidays, exam schedules, and circulars to Teachers, Students, or Parents."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Publish Circular" />
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
              {formErr ? <AlertBanner variant="error" message={formErr} /> : null}
              <FieldWrapper label="Title" required error={form.formState.errors.title?.message}>
                <Input placeholder="Quarterly Exam Schedule" {...form.register('title')} />
              </FieldWrapper>
              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper label="Category" required>
                  <SelectInput {...form.register('category')}>
                    <option value="general">General</option>
                    <option value="exam">Exam</option>
                    <option value="holiday">Holiday</option>
                    <option value="event">Event</option>
                    <option value="urgent">Urgent</option>
                  </SelectInput>
                </FieldWrapper>
                <FieldWrapper label="Target Audience" required>
                  <SelectInput {...form.register('targetAudience')}>
                    <option value="all">All</option>
                    <option value="teachers">Teachers</option>
                    <option value="students">Students</option>
                    <option value="parents">Parents</option>
                  </SelectInput>
                </FieldWrapper>
              </div>
              <FieldWrapper label="Circular Body" required error={form.formState.errors.body?.message}>
                <Textarea placeholder="Exams start Monday at 9:00 AM..." {...form.register('body')} />
              </FieldWrapper>
              <Button type="submit" className="w-full" isLoading={createAnnouncement.isPending}>
                <Megaphone className="h-4 w-4" /> Publish Push Alert
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader title="Published Circulars" />
          <CardContent className="divide-y divide-slate-100 p-0">
            {(announcements.data ?? []).map((a) => (
              <div key={a.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                  <div className="flex gap-1.5">
                    <Badge tone="indigo">{a.category}</Badge>
                    <Badge tone="teal">{a.targetAudience}</Badge>
                  </div>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{a.body}</p>
                <p className="mt-1.5 text-[11px] text-slate-400">{formatDateTime(a.createdAt)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
