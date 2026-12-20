import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { WandSparkles } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { hasUserPermission } from '@/shared/types/auth';
import { useClasses } from '../hooks/useSchoolAdmin';
import {
  timetableError,
  useDiscardDraft,
  useDraftStatus,
  usePublishDraft,
  useTimetableBoard,
  type DraftStatus,
} from '../hooks/useTimetableSetup';
import { AutofillModal } from './AutofillModal';
import { TimetableGrid } from './TimetableGrid';

const canPublishTimetable = (user: ReturnType<typeof useAuth>['user']) =>
  hasUserPermission(user, 'school:master:manage') || hasUserPermission(user, 'school:academics:manage');

/** Tells everyone about unpublished changes. Only people who may publish get the buttons. */
function DraftBar({ draft }: { draft: DraftStatus }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const publish = usePublishDraft();
  const discard = useDiscardDraft();
  const [asking, setAsking] = useState<'publish' | 'discard' | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!draft.startedAt) return null;

  const total = draft.changes.reduce((sum, c) => sum + c.count, 0);
  const canPublish = canPublishTimetable(user);
  const summary = total === 0 ? 'The draft is the same as the published timetable' : `${total} ${total === 1 ? 'change' : 'changes'} not published`;
  const close = () => {
    setAsking(null);
    setError(null);
  };
  const confirm = async () => {
    setError(null);
    try {
      await (asking === 'publish' ? publish : discard).mutateAsync();
      toast({ title: asking === 'publish' ? 'Timetable published' : 'Draft discarded', variant: 'success' });
      close();
    } catch (err) {
      setError(timetableError(err));
    }
  };

  return (
    <>
      <section aria-label="Draft" className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 rounded-[14px] bg-amber-100 py-3 pr-3 pl-[18px] text-sm">
        <div className="flex-[1_1_320px]">
          <strong className="font-semibold">{summary}</strong>
          <p className="text-amber-800">
            {canPublish
              ? 'Students, parents and attendance still use the old timetable.'
              : 'It goes live when your school admin or academic coordinator publishes it.'}
          </p>
        </div>
        {canPublish ? (
          <>
            <button
              type="button"
              onClick={() => setAsking('discard')}
              className="h-11 cursor-pointer rounded-[10px] px-3.5 font-semibold text-amber-800 hover:bg-amber-200"
            >
              Discard
            </button>
            <Button size="lg" disabled={total === 0} onClick={() => setAsking('publish')}>
              Publish
            </Button>
          </>
        ) : null}
      </section>
      <Modal
        open={asking !== null}
        onOpenChange={(open) => (open ? undefined : close())}
        title={asking === 'publish' ? 'Publish timetable' : 'Discard draft'}
        description={
          asking === 'publish'
            ? 'These changes go live for all classes at once.'
            : 'These changes will be lost for all classes. This cannot be undone.'
        }
      >
        <div className="space-y-4">
          {error ? <AlertBanner variant="error" message={error} /> : null}
          <ul className="max-h-60 divide-y divide-slate-100 overflow-y-auto text-xs text-slate-700">
            {draft.changes.map((c) => (
              <li key={c.classId} className="flex justify-between py-1.5">
                <span className="font-medium text-slate-900">{c.className}</span>
                <span>{c.count} {c.count === 1 ? 'change' : 'changes'}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={asking === 'discard' ? 'danger' : 'primary'}
              isLoading={publish.isPending || discard.isPending}
              onClick={() => void confirm()}
            >
              {asking === 'discard' ? 'Discard draft' : 'Publish'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

/** The week grid of one class. With `classId` the class is fixed, for class teachers. */
export function TimetableEditor({
  classId: fixedClassId,
  title,
  tabs,
}: {
  classId?: string;
  title: string;
  /** Shown between the page header and the timetable. */
  tabs?: ReactNode;
}) {
  const { user } = useAuth();
  const classes = useClasses();
  const [filling, setFilling] = useState(false);
  // In the address, so other pages can link to a class and a refresh keeps it.
  const [searchParams, setSearchParams] = useSearchParams();
  const linked = classes.data?.find((c) => c.id === searchParams.get('class'));
  const classId = fixedClassId || linked?.id || classes.data?.[0]?.id || '';
  const chooseClass = (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('class', id);
    setSearchParams(next, { replace: true });
  };
  const board = useTimetableBoard(classId);
  const draft = useDraftStatus();
  const error = board.error ?? draft.error;

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        actions={
          fixedClassId ? null : (
            <>
              <label htmlFor="timetable-class" className="text-sm font-semibold">
                Class
              </label>
              <SelectInput
                id="timetable-class"
                className="h-11 min-w-28 text-[15px] font-semibold"
                value={classId}
                onChange={(e) => chooseClass(e.target.value)}
              >
                {(classes.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.gradeName}-{c.section}
                  </option>
                ))}
              </SelectInput>
              {board.data && canPublishTimetable(user) ? (
                <Button size="lg" variant="outline" onClick={() => setFilling(true)}>
                  <WandSparkles className="size-[18px]" /> Fill empty periods
                </Button>
              ) : null}
            </>
          )
        }
      />
      {tabs}
      {draft.data ? <DraftBar draft={draft.data} /> : null}
      {error ? <AlertBanner variant="error" message={timetableError(error)} /> : null}
      {board.data && !board.data.schedule ? (
        <AlertBanner
          variant="info"
          title="No bell schedule yet"
          message={
            fixedClassId
              ? 'Ask your school admin to choose a bell schedule for this class. Then you can add and move lessons.'
              : 'Choose a bell schedule for this class under Bells & rooms. Then you can add and move lessons.'
          }
        />
      ) : null}
      {board.data ? <TimetableGrid key={classId} board={board.data} /> : null}
      {board.isLoading ? <SkeletonBlock className="h-[640px]" /> : null}
      {filling && board.data ? (
        <AutofillModal classId={classId} className={board.data.className} onClose={() => setFilling(false)} />
      ) : null}
    </div>
  );
}
