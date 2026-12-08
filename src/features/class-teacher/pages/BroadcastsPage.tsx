import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { MessageSquare, Send } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { useClasses } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { formatDateTime } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { useBroadcastHistory, useSendBroadcast } from '../hooks/useClassTeacher';
import { parentBroadcastSchema, type ParentBroadcastInput } from '../schemas/classTeacherSchemas';

export function BroadcastsPage() {
  const { toast } = useToast();
  const classes = useClasses();
  const sendBroadcast = useSendBroadcast();
  const [formErr, setFormErr] = useState<string | null>(null);

  const form = useForm<ParentBroadcastInput>({
    resolver: zodResolver(parentBroadcastSchema),
    defaultValues: {
      classId: '',
      category: 'material_bring',
      title: '',
      message: '',
    },
  });

  const watchedClassId = form.watch('classId');
  const activeClassId = watchedClassId || classes.data?.[0]?.id || null;
  const history = useBroadcastHistory(activeClassId);

  useEffect(() => {
    if (!form.getValues('classId') && classes.data?.[0]?.id) {
      form.setValue('classId', classes.data[0].id);
    }
  }, [classes.data, form]);

  const onSubmit = async (vals: ParentBroadcastInput) => {
    setFormErr(null);
    try {
      await sendBroadcast.mutateAsync(vals);
      toast({
        title: 'Broadcast Sent',
        description: 'Structured alert delivered to class parents.',
        variant: 'success',
      });
      form.reset({ ...vals, title: '', message: '' });
    } catch (err) {
      setFormErr(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Structured Parent Broadcasts"
        subtitle="Send clear classroom reminders (e.g. 'Bring Science record note tomorrow') without 24/7 unstructured chat."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="New Class Broadcast" action={<MessageSquare className="h-4 w-4 text-teal-700" />} />
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
              {formErr ? <AlertBanner variant="error" message={formErr} /> : null}
              <FieldWrapper label="Class" required error={form.formState.errors.classId?.message}>
                <SelectInput {...form.register('classId')}>
                  <option value="">Select class</option>
                  {(classes.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      Grade {c.gradeName}-{c.section}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper label="Alert Category" required>
                <SelectInput {...form.register('category')}>
                  <option value="material_bring">Bring Book / Record Note</option>
                  <option value="test_alert">Tomorrow Test Prep</option>
                  <option value="homework_reminder">Homework Reminder</option>
                  <option value="general">General Note</option>
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper label="Title" required error={form.formState.errors.title?.message}>
                <Input placeholder="Bring Science Record Note" {...form.register('title')} />
              </FieldWrapper>
              <FieldWrapper label="Message" required error={form.formState.errors.message?.message}>
                <Textarea placeholder="Please ensure students carry their signed record notebook tomorrow..." {...form.register('message')} />
              </FieldWrapper>
              <Button type="submit" className="w-full" isLoading={sendBroadcast.isPending}>
                <Send className="h-4 w-4" /> Send Broadcast Alert
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title="Sent Broadcasts"
            description="Persisted broadcast history for the selected class."
          />
          <CardContent className="divide-y divide-slate-100 p-0">
            {(history.data ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No broadcasts sent in this session.</p>
            ) : (
              (history.data ?? []).map((b) => (
                <div key={b.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900">{b.title}</p>
                    <Badge tone="teal">{b.category.replace('_', ' ')}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{b.message}</p>
                  <p className="mt-1 text-[11px] text-slate-400">{formatDateTime(b.sentAt)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
