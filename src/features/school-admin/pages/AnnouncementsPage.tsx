import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { Chip, Choice, EmptyLine, ListFoot, Panel, RemoveButton, RemoveDialog, Split } from '@/shared/components/ui/Kit';
import { formatDateShort, formatDateTime } from '@/shared/lib/formatters';
import { classLabel, plainLabel, plural } from '@/shared/lib/labels';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { canDeleteImportant } from '@/shared/types/auth';
import { useAnnouncements, useClasses, useCreateAnnouncement, useDeleteAnnouncement } from '../hooks/useSchoolAdmin';
import { createAnnouncementSchema, type CreateAnnouncementInput } from '../schemas/schoolAdminSchemas';
import type { AnnouncementItem } from '../types/schoolAdminTypes';

const AUDIENCES = [
  { value: 'all', label: 'Everyone' },
  { value: 'parents', label: 'Parents' },
  { value: 'students', label: 'Students' },
  { value: 'teachers', label: 'Teachers' },
  { value: 'staff', label: 'All staff' },
  { value: 'drivers', label: 'Drivers' },
] as const;
const CATEGORIES = ['general', 'event', 'exam', 'holiday', 'urgent'] as const;
const EMPTY: CreateAnnouncementInput = { title: '', body: '', category: 'general', targetAudience: 'all', targetClassId: '', expiresAt: '' };
const FIRST = 6;

export function AnnouncementsPage() {
  const { user } = useAuth();
  const canDelete = canDeleteImportant(user, 'announcements');
  const announcements = useAnnouncements();
  const classes = useClasses();
  const remove = useDeleteAnnouncement();
  const [audience, setAudience] = useState('');
  const [category, setCategory] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [deleting, setDeleting] = useState<AnnouncementItem | null>(null);

  const sent = (announcements.data ?? []).filter((a) => (!audience || a.targetAudience === audience) && (!category || a.category === category));
  const shown = showAll ? sent : sent.slice(0, FIRST);
  const who = (a: AnnouncementItem) => {
    const c = classes.data?.find((item) => item.id === a.targetClassId);
    return `${AUDIENCES.find((x) => x.value === a.targetAudience)?.label ?? plainLabel(a.targetAudience)}${c ? `, ${classLabel(c)}` : ''}`;
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Announcements" />
      <Split className="lg:grid-cols-[minmax(0,1.4fr)_minmax(340px,1fr)]">
        <NewAnnouncement />
        <Panel
          flush
          title="Sent"
          action={
            <>
              <div className="w-32">
                <SelectInput aria-label="Sent to" value={audience} onChange={(e) => setAudience(e.target.value)}>
                  <option value="">To anyone</option>
                  {AUDIENCES.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </SelectInput>
              </div>
              <div className="w-28">
                <SelectInput aria-label="Type" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">Any type</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {plainLabel(c)}
                    </option>
                  ))}
                </SelectInput>
              </div>
            </>
          }
        >
          {announcements.error ? (
            <div className="p-5">
              <AlertBanner variant="error" message={getSafeErrorMessage(announcements.error)} />
            </div>
          ) : announcements.isLoading ? (
            <SkeletonBlock className="m-5 h-48" />
          ) : sent.length === 0 ? (
            <EmptyLine>{audience || category ? 'Nothing matches this choice.' : 'Nothing sent yet.'}</EmptyLine>
          ) : (
            <>
              {shown.map((a) => (
                <article key={a.id} className="border-t border-hairline px-5 py-3.5 sm:px-6">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-sans text-sm font-semibold">{a.title}</h3>
                    <Chip tone={a.category === 'urgent' ? 'amber' : a.category === 'holiday' ? 'blue' : 'grey'}>{plainLabel(a.category)}</Chip>
                  </div>
                  <p className="mt-1 break-words whitespace-pre-wrap text-slate-700">{a.body}</p>
                  <div className="flex items-center justify-between gap-3 text-[13px] text-slate-600">
                    <p>
                      {who(a)}. {formatDateTime(a.createdAt)}
                      {a.expiresAt ? `, shows until ${formatDateShort(a.expiresAt)}` : ''}
                    </p>
                    {canDelete ? <RemoveButton label={`Delete ${a.title}`} onClick={() => setDeleting(a)} /> : null}
                  </div>
                </article>
              ))}
              <ListFoot
                action={
                  !showAll && sent.length > FIRST ? (
                    <Button variant="outline" onClick={() => setShowAll(true)}>
                      Show all
                    </Button>
                  ) : undefined
                }
              >
                {shown.length < sent.length ? `${shown.length} of ${sent.length}` : plural(sent.length, 'announcement')}
              </ListFoot>
            </>
          )}
        </Panel>
      </Split>
      {deleting ? (
        <RemoveDialog title="Delete announcement" name={deleting.title} onClose={() => setDeleting(null)} onRemove={() => remove.mutateAsync(deleting.id)} />
      ) : null}
    </div>
  );
}

function NewAnnouncement() {
  const { toast } = useToast();
  const classes = useClasses();
  const create = useCreateAnnouncement();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<CreateAnnouncementInput>({ resolver: zodResolver(createAnnouncementSchema), defaultValues: EMPTY });
  const { errors } = form.formState;
  const audience = useWatch({ control: form.control, name: 'targetAudience' });
  const classId = useWatch({ control: form.control, name: 'targetClassId' });
  const chosen = classes.data?.find((c) => c.id === classId);
  const who = AUDIENCES.find((a) => a.value === audience)!.label.toLowerCase();

  const save = async (values: CreateAnnouncementInput) => {
    setError(null);
    try {
      await create.mutateAsync(values);
      toast({ title: `Sent to ${who}`, variant: 'success' });
      form.reset(EMPTY);
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <Panel title="New announcement">
      <form onSubmit={form.handleSubmit(save)} className="space-y-4" noValidate>
        <div>
          <p className="mb-1.5 text-[13px] font-semibold">Who is it for?</p>
          <Choice label="Who is it for?" options={AUDIENCES} value={audience} onChange={(value) => form.setValue('targetAudience', value)} />
        </div>
        <div className="max-w-64">
          <FieldWrapper label="Class" htmlFor="an-class">
            <SelectInput id="an-class" {...form.register('targetClassId')}>
              <option value="">All classes</option>
              {(classes.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {classLabel(c)}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
        </div>
        <FieldWrapper label="Title" htmlFor="an-title" required error={errors.title?.message}>
          <Input id="an-title" className="h-11" hasError={Boolean(errors.title)} {...form.register('title')} />
        </FieldWrapper>
        <FieldWrapper label="Message" htmlFor="an-body" required error={errors.body ? 'Write a message of at least 5 letters' : undefined}>
          <Textarea id="an-body" rows={5} hasError={Boolean(errors.body)} {...form.register('body')} />
        </FieldWrapper>
        <div className="grid grid-cols-2 gap-3">
          <FieldWrapper label="Type" htmlFor="an-type">
            <SelectInput id="an-type" {...form.register('category')}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {plainLabel(c)}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
          <FieldWrapper label="Stop showing after" htmlFor="an-until">
            <Input id="an-until" type="date" {...form.register('expiresAt')} />
          </FieldWrapper>
        </div>
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <Button type="submit" size="lg" isLoading={create.isPending}>
          <Send className="size-4" /> Send to {who}
          {chosen ? ` in ${classLabel(chosen)}` : ''}
        </Button>
      </form>
    </Panel>
  );
}
