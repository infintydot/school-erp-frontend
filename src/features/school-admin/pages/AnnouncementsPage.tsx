import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Megaphone, Trash2 } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { formatDateShort, formatDateTime } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { canDeleteImportant } from '@/shared/types/auth';
import {
  useAnnouncements,
  useClasses,
  useCreateAnnouncement,
  useDeleteAnnouncement,
} from '../hooks/useSchoolAdmin';
import {
  createAnnouncementSchema,
  type CreateAnnouncementInput,
} from '../schemas/schoolAdminSchemas';
import type { AnnouncementItem } from '../types/schoolAdminTypes';

const AUDIENCE_LABELS: Record<AnnouncementItem['targetAudience'], string> = {
  all: 'Everyone (All)',
  teachers: 'Teachers Only',
  staff: 'All Staff',
  students: 'Students Only',
  parents: 'Parents Only',
  drivers: 'Van Drivers Only',
};

export function AnnouncementsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const canDelete = canDeleteImportant(user, 'announcements');

  const announcements = useAnnouncements();
  const classes = useClasses();
  const createAnnouncement = useCreateAnnouncement();
  const deleteAnnouncement = useDeleteAnnouncement();

  const [formErr, setFormErr] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [audienceFilter, setAudienceFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AnnouncementItem | null>(null);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  const classLabelById = useMemo(
    () => new Map((classes.data ?? []).map((c) => [c.id, `Grade ${c.gradeName}-${c.section}`])),
    [classes.data],
  );

  const form = useForm<CreateAnnouncementInput>({
    resolver: zodResolver(createAnnouncementSchema),
    defaultValues: {
      title: '',
      body: '',
      category: 'general',
      targetAudience: 'all',
      targetClassId: '',
      expiresAt: '',
    },
  });

  const onSubmit = async (vals: CreateAnnouncementInput) => {
    setFormErr(null);
    setSavedNotice(null);
    try {
      await createAnnouncement.mutateAsync(vals);
      const msg = `Announcement "${vals.title}" published to ${AUDIENCE_LABELS[vals.targetAudience]}.`;
      setSavedNotice(msg);
      toast({ title: 'Saved successfully', description: msg, variant: 'success' });
      form.reset({
        title: '',
        body: '',
        category: 'general',
        targetAudience: 'all',
        targetClassId: '',
        expiresAt: '',
      });
    } catch (err) {
      setFormErr(applyApiErrorsToForm(err, form.setError));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteErr(null);
    try {
      await deleteAnnouncement.mutateAsync(deleteTarget.id);
      toast({
        title: 'Deleted successfully',
        description: `Removed circular "${deleteTarget.title}".`,
        variant: 'success',
      });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteErr(getSafeErrorMessage(err));
    }
  };

  const filtered = (announcements.data ?? []).filter((a) => {
    if (audienceFilter && a.targetAudience !== audienceFilter) return false;
    if (categoryFilter && a.category !== categoryFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Communications"
        title="School Announcements & Circulars"
        subtitle="Publish holidays, exam schedules, urgent alerts, and targeted circulars to Everyone, Teachers, Staff, Students, Parents, or Van Drivers."
      />

      {savedNotice ? (
        <AlertBanner variant="success" title="Saved successfully" message={savedNotice} />
      ) : null}

      {announcements.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(announcements.error)} />
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title="Publish Circular"
            description="Targeted circulars appear immediately on matching user portals and auto-hide after their expiry date."
          />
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
                    <option value="all">Everyone (All)</option>
                    <option value="teachers">Teachers</option>
                    <option value="staff">All Staff</option>
                    <option value="students">Students</option>
                    <option value="parents">Parents</option>
                    <option value="drivers">Van Drivers</option>
                  </SelectInput>
                </FieldWrapper>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper label="Target Class (Optional)">
                  <SelectInput {...form.register('targetClassId')}>
                    <option value="">All Classes</option>
                    {(classes.data ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        Grade {c.gradeName}-{c.section}
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>
                <FieldWrapper label="Expires On (Optional)">
                  <Input type="date" {...form.register('expiresAt')} />
                </FieldWrapper>
              </div>
              <FieldWrapper label="Circular Body" required error={form.formState.errors.body?.message}>
                <Textarea rows={4} placeholder="Exams start Monday at 9:00 AM..." {...form.register('body')} />
              </FieldWrapper>
              <Button type="submit" className="w-full" isLoading={createAnnouncement.isPending}>
                <Megaphone className="h-4 w-4" /> Publish Announcement
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title={`Published Circulars (${filtered.length})`}
            action={
              <div className="flex flex-wrap gap-2">
                <SelectInput
                  value={audienceFilter}
                  onChange={(e) => setAudienceFilter(e.target.value)}
                  className="w-36"
                >
                  <option value="">All Audiences</option>
                  <option value="all">Everyone</option>
                  <option value="teachers">Teachers</option>
                  <option value="staff">All Staff</option>
                  <option value="students">Students</option>
                  <option value="parents">Parents</option>
                  <option value="drivers">Van Drivers</option>
                </SelectInput>
                <SelectInput
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-32"
                >
                  <option value="">All Types</option>
                  <option value="general">General</option>
                  <option value="exam">Exam</option>
                  <option value="holiday">Holiday</option>
                  <option value="event">Event</option>
                  <option value="urgent">Urgent</option>
                </SelectInput>
              </div>
            }
          />
          <CardContent className="p-0">
            {announcements.isLoading ? (
              <div className="space-y-3 p-5">
                <SkeletonBlock className="h-20" />
                <SkeletonBlock className="h-20" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  icon={<Megaphone className="h-5 w-5" />}
                  title="No announcements found"
                  description="Publish your first school circular on the left or clear your filters."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filtered.map((a) => (
                  <div key={a.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={a.category === 'urgent' ? 'rose' : 'indigo'}>{a.category}</Badge>
                        <Badge tone="teal">{AUDIENCE_LABELS[a.targetAudience] ?? a.targetAudience}</Badge>
                        {a.targetClassId ? (
                          <Badge tone="amber">
                            {classLabelById.get(a.targetClassId) ?? 'Specific Class'}
                          </Badge>
                        ) : null}
                        {canDelete ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Delete ${a.title}`}
                            onClick={() => {
                              setDeleteErr(null);
                              setDeleteTarget(a);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                          </Button>
                        ) : null}
                      </div>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-600">
                      {a.body}
                    </p>
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      Published {formatDateTime(a.createdAt)}
                      {a.expiresAt ? ` • Expires ${formatDateShort(a.expiresAt)}` : ''}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Announcement"
        itemName={deleteTarget?.title ?? ''}
        error={deleteErr}
        isLoading={deleteAnnouncement.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
