import { useState, type ReactNode } from 'react';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import {
  timetableError,
  useApplyAutofill,
  usePreviewAutofill,
  type AutofillPreview,
} from '../hooks/useTimetableSetup';

const lessons = (count: number) => `${count} lesson${count === 1 ? '' : 's'}`;

/** Finds places for the missing lessons, shows the result, and adds it to the draft only after a click. */
export function AutofillModal({
  classId,
  className,
  onClose,
}: {
  classId: string;
  className: string;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const find = usePreviewAutofill();
  const add = useApplyAutofill();
  const [scope, setScope] = useState<'all' | 'one'>('all');
  const [error, setError] = useState<string | null>(null);
  const result = find.data;

  const preview = async () => {
    setError(null);
    try {
      await find.mutateAsync(scope === 'one' ? classId : undefined);
    } catch (err) {
      setError(timetableError(err));
    }
  };
  const save = async (found: AutofillPreview) => {
    setError(null);
    try {
      await add.mutateAsync(found.lessons);
      toast({ title: `${lessons(found.lessons.length)} added to the draft`, variant: 'success' });
      onClose();
    } catch (err) {
      // The result may be out of date, so the next step is a new preview.
      find.reset();
      setError(timetableError(err));
    }
  };

  return (
    <Modal
      open
      onOpenChange={(open) => (open || add.isPending ? undefined : onClose())}
      title="Fill Empty Periods"
      description="Places the lessons each subject still needs this week. Lessons already in the timetable stay where they are."
    >
      <div className="space-y-4">
        {error ? <AlertBanner variant="error" message={error} /> : null}
        {result ? (
          <Result result={result} />
        ) : (
          <FieldWrapper label="Classes to fill">
            <SelectInput
              aria-label="Classes to fill"
              value={scope}
              disabled={find.isPending}
              onChange={(e) => setScope(e.target.value as 'all' | 'one')}
            >
              <option value="all">All classes (recommended)</option>
              <option value="one">Only Grade {className}</option>
            </SelectInput>
          </FieldWrapper>
        )}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={add.isPending}
            onClick={result ? () => find.reset() : onClose}
          >
            {result ? 'Back' : 'Cancel'}
          </Button>
          {result ? (
            <Button
              type="button"
              disabled={result.lessons.length === 0}
              isLoading={add.isPending}
              onClick={() => void save(result)}
            >
              Add to Draft
            </Button>
          ) : (
            <Button type="button" isLoading={find.isPending} onClick={() => void preview()}>
              Preview
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Result({ result }: { result: AutofillPreview }) {
  const missing = result.missing.reduce((sum, m) => sum + m.count, 0);
  const found = result.lessons.length;
  const filled = result.classes.filter((c) => c.added > 0);
  return (
    <div className="space-y-4 text-xs text-slate-700">
      <AlertBanner
        variant={missing > 0 ? 'warning' : found > 0 ? 'success' : 'info'}
        title={found > 0 ? `${lessons(found)} can be added` : 'Nothing to add'}
        message={
          missing > 0
            ? `${lessons(missing)} could not be placed. See why below.`
            : found > 0
              ? 'Nothing is saved yet. After you add them, they stay in the draft until you publish.'
              : 'Every subject with a weekly number already has all its lessons.'
        }
      />
      {result.missing.length > 0 ? (
        <Section title="Could not be placed">
          {result.missing.map((m) => (
            <li key={`${m.className}-${m.subjectName}`} className="py-1.5">
              <span className="font-medium text-slate-900">
                Grade {m.className}, {m.subjectName}: {lessons(m.count)}
              </span>
              <span className="block text-slate-500">
                {m.reason === 'class_full'
                  ? 'This class has no empty periods left. Lower a weekly number or add a period.'
                  : `${m.teacherName} is busy in every empty period. Choose another teacher or lower a weekly number.`}
              </span>
            </li>
          ))}
        </Section>
      ) : null}
      {result.noWeeklyNumber.length > 0 ? (
        <Section title="Skipped: no weekly number" hint="Set how many periods a week they need under Bells & Rooms.">
          {result.noWeeklyNumber.map((c) => (
            <li key={c.className} className="py-1.5">
              <span className="font-medium text-slate-900">Grade {c.className}:</span> {c.subjects.join(', ')}
            </li>
          ))}
        </Section>
      ) : null}
      {result.notReady.length > 0 ? (
        <Section title="Classes that are not ready">
          {result.notReady.map((c) => (
            <li key={c.className} className="py-1.5">
              <span className="font-medium text-slate-900">Grade {c.className}:</span>{' '}
              {c.reason === 'no_bell_schedule'
                ? 'choose a bell schedule under Bells & Rooms'
                : 'assign subject teachers in Teacher Mapping'}
            </li>
          ))}
        </Section>
      ) : null}
      {filled.length > 0 ? (
        <Section title="Lessons per class">
          {filled.map((c) => (
            <li key={c.classId} className="flex justify-between gap-3 py-1.5">
              <span className="font-medium text-slate-900">Grade {c.className}</span>
              <span>
                {c.added} new, {c.stillEmpty === 0 ? 'week full' : `${c.stillEmpty} still empty`}
              </span>
            </li>
          ))}
        </Section>
      ) : null}
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section>
      <h4 className="text-[13px] font-semibold text-slate-900">{title}</h4>
      {hint ? <p className="text-slate-500">{hint}</p> : null}
      <ul className="mt-1 max-h-48 divide-y divide-slate-100 overflow-y-auto">{children}</ul>
    </section>
  );
}
