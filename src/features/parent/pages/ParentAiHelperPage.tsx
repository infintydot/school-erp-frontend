import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Chip, Panel } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { useChildConsent, useSetChildConsent } from '@/shared/lib/aiSafety';
import { formatDateShort } from '@/shared/lib/formatters';
import { ChildSwitcher } from '../components/ChildSwitcher';
import { useSelectedChild } from '../hooks/useSelectedChild';

export function ParentAiHelperPage() {
  const { childrenList, selectedChildId, setSelectedChildId, childrenQuery } = useSelectedChild();
  const child = childrenList.find((c) => c.studentId === selectedChildId);
  return (
    <div className="mx-auto max-w-2xl space-y-4 text-[15px]">
      <PageHeader title="AI helper" subtitle="Decide if your child may use it." />
      <ChildSwitcher childrenList={childrenList} selectedId={selectedChildId} onSelect={setSelectedChildId} />
      {childrenQuery.error ? <AlertBanner variant="error" message={getSafeErrorMessage(childrenQuery.error)} /> : null}
      {childrenQuery.isLoading ? <SkeletonBlock className="h-80" /> : null}
      {child ? <Decision key={child.studentId} studentId={child.studentId} name={child.fullName.split(' ')[0] ?? child.fullName} /> : null}
    </div>
  );
}

function Decision({ studentId, name }: { studentId: string; name: string }) {
  const { toast } = useToast();
  const consent = useChildConsent(studentId);
  const save = useSetChildConsent(studentId);
  const [read, setRead] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const data = consent.data;

  const decide = async (granted: boolean) => {
    try {
      await save.mutateAsync(granted);
      toast({ title: granted ? `${name} can use the AI helper` : `The AI helper is off for ${name}`, variant: 'success' });
    } catch (error) {
      toast({ title: 'Not saved', description: getSafeErrorMessage(error), variant: 'error' });
    }
    setConfirming(false);
  };

  if (consent.error) return <AlertBanner variant="error" message={getSafeErrorMessage(consent.error)} />;
  if (!data) return <SkeletonBlock className="h-80" />;
  return (
    <Panel
      title={`AI helper for ${name}`}
      action={
        <Chip tone={data.status === 'granted' ? 'blue' : data.status === 'declined' ? 'dark' : 'amber'}>
          {data.status === 'granted' ? 'Allowed' : data.status === 'declined' ? 'Not allowed' : 'Needs your answer'}
        </Chip>
      }
    >
      <ul className="list-disc space-y-2 pl-5">
        <li>{name} can ask questions about school subjects. The answers are written by an AI, not by a person, and can be wrong.</li>
        <li>The questions are sent to Claude, an AI service by Anthropic, in another country. We do not add your child’s name or contact details.</li>
        <li>The school can see how much your child uses it. If a message suggests that your child or someone else may be in danger, the school is told.</li>
        <li>You can change your answer here at any time. If you say no, the saved chats are deleted.</li>
      </ul>
      <p>
        <Link to="/ai-privacy" className="font-semibold text-brand-700 underline">
          Read more about AI and privacy
        </Link>
      </p>
      {data.status === 'granted' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
          <span className="text-sm text-slate-600">
            {data.source === 'parent' ? 'You agreed' : 'Recorded by the school from a signed form'} on {formatDateShort(data.recordedAt)}.
          </span>
          <Button variant="outline" size="lg" onClick={() => setConfirming(true)}>
            Stop using it
          </Button>
        </div>
      ) : (
        <div className="space-y-4 border-t border-hairline pt-4">
          <label className="flex min-h-11 cursor-pointer items-start gap-3">
            <input type="checkbox" className="mt-0.5 size-6 shrink-0 accent-brand-700" checked={read} onChange={(event) => setRead(event.target.checked)} />
            I am {name}’s parent or guardian. I have read this and agree that {name} may use the AI helper.
          </label>
          <div className="flex flex-wrap gap-2">
            <Button size="lg" disabled={!read} isLoading={save.isPending && save.variables} onClick={() => void decide(true)}>
              Allow
            </Button>
            {data.status === 'missing' ? (
              <Button size="lg" variant="outline" isLoading={save.isPending && !save.variables} onClick={() => void decide(false)}>
                Do not allow
              </Button>
            ) : null}
          </div>
        </div>
      )}
      <Modal open={confirming} onOpenChange={setConfirming} title={`Stop the AI helper for ${name}?`} description={`${name}’s saved AI chats are deleted and cannot be brought back.`}>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirming(false)}>
            Cancel
          </Button>
          <Button variant="danger" isLoading={save.isPending} onClick={() => void decide(false)}>
            Stop and delete chats
          </Button>
        </div>
      </Modal>
    </Panel>
  );
}
