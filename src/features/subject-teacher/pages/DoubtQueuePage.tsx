import { useState } from 'react';
import { CheckCircle2, HelpCircle, MessageCircle } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Textarea } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { TabsList, TabsRoot, TabsTrigger } from '@/shared/components/ui/Primitives';
import { formatDateTime } from '@/shared/lib/formatters';
import { useResolveDoubt, useTeacherDoubts } from '../hooks/useSubjectTeacher';
import type { DoubtTicketItem } from '../types/subjectTeacherTypes';

export function DoubtQueuePage() {
  const { toast } = useToast();
  const doubts = useTeacherDoubts();
  const resolveDoubt = useResolveDoubt();

  const [filter, setFilter] = useState<'all' | 'pending' | 'resolved'>('pending');
  const [replyTarget, setReplyTarget] = useState<DoubtTicketItem | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyErr, setReplyErr] = useState<string | null>(null);

  const items = (doubts.data ?? []).filter((d) =>
    filter === 'all' ? true : d.status === filter,
  );

  const handleResolve = async () => {
    if (!replyTarget) return;
    if (replyText.trim().length < 5) {
      setReplyErr('Please enter a clear explanation (at least 5 characters) for the student.');
      return;
    }
    setReplyErr(null);
    try {
      await resolveDoubt.mutateAsync({ id: replyTarget.id, reply: replyText.trim() });
      toast({
        title: 'Doubt Marked Resolved',
        description: `Student ${replyTarget.studentName} will see your answer immediately.`,
        variant: 'success',
      });
      setReplyTarget(null);
      setReplyText('');
    } catch (err) {
      setReplyErr(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Doubt Ticketing Queue"
        subtitle="Answer subject doubts posted by students at your convenience and track Pending vs Resolved tickets."
      />

      {doubts.error ? <AlertBanner variant="error" message={getSafeErrorMessage(doubts.error)} /> : null}

      <TabsRoot value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
        <TabsList>
          <TabsTrigger value="pending">Pending</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
          <TabsTrigger value="all">All Tickets</TabsTrigger>
        </TabsList>
      </TabsRoot>

      <Card>
        <CardHeader
          title="Doubt Queue"
          description="Submit explanations to resolve tickets directly in the student portal."
        />
        <CardContent>
          {doubts.isLoading ? (
            <SkeletonBlock className="h-24" />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<HelpCircle className="h-5 w-5" />}
              title={`No ${filter} doubts`}
              description="Student doubts routed to your subject will appear in this queue."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((d) => (
                <div key={d.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{d.studentName}</span>
                      <Badge tone="indigo">{d.subjectName}</Badge>
                      <Badge tone={d.status === 'resolved' ? 'emerald' : 'amber'}>
                        {d.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-700">{d.question}</p>
                    {d.teacherReply ? (
                      <div className="mt-2 rounded-xl bg-emerald-50/80 p-3 text-xs text-emerald-950">
                        <strong className="font-semibold">Your Resolution:</strong> {d.teacherReply}
                      </div>
                    ) : null}
                    <p className="text-[11px] text-slate-400">{formatDateTime(d.createdAt)}</p>
                  </div>
                  {d.status === 'pending' ? (
                    <Button
                      size="sm"
                      onClick={() => {
                        setReplyTarget(d);
                        setReplyErr(null);
                        setReplyText('');
                      }}
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Reply &amp; Resolve
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> Resolved
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(replyTarget)}
        onOpenChange={(o) => !o && setReplyTarget(null)}
        title={`Resolve Doubt — ${replyTarget?.studentName ?? ''}`}
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
            <strong>Student Question:</strong> {replyTarget?.question}
          </div>
          {replyErr ? <AlertBanner variant="error" message={replyErr} /> : null}
          <Textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write step-by-step explanation or reference notes..."
          />
          <Button className="w-full" onClick={() => void handleResolve()}>
            Mark Resolved &amp; Notify Student
          </Button>
        </div>
      </Modal>
    </div>
  );
}
