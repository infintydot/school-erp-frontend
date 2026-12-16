import { useState } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  Link2,
  Plus,
  Share2,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import { useToast } from '@/app/providers/ToastContext';
import { useClasses } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { formatDateShort, formatDateTime } from '@/shared/lib/formatters';
import {
  STAFF_ROLES,
  canDeleteImportant,
  getRoleLabel,
  type StaffRole,
} from '@/shared/types/auth';
import {
  useBulkApproveRequests,
  useCreateInvite,
  useDeleteInvite,
  useOnboardingInvites,
  useOnboardingRequests,
  useReviewOnboardingRequest,
  useRevokeInvite,
} from '../hooks/useOnboarding';
import type { OnboardingRequestStatus } from '../types/onboardingTypes';

export function OnboardingHubPanel({
  mode,
}: {
  mode: 'admin' | 'class-teacher';
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const { tenantSlug, isSubdomainFixed } = useTenant();
  const classes = useClasses();
  const canDeleteInvites = canDeleteImportant(user, 'directory', 'teachers');

  const [statusFilter, setStatusFilter] = useState<OnboardingRequestStatus>('pending');
  const [targetType, setTargetType] = useState<'staff' | 'student'>(
    mode === 'class-teacher' ? 'student' : 'student',
  );
  const [label, setLabel] = useState('');
  const [classId, setClassId] = useState('');
  const [defaultRole, setDefaultRole] = useState<StaffRole>('SUBJECT_TEACHER');
  const [maxUses, setMaxUses] = useState('');
  const [expiresInDays, setExpiresInDays] = useState(14);
  const [inviteErr, setInviteErr] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [assignClassByReqId, setAssignClassByReqId] = useState<Record<string, string>>({});

  const invitesQuery = useOnboardingInvites();
  const requestsQuery = useOnboardingRequests({
    status: statusFilter,
    targetType: mode === 'class-teacher' ? 'student' : undefined,
  });

  const createInvite = useCreateInvite();
  const revokeInvite = useRevokeInvite();
  const deleteInvite = useDeleteInvite();
  const reviewRequest = useReviewOnboardingRequest();
  const bulkApprove = useBulkApproveRequests();

  const buildShareUrl = (code: string): string => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const qs = !isSubdomainFixed && tenantSlug ? `?tenant=${encodeURIComponent(tenantSlug)}` : '';
    return `${origin}/join/${encodeURIComponent(code)}${qs}`;
  };

  const copyText = async (id: string, text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast({ title: msg, variant: 'success' });
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast({ title: 'Copy failed', description: 'Copy the link manually.', variant: 'error' });
    }
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteErr(null);
    const effectiveType = mode === 'class-teacher' ? 'student' : targetType;
    const effectiveLabel =
      label.trim() ||
      (effectiveType === 'staff' ? 'Teaching Staff Self-Registration' : 'Student & Parent Registration');

    try {
      const created = await createInvite.mutateAsync({
        targetType: effectiveType,
        label: effectiveLabel,
        classId:
          (effectiveType === 'student' ||
            (effectiveType === 'staff' && defaultRole === 'CLASS_TEACHER')) &&
          classId
            ? classId
            : undefined,
        defaultRole: effectiveType === 'staff' ? defaultRole : undefined,
        maxUses: maxUses.trim() ? Number(maxUses) : undefined,
        expiresInDays,
      });
      setLabel('');
      setMaxUses('');
      toast({
        title: 'Invite Link Generated',
        description: `Code ${created.code} is live and ready to share.`,
        variant: 'success',
      });
    } catch (err) {
      setInviteErr(getSafeErrorMessage(err));
    }
  };

  const handleReview = async (
    requestId: string,
    decision: 'approved' | 'rejected',
    selectedClassId?: string,
  ) => {
    try {
      await reviewRequest.mutateAsync({
        requestId,
        payload: {
          decision,
          ...(decision === 'approved' && selectedClassId ? { classId: selectedClassId } : {}),
        },
      });
      toast({
        title: decision === 'approved' ? 'Registration Approved' : 'Registration Rejected',
        description:
          decision === 'approved'
            ? 'Account & profile provisioned immediately.'
            : 'Request marked as rejected.',
        variant: decision === 'approved' ? 'success' : 'info',
      });
    } catch (err) {
      toast({
        title: 'Action Failed',
        description: getSafeErrorMessage(err),
        variant: 'error',
      });
    }
  };

  const pendingIds = (requestsQuery.data ?? [])
    .filter((r) => r.status === 'pending')
    .map((r) => r.id);

  const handleBulkApprove = async () => {
    if (pendingIds.length === 0) return;
    try {
      const res = await bulkApprove.mutateAsync(pendingIds);
      toast({
        title: 'Bulk Approval Complete',
        description: `${res.approvedIds.length} approved${res.failed.length > 0 ? `, ${res.failed.length} failed` : ''}.`,
        variant: res.failed.length > 0 ? 'warning' : 'success',
      });
    } catch (err) {
      toast({ title: 'Bulk Approval Failed', description: getSafeErrorMessage(err), variant: 'error' });
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Shareable Invite Links */}
      <Card className="lg:col-span-5">
        <CardHeader
          title="Shareable Self-Join Links"
          description={
            mode === 'admin'
              ? 'Generate a link for Staff or a Class and share it on WhatsApp so they fill in their own details.'
              : 'Share a Class Join Link with parents so they register their child for your quick approval.'
          }
          action={<Link2 className="h-4 w-4 text-teal-700" />}
        />
        <CardContent className="space-y-5">
          <form onSubmit={handleCreateInvite} className="space-y-3">
            {inviteErr ? <AlertBanner variant="error" message={inviteErr} /> : null}
            {mode === 'admin' ? (
              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper label="Invite For" required>
                  <SelectInput
                    value={targetType}
                    onChange={(e) => setTargetType(e.target.value as 'staff' | 'student')}
                  >
                    <option value="student">Students &amp; Parents</option>
                    <option value="staff">Teachers &amp; Staff</option>
                  </SelectInput>
                </FieldWrapper>
                {targetType === 'staff' ? (
                  <FieldWrapper label="Default Role">
                    <SelectInput
                      value={defaultRole}
                      onChange={(e) => setDefaultRole(e.target.value as StaffRole)}
                    >
                      {STAFF_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {getRoleLabel(role)}
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                ) : (
                  <FieldWrapper label="Target Class (Optional)">
                    <SelectInput value={classId} onChange={(e) => setClassId(e.target.value)}>
                      <option value="">Any Class</option>
                      {(classes.data ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          Grade {c.gradeName}-{c.section}
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                )}
              </div>
            ) : (
              <FieldWrapper label="Target Class">
                <SelectInput value={classId} onChange={(e) => setClassId(e.target.value)}>
                  <option value="">Select class (optional)</option>
                  {(classes.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      Grade {c.gradeName}-{c.section}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
            )}

            {mode === 'admin' && targetType === 'staff' && defaultRole === 'CLASS_TEACHER' ? (
              <FieldWrapper label="Assign Class In-Charge (Optional)">
                <SelectInput value={classId} onChange={(e) => setClassId(e.target.value)}>
                  <option value="">Assign later in Academics / Mapping</option>
                  {(classes.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      Grade {c.gradeName}-{c.section}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
            ) : null}

            <FieldWrapper label="Link Label">
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={
                  targetType === 'staff' ? 'e.g. 2026 Faculty Onboarding' : 'e.g. Grade 10-A Parents'
                }
              />
            </FieldWrapper>

            <div className="grid grid-cols-2 gap-3">
              <FieldWrapper label="Expires (Days)">
                <Input
                  type="number"
                  min={1}
                  max={90}
                  value={expiresInDays}
                  onChange={(e) => setExpiresInDays(Number(e.target.value) || 14)}
                />
              </FieldWrapper>
              <FieldWrapper label="Max Uses (Optional)">
                <Input
                  type="number"
                  min={1}
                  placeholder="Unlimited"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                />
              </FieldWrapper>
            </div>

            <Button type="submit" className="w-full" isLoading={createInvite.isPending}>
              <Plus className="h-4 w-4" /> Generate Shareable Link
            </Button>
          </form>

          <div className="space-y-2.5 border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold text-slate-600">Generated Links</p>
            {invitesQuery.isLoading ? (
              <SkeletonBlock className="h-20" />
            ) : (invitesQuery.data ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">No invite links created yet.</p>
            ) : (
              (invitesQuery.data ?? []).map((inv) => {
                const url = buildShareUrl(inv.code);
                const whatsappMsg = `Please complete your ${inv.targetType === 'staff' ? 'Teacher' : 'Student & Parent'} registration for ${inv.label} using this official school link:\n${url}\nInvite Code: ${inv.code}`;
                return (
                  <div
                    key={inv.id}
                    className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900">{inv.label}</p>
                        <p className="font-mono text-[11px] text-teal-800">
                          {inv.code} {inv.className ? `• ${inv.className}` : ''}
                        </p>
                      </div>
                      <Badge tone={inv.isActive ? 'emerald' : 'slate'}>
                        {inv.isActive ? 'Active' : 'Revoked'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Used: {inv.usedCount}
                      {inv.maxUses ? ` / ${inv.maxUses}` : ''} • Expires:{' '}
                      {formatDateShort(inv.expiresAt)}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {inv.isActive ? (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void copyText(`url-${inv.id}`, url, 'Invite link copied!')}
                          >
                            {copiedId === `url-${inv.id}` ? (
                              <Check className="h-3 w-3 text-emerald-600" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            Copy Link
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              void copyText(`wa-${inv.id}`, whatsappMsg, 'WhatsApp message copied!')
                            }
                          >
                            <Share2 className="h-3 w-3" /> WhatsApp Text
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void revokeInvite.mutateAsync(inv.id)}
                          >
                            Revoke
                          </Button>
                        </>
                      ) : null}
                      {canDeleteInvites ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            try {
                              await deleteInvite.mutateAsync(inv.id);
                              toast({ title: 'Invite deleted', variant: 'success' });
                            } catch (err) {
                              toast({
                                title: 'Delete failed',
                                description: getSafeErrorMessage(err),
                                variant: 'error',
                              });
                            }
                          }}
                          aria-label="Delete invite"
                        >
                          <Trash2 className="h-3 w-3 text-rose-600" />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Right: Pending Approvals Queue */}
      <Card className="lg:col-span-7">
        <CardHeader
          title="Self-Registration Approval Queue"
          description="Verify incoming submissions and activate logins in one click."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <SelectInput
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as OnboardingRequestStatus)}
                className="w-32"
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </SelectInput>
              {statusFilter === 'pending' && pendingIds.length > 1 ? (
                <Button
                  size="sm"
                  onClick={() => void handleBulkApprove()}
                  isLoading={bulkApprove.isPending}
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Approve All ({pendingIds.length})
                </Button>
              ) : null}
            </div>
          }
        />
        <CardContent className="p-0">
          {requestsQuery.error ? (
            <div className="p-5">
              <AlertBanner variant="error" message={getSafeErrorMessage(requestsQuery.error)} />
            </div>
          ) : requestsQuery.isLoading ? (
            <div className="space-y-3 p-5">
              <SkeletonBlock className="h-16" />
              <SkeletonBlock className="h-16" />
            </div>
          ) : (requestsQuery.data ?? []).length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<UserCheck className="h-5 w-5" />}
                title={`No ${statusFilter} registrations`}
                description="Share an invite link on the left; incoming teacher and student submissions will appear here for 1-click verification."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {(requestsQuery.data ?? []).map((req) => {
                const p = req.payload;
                return (
                  <div
                    key={req.id}
                    className="flex flex-wrap items-start justify-between gap-3 px-5 py-4"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">{req.applicantName}</p>
                        <Badge tone={req.targetType === 'staff' ? 'indigo' : 'teal'}>
                          {req.targetType === 'staff' ? 'Staff' : 'Student'}
                        </Badge>
                        {req.className ? <Badge tone="slate">{req.className}</Badge> : null}
                        <Badge
                          tone={
                            req.status === 'approved'
                              ? 'emerald'
                              : req.status === 'rejected'
                                ? 'rose'
                                : 'amber'
                          }
                        >
                          {req.status}
                        </Badge>
                      </div>
                      {req.targetType === 'staff' ? (
                        <p className="text-xs text-slate-600">
                          {String(p.email ?? req.applicantEmail ?? '')} •{' '}
                          {String(p.designation ?? 'Teacher')}
                          {p.teachingSubject ? ` • Subject: ${String(p.teachingSubject)}` : ''}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-600">
                          Parent: {String(p.parentName ?? '—')} ({String(p.parentPhone ?? '—')}) •{' '}
                          {String(p.parentEmail ?? req.applicantEmail ?? '')}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400">
                        Submitted {formatDateTime(req.createdAt)}
                      </p>
                    </div>
                    {req.status === 'pending' ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {req.targetType === 'staff' && !req.classId ? (
                          <SelectInput
                            aria-label={`Assign class for ${req.applicantName}`}
                            value={assignClassByReqId[req.id] ?? ''}
                            onChange={(e) =>
                              setAssignClassByReqId((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            className="h-8 w-40 text-xs"
                          >
                            <option value="">Assign Class (Opt.)</option>
                            {(classes.data ?? []).map((c) => (
                              <option key={c.id} value={c.id}>
                                Grade {c.gradeName}-{c.section}
                              </option>
                            ))}
                          </SelectInput>
                        ) : null}
                        <Button
                          size="sm"
                          isLoading={reviewRequest.isPending}
                          onClick={() =>
                            void handleReview(
                              req.id,
                              'approved',
                              assignClassByReqId[req.id] || undefined,
                            )
                          }
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          isLoading={reviewRequest.isPending}
                          onClick={() => void handleReview(req.id, 'rejected')}
                        >
                          <X className="h-3.5 w-3.5 text-rose-600" />
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
