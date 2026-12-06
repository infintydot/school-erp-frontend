import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Megaphone, ShieldCheck } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { formatDateTime } from '@/shared/lib/formatters';
import {
  useAuditLogs,
  useCreateMaintenanceNotice,
  useMaintenanceNotices,
  useSystemReadiness,
} from '../hooks/useSuperAdmin';
import {
  maintenanceNoticeSchema,
  type MaintenanceNoticeInput,
} from '../schemas/superAdminSchemas';

export function AuditSecurityPage() {
  const { toast } = useToast();
  const auditQuery = useAuditLogs();
  const readinessQuery = useSystemReadiness();
  const noticesQuery = useMaintenanceNotices();
  const createNotice = useCreateMaintenanceNotice();
  const [noticeError, setNoticeError] = useState<string | null>(null);

  const form = useForm<MaintenanceNoticeInput>({
    resolver: zodResolver(maintenanceNoticeSchema),
    defaultValues: { title: '', message: '', severity: 'info' },
  });

  const onCreateNotice = async (values: MaintenanceNoticeInput) => {
    setNoticeError(null);
    try {
      await createNotice.mutateAsync(values);
      form.reset();
      toast({
        title: 'Maintenance Notice Posted',
        description: 'Broadcast queued via local adapter (pending backend endpoint).',
        variant: 'success',
      });
    } catch (err) {
      setNoticeError(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Global Security & Audit Logs"
        subtitle="Cross-tenant suspicious API hits, rate-limit posture, and global maintenance notices."
        badge={
          <Badge tone={readinessQuery.data?.database?.ok ? 'emerald' : 'amber'}>
            DB {readinessQuery.data?.database?.ok ? 'Ready' : 'Checking'}
          </Badge>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Cross-Tenant Audit Trail"
            description="Live security events from /api/v1/super-admin/audit-logs."
            action={<ShieldCheck className="h-4 w-4 text-teal-700" />}
          />
          <CardContent className="p-0">
            {auditQuery.isLoading ? (
              <div className="space-y-3 p-5">
                <SkeletonBlock className="h-12" />
                <SkeletonBlock className="h-12" />
              </div>
            ) : auditQuery.error ? (
              <div className="p-5">
                <AlertBanner variant="error" message={getSafeErrorMessage(auditQuery.error)} />
              </div>
            ) : (auditQuery.data ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No audit entries available.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {(auditQuery.data ?? []).map((log) => (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{log.action}</p>
                      <p className="text-xs text-slate-500">
                        {log.actorEmail ?? 'System'} • {log.tenantSlug ?? 'platform'} •{' '}
                        {formatDateTime(log.createdAt)}
                      </p>
                    </div>
                    <Badge
                      tone={
                        log.severity === 'critical'
                          ? 'rose'
                          : log.severity === 'warning'
                            ? 'amber'
                            : 'slate'
                      }
                    >
                      {log.severity ?? 'info'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Platform Maintenance Notices"
            description="Local adapter (TODO: wire backend global notice endpoint)."
            action={<Megaphone className="h-4 w-4 text-teal-700" />}
          />
          <CardContent className="space-y-4">
            <form onSubmit={form.handleSubmit(onCreateNotice)} className="space-y-3" noValidate>
              {noticeError ? <AlertBanner variant="error" message={noticeError} /> : null}
              <FieldWrapper
                label="Notice Title"
                required
                error={form.formState.errors.title?.message}
              >
                <Input
                  placeholder="Scheduled Upgrade Window"
                  hasError={Boolean(form.formState.errors.title)}
                  {...form.register('title')}
                />
              </FieldWrapper>
              <FieldWrapper label="Severity" required>
                <SelectInput {...form.register('severity')}>
                  <option value="info">Info</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="critical">Critical</option>
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper
                label="Message"
                required
                error={form.formState.errors.message?.message}
              >
                <Textarea
                  placeholder="Details sent across all school workspaces..."
                  hasError={Boolean(form.formState.errors.message)}
                  {...form.register('message')}
                />
              </FieldWrapper>
              <Button type="submit" className="w-full" isLoading={createNotice.isPending}>
                Publish Global Notice
              </Button>
            </form>

            <div className="space-y-2 border-t border-slate-100 pt-4">
              {(noticesQuery.data ?? []).map((n) => (
                <div key={n.id} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                    <Badge tone={n.severity === 'critical' ? 'rose' : 'teal'}>{n.severity}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
