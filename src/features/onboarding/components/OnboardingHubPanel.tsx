import { useState } from 'react';
import { Plus } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import { useToast } from '@/app/providers/ToastContext';
import { useClasses } from '@/features/school-admin/hooks/useSchoolAdmin';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { formatDateShort, formatDateTime } from '@/shared/lib/formatters';
import {
  canDeleteImportant,
  getRoleLabel,
  rolesUserMayGive,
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
  const [targetType, setTargetType] = useState<'staff' | 'student'>('student');
  const [creating, setCreating] = useState(false);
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
      (effectiveType === 'staff' ? 'Staff registration' : 'Student registration');

    try {
      await createInvite.mutateAsync({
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
      setCreating(false);
      toast({ title: 'Link ready to share', variant: 'success' });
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
        title: decision === 'approved' ? 'Approved. They can sign in now.' : 'Request rejected',
        variant: decision === 'approved' ? 'success' : 'info',
      });
    } catch (err) {
      toast({
        title: 'Could not save this',
        description: getSafeErrorMessage(err),
        variant: 'error',
      });
    }
  };

  const handleRevoke = async (inviteId: string) => {
    try {
      await revokeInvite.mutateAsync(inviteId);
      toast({ title: 'Link switched off', variant: 'success' });
    } catch (err) {
      toast({ title: 'Could not switch off the link', description: getSafeErrorMessage(err), variant: 'error' });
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
        title: `${res.approvedIds.length} approved${res.failed.length > 0 ? `, ${res.failed.length} could not be approved` : ''}`,
        variant: res.failed.length > 0 ? 'warning' : 'success',
      });
    } catch (err) {
      toast({ title: 'Could not approve them', description: getSafeErrorMessage(err), variant: 'error' });
    }
  };

  return (
    <div className="grid items-start gap-6 text-sm lg:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
      <Card className="min-w-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
          <h2 className="flex-1 text-base font-semibold">Join requests</h2>
          <div className="w-36">
            <SelectInput aria-label="Show" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as OnboardingRequestStatus)}>
              <option value="pending">Waiting</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </SelectInput>
          </div>
          {statusFilter === 'pending' && pendingIds.length > 1 ? (
            <Button variant="outline" onClick={() => void handleBulkApprove()} isLoading={bulkApprove.isPending}>
              Approve all {pendingIds.length}
            </Button>
          ) : null}
        </div>
        {requestsQuery.error ? (
          <div className="p-5 pt-0">
            <AlertBanner variant="error" message={getSafeErrorMessage(requestsQuery.error)} />
          </div>
        ) : requestsQuery.isLoading ? (
          <SkeletonBlock className="m-5 mt-0 h-40" />
        ) : (requestsQuery.data ?? []).length === 0 ? (
          <p className="border-t border-hairline px-6 py-8 text-slate-600">
            {statusFilter === 'pending' ? 'No requests are waiting. Share a link, and people who fill it in show here.' : `No ${statusFilter} requests.`}
          </p>
        ) : null}
        {(requestsQuery.data ?? []).map((req) => {
          const p = req.payload;
          const busy = reviewRequest.isPending && reviewRequest.variables?.requestId === req.id;
          return (
            <article key={req.id} className="flex flex-col gap-3 border-t border-hairline px-5 py-4 sm:px-6">
              <div>
                <strong className="text-base font-semibold">{req.applicantName}</strong>
                <p className="text-slate-600">
                  {req.targetType === 'staff' ? String(p.designation ?? 'Teacher') : 'Student'}
                  {req.className ? `, ${req.className}` : ''}
                  {req.targetType === 'staff' && p.teachingSubject ? `, ${String(p.teachingSubject)}` : ''}
                </p>
              </div>
              <p className="break-words text-slate-700">
                {req.targetType === 'staff'
                  ? String(p.email ?? req.applicantEmail ?? '')
                  : `Parent ${String(p.parentName ?? 'not given')}, ${String(p.parentPhone ?? 'no phone')}${(p.parentEmail ?? req.applicantEmail) ? `, ${String(p.parentEmail ?? req.applicantEmail)}` : ''}`}
                <span className="block text-[13px] text-slate-600">Sent {formatDateTime(req.createdAt)}</span>
              </p>
              {req.status === 'pending' ? (
                <div className="flex flex-wrap gap-2">
                  {req.targetType === 'staff' && !req.classId ? (
                    <div className="w-full sm:w-52">
                      <SelectInput
                        aria-label={`Class for ${req.applicantName}`}
                        className="h-11"
                        value={assignClassByReqId[req.id] ?? ''}
                        onChange={(e) => setAssignClassByReqId((prev) => ({ ...prev, [req.id]: e.target.value }))}
                      >
                        <option value="">Choose class later</option>
                        {(classes.data ?? []).map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.gradeName}-{c.section}
                          </option>
                        ))}
                      </SelectInput>
                    </div>
                  ) : null}
                  <Button
                    size="lg"
                    isLoading={busy}
                    aria-label={`Approve ${req.applicantName}`}
                    onClick={() => void handleReview(req.id, 'approved', assignClassByReqId[req.id] || undefined)}
                  >
                    Approve
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="text-slate-700"
                    disabled={busy}
                    aria-label={`Reject ${req.applicantName}`}
                    onClick={() => void handleReview(req.id, 'rejected')}
                  >
                    Reject
                  </Button>
                </div>
              ) : null}
            </article>
          );
        })}
      </Card>

      <Card className="min-w-0 px-5 pt-4 pb-5 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Links to share</h2>
          <Button variant="outline" onClick={() => setCreating(true)}>
            <Plus className="size-4" /> New link
          </Button>
        </div>
        <p className="mt-1 text-slate-600">People fill in their own details. You approve them here.</p>
        {invitesQuery.isLoading ? <SkeletonBlock className="mt-3 h-24" /> : null}
        {(invitesQuery.data ?? []).map((inv) => {
          const url = buildShareUrl(inv.code);
          const message = `Please complete your ${inv.targetType === 'staff' ? 'staff' : 'student and parent'} registration for ${inv.label} with this school link:\n${url}`;
          return (
            <article key={inv.id} className="mt-4 border-t border-hairline pt-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <strong className="font-semibold">{inv.label}</strong>
                  <p className="text-slate-600">
                    {inv.targetType === 'staff' ? 'Staff' : 'Students'}
                    {inv.className ? `, ${inv.className}` : ''}, used {inv.usedCount}
                    {inv.maxUses ? ` of ${inv.maxUses}` : ''} {inv.usedCount === 1 && !inv.maxUses ? 'time' : 'times'}
                  </p>
                  <p className="text-slate-600">{inv.isActive ? (inv.expiresAt ? `Works until ${formatDateShort(inv.expiresAt)}` : 'No end date') : 'Switched off'}</p>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {inv.isActive ? (
                  <>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(message)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center rounded-[10px] bg-brand-700 px-4 font-semibold text-white hover:bg-brand-800"
                    >
                      Share on WhatsApp
                    </a>
                    <Button variant="outline" onClick={() => void copyText(inv.id, url, 'Link copied')}>
                      {copiedId === inv.id ? 'Copied' : 'Copy link'}
                    </Button>
                    <Button variant="ghost" disabled={revokeInvite.isPending} onClick={() => void handleRevoke(inv.id)}>
                      Switch off
                    </Button>
                  </>
                ) : null}
                {canDeleteInvites ? (
                  <Button
                    variant="ghost"
                    className="text-rose-600"
                    aria-label={`Delete ${inv.label}`}
                    onClick={async () => {
                      try {
                        await deleteInvite.mutateAsync(inv.id);
                        toast({ title: 'Link deleted', variant: 'success' });
                      } catch (err) {
                        toast({ title: 'Could not delete the link', description: getSafeErrorMessage(err), variant: 'error' });
                      }
                    }}
                  >
                    Delete
                  </Button>
                ) : null}
              </div>
            </article>
          );
        })}
      </Card>

      <Modal open={creating} onOpenChange={setCreating} title="New link to share">
          <form onSubmit={handleCreateInvite} className="space-y-3">
            {inviteErr ? <AlertBanner variant="error" message={inviteErr} /> : null}
            {mode === 'admin' ? (
              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper label="For" required>
                  <SelectInput
                    value={targetType}
                    onChange={(e) => setTargetType(e.target.value as 'staff' | 'student')}
                  >
                    <option value="student">Students and parents</option>
                    <option value="staff">Teachers and staff</option>
                  </SelectInput>
                </FieldWrapper>
                {targetType === 'staff' ? (
                  <FieldWrapper label="Role">
                    <SelectInput
                      value={defaultRole}
                      onChange={(e) => setDefaultRole(e.target.value as StaffRole)}
                    >
                      {rolesUserMayGive(user).map((role) => (
                        <option key={role} value={role}>
                          {getRoleLabel(role)}
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                ) : (
                  <FieldWrapper label="Class">
                    <SelectInput value={classId} onChange={(e) => setClassId(e.target.value)}>
                      <option value="">Any class</option>
                      {(classes.data ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.gradeName}-{c.section}
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                )}
              </div>
            ) : (
              <FieldWrapper label="Class">
                <SelectInput value={classId} onChange={(e) => setClassId(e.target.value)}>
                  <option value="">Choose later</option>
                  {(classes.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.gradeName}-{c.section}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
            )}

            {mode === 'admin' && targetType === 'staff' && defaultRole === 'CLASS_TEACHER' ? (
              <FieldWrapper label="Class teacher of">
                <SelectInput value={classId} onChange={(e) => setClassId(e.target.value)}>
                  <option value="">Choose later</option>
                  {(classes.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.gradeName}-{c.section}
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
            ) : null}

            <FieldWrapper label="Name of this link">
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={
                  targetType === 'staff' ? 'e.g. 2026 Faculty Onboarding' : 'e.g. Grade 10-A Parents'
                }
              />
            </FieldWrapper>

            <div className="grid grid-cols-2 gap-3">
              <FieldWrapper label="Works for (days)">
                <Input
                  type="number"
                  min={1}
                  max={90}
                  value={expiresInDays}
                  onChange={(e) => setExpiresInDays(Number(e.target.value) || 14)}
                />
              </FieldWrapper>
              <FieldWrapper label="Most people who can use it">
                <Input
                  type="number"
                  min={1}
                  placeholder="No limit"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                />
              </FieldWrapper>
            </div>

            <Button type="submit" className="w-full" isLoading={createInvite.isPending}>
              Create link
            </Button>
          </form>
      </Modal>
    </div>
  );
}
