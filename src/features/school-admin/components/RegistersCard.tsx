import { useState } from 'react';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Modal } from '@/shared/components/ui/Modal';
import { cn } from '@/shared/lib/cn';
import { whatsappLink } from '@/shared/lib/contact';
import { registerName, type ClassRegister } from '../hooks/useRegisters';

const percentOf = (r: ClassRegister) => Math.round((r.present / (r.present + r.absent)) * 100);

const LEGEND = [
  { label: '95% or more', swatch: 'bg-brand-600' },
  { label: '90 to 94%', swatch: 'bg-brand-200' },
  { label: 'Below 90%', swatch: 'bg-amber-300' },
  { label: 'Not taken yet', swatch: 'border border-dashed border-slate-500' },
];

function lookOf(r: ClassRegister): string {
  if (!r.marked) return 'border border-dashed border-slate-500 bg-white text-slate-700';
  const percent = percentOf(r);
  if (percent >= 95) return 'bg-brand-600 text-white';
  return percent >= 90 ? 'bg-brand-200 text-brand-900' : 'bg-amber-300 text-amber-900';
}

/** Asks the teacher on WhatsApp. The admin still presses send there. */
export function RemindTeacherLink({ register }: { register: ClassRegister }) {
  const { taker } = register;
  const link = whatsappLink(taker?.phone, `Please take attendance for class ${registerName(register)}. It is not marked yet.`);
  if (!taker) return <span className="text-sm text-slate-600">No lessons today</span>;
  if (!link) return <span className="text-sm text-slate-600">No phone number saved for {taker.name}</span>;
  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-10 items-center rounded-[10px] border border-slate-300 bg-white px-4 text-sm font-semibold text-brand-700 hover:bg-slate-50"
    >
      Remind teacher
    </a>
  );
}

/** Every class as one square, so a missing register stands out. */
export function RegistersCard({ registers, error }: { registers: ClassRegister[] | undefined; error: string | null }) {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  if (error) {
    return (
      <Card className="p-6">
        <AlertBanner variant="error" message={error} />
      </Card>
    );
  }
  if (!registers) return <SkeletonBlock className="h-96" />;

  const grades = [...new Set(registers.map((r) => r.gradeName))];
  const sections = [...new Set(registers.map((r) => r.section))].sort();
  const byName = new Map(registers.map((r) => [registerName(r), r]));
  const taken = registers.filter((r) => r.marked);
  const present = taken.reduce((sum, r) => sum + r.present, 0);
  const absent = taken.reduce((sum, r) => sum + r.absent, 0);
  const picked =
    registers.find((r) => r.classId === pickedId) ?? registers.find((r) => !r.marked && r.taker) ?? registers[0];

  return (
    <Card className="flex min-w-0 flex-col gap-[18px] p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="text-base font-semibold">Attendance this morning</h2>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3">
            <span className="font-display text-[44px] leading-none font-bold tracking-[-0.03em]">
              {present + absent > 0 ? `${Math.round((present / (present + absent)) * 100)}%` : '–'}
            </span>
            <span className="text-sm text-slate-600">
              {present.toLocaleString('en-IN')} present, {absent.toLocaleString('en-IN')} absent
            </span>
          </div>
        </div>
        <div className="text-sm sm:text-right">
          <p className="font-semibold">
            {taken.length} of {registers.length} registers taken
          </p>
          <p className="text-slate-600">Select a class to see its register</p>
        </div>
      </div>

      {registers.length === 0 ? (
        <p className="rounded-xl bg-slate-100 p-6 text-sm text-slate-700">Add classes to see their attendance here.</p>
      ) : (
        <>
          <div className="-m-1 overflow-x-auto p-1">
            <div
              className="grid items-center gap-1.5"
              style={{
                gridTemplateColumns: `minmax(20px, max-content) repeat(${grades.length}, minmax(36px, 1fr))`,
                minWidth: grades.length * 42 + 26,
              }}
            >
              <span />
              {grades.map((grade) => (
                <span key={grade} className="truncate text-center text-xs text-slate-600">
                  {grade}
                </span>
              ))}
              {sections.map((section) => (
                <div key={section} className="contents">
                  <span className="text-xs text-slate-600">{section}</span>
                  {grades.map((grade) => {
                    const register = byName.get(`${grade}-${section}`);
                    if (!register) return <span key={grade} />;
                    const active = register.classId === picked?.classId;
                    return (
                      <button
                        key={grade}
                        type="button"
                        aria-pressed={active}
                        aria-label={`${grade}-${section}, ${register.marked ? `${percentOf(register)} percent present` : 'not taken'}`}
                        onClick={() => setPickedId(register.classId)}
                        className={cn(
                          'h-11 cursor-pointer rounded-lg text-[13px] font-semibold tabular-nums',
                          lookOf(register),
                          active && 'shadow-[0_0_0_2px_#fff,0_0_0_4px_var(--color-slate-900)]',
                        )}
                      >
                        {register.marked ? percentOf(register) : '–'}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-600">
            {LEGEND.map((item) => (
              <span key={item.label} className="flex items-center gap-1.5">
                <i aria-hidden="true" className={cn('size-3.5 rounded', item.swatch)} />
                {item.label}
              </span>
            ))}
          </div>

          {picked ? (
            <div
              aria-live="polite"
              className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-slate-100 px-4 py-3.5 text-sm"
            >
              <strong className="font-display text-lg font-bold">{registerName(picked)}</strong>
              <span className="min-w-0 flex-[1_1_240px] text-slate-700">
                {picked.marked
                  ? `${picked.present} present, ${picked.absent} absent.`
                  : picked.taker
                    ? `Not taken yet. ${picked.taker.name}, ${picked.taker.subjectName}, has the first period.`
                    : 'Not taken. This class has no lessons in the timetable today.'}
              </span>
              {picked.marked ? (
                <Button variant="outline" onClick={() => setOpen(true)}>
                  Open register
                </Button>
              ) : picked.taker ? (
                <RemindTeacherLink register={picked} />
              ) : null}
            </div>
          ) : null}
        </>
      )}

      <Modal
        open={open && Boolean(picked?.marked)}
        onOpenChange={setOpen}
        title={picked ? `Register for ${registerName(picked)}` : 'Register'}
        description={picked ? `${picked.present} present, ${picked.absent} absent` : undefined}
      >
        {picked && picked.away.length > 0 ? (
          <ul className="divide-y divide-slate-200 text-sm">
            {picked.away.map((student) => (
              <li key={student.studentId} className="flex items-center justify-between gap-3 py-2.5">
                {student.fullName}
                <Badge tone={student.status === 'absent' ? 'rose' : student.status === 'late' ? 'amber' : 'slate'} className="capitalize">
                  {student.status}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-700">Everyone is present.</p>
        )}
      </Modal>
    </Card>
  );
}
