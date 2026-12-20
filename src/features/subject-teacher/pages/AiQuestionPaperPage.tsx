import { useState, type FormEvent } from 'react';
import { Plus, Printer, X } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useTenant } from '@/app/providers/TenantContext';
import { useHomeworkTargets } from '@/features/homework/useHomework';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Panel, RemoveButton, RemoveDialog, Split } from '@/shared/components/ui/Kit';
import { cn } from '@/shared/lib/cn';
import { classLabel, plural } from '@/shared/lib/labels';
import { emptySections, paperTotal, readPapers, savePapers, SECTION_NAMES, type PaperQuestion, type QuestionPaper } from '../questionPapers';

/** Teachers write and print question papers here. Nothing is made by AI: the server has no service for it yet. */
export function AiQuestionPaperPage() {
  const { user } = useAuth();
  const userId = user?.id ?? 'unknown';
  const [papers, setPapers] = useState(() => readPapers(userId));
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<QuestionPaper | null>(null);
  const [notSaved, setNotSaved] = useState(false);
  const picked = papers.find((p) => p.id === pickedId) ?? papers[0];

  const store = (next: QuestionPaper[]) => {
    setPapers(next);
    setNotSaved(!savePapers(userId, next));
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Question papers" />
      {notSaved ? <AlertBanner variant="error" message="This browser could not save your papers. Print the paper before you leave." /> : null}
      <Split className="lg:grid-cols-[minmax(310px,1fr)_minmax(0,1.9fr)]">
        <div className="min-w-0 space-y-6">
          <NewPaper
            onMade={(paper) => {
              store([paper, ...papers]);
              setPickedId(paper.id);
            }}
          />
          {papers.length > 0 ? (
            <Panel flush title="Your papers" sub="Saved in this browser only.">
              {papers.map((p) => {
                const on = p.id === picked?.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setPickedId(p.id)}
                    className={cn('block min-h-[60px] w-full cursor-pointer border-t border-hairline px-5 py-2.5 text-left sm:px-6', on ? 'bg-brand-50/60' : 'hover:bg-slate-50')}
                  >
                    <span className={cn('block font-semibold', on && 'text-brand-700')}>{p.title}</span>
                    <span className="block text-[13px] text-slate-600">
                      {p.className} {p.subject}, {plural(paperTotal(p), 'mark')}
                    </span>
                  </button>
                );
              })}
            </Panel>
          ) : null}
        </div>
        {picked ? (
          <PaperEditor
            key={picked.id}
            paper={picked}
            onChange={(next) => store(papers.map((p) => (p.id === next.id ? next : p)))}
            onDelete={() => setDeleting(picked)}
          />
        ) : (
          <Panel title="Your paper shows here">
            <p className="text-slate-600">Make a paper, write the questions in it, then print it or save it as a PDF.</p>
          </Panel>
        )}
      </Split>
      {deleting ? (
        <RemoveDialog
          title="Delete question paper"
          name={deleting.title}
          onClose={() => setDeleting(null)}
          onRemove={async () => {
            store(papers.filter((p) => p.id !== deleting.id));
            setPickedId(null);
          }}
        />
      ) : null}
    </div>
  );
}

function NewPaper({ onMade }: { onMade: (paper: QuestionPaper) => void }) {
  const targets = useHomeworkTargets();
  const list = targets.data ?? [];
  const [chosen, setChosen] = useState('0');
  const [chapters, setChapters] = useState('');
  const [total, setTotal] = useState('25');
  const [error, setError] = useState<string | null>(null);

  const make = (event: FormEvent) => {
    event.preventDefault();
    const marks = Number(total);
    const target = list[Number(chosen)];
    if (!target) return setError('The school has not given you a class and subject yet.');
    if (chapters.trim().length < 2) return setError('Enter the chapters.');
    if (!Number.isInteger(marks) || marks < 5 || marks > 100) return setError('Total marks must be a whole number from 5 to 100.');
    setError(null);
    onMade({
      id: crypto.randomUUID(),
      title: chapters.trim(),
      subject: target.subjectName,
      className: classLabel(target),
      chapters: chapters.trim(),
      sections: emptySections(marks),
    });
    setChapters('');
  };

  return (
    <Panel title="New paper">
      <form onSubmit={make} className="space-y-3.5">
        <FieldWrapper label="Class and subject" htmlFor="qp-target" required>
          <SelectInput id="qp-target" value={chosen} onChange={(e) => setChosen(e.target.value)}>
            {list.length === 0 ? <option value="0">No class yet</option> : null}
            {list.map((t, i) => (
              <option key={`${t.classId}-${t.subjectId}`} value={String(i)}>
                {classLabel(t)} {t.subjectName}
              </option>
            ))}
          </SelectInput>
        </FieldWrapper>
        <FieldWrapper label="Chapters" htmlFor="qp-chapters" required>
          <Input id="qp-chapters" value={chapters} placeholder="Fractions, decimals" onChange={(e) => setChapters(e.target.value)} />
        </FieldWrapper>
        <div className="max-w-36">
          <FieldWrapper label="Total marks" htmlFor="qp-total" required>
            <Input id="qp-total" type="number" min={5} max={100} value={total} onChange={(e) => setTotal(e.target.value)} />
          </FieldWrapper>
        </div>
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <Button type="submit" size="lg" className="w-full">
          Make the paper
        </Button>
        <p className="text-slate-600">You get empty questions of 1, 2 and 5 marks that add up to the total. You write the questions.</p>
      </form>
    </Panel>
  );
}

function PaperEditor({ paper, onChange, onDelete }: { paper: QuestionPaper; onChange: (paper: QuestionPaper) => void; onDelete: () => void }) {
  const { tenantInfo } = useTenant();
  const empty = paper.sections.flat().filter((q) => !q.text.trim()).length;
  const setSection = (index: number, next: PaperQuestion[]) =>
    onChange({ ...paper, sections: paper.sections.map((s, i) => (i === index ? next : s)).filter((s) => s.length > 0) });
  const startOf = (index: number) => paper.sections.slice(0, index).reduce((total, s) => total + s.length, 0) + 1;

  return (
    <Panel
      flush
      title={paper.title}
      sub={empty > 0 ? `${plural(empty, 'question')} still to write` : 'Ready to print'}
      action={
        <>
          <RemoveButton onClick={onDelete} />
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="size-4" /> Print or save as PDF
          </Button>
        </>
      }
    >
      <div className="px-4 pb-6 sm:px-6">
        <div className="print-area space-y-6 rounded border border-slate-300 bg-white px-5 py-8 text-slate-900 sm:px-9 print:border-0">
          <header className="border-b-2 border-slate-900 pb-3.5 text-center">
            <p className="font-display text-lg font-bold">{tenantInfo?.name ?? 'School'}</p>
            <input
              aria-label="Name of the paper"
              value={paper.title}
              onChange={(e) => onChange({ ...paper, title: e.target.value })}
              className="w-full rounded bg-transparent text-center hover:bg-slate-50 focus:bg-slate-50"
            />
            <p>
              Class {paper.className} {paper.subject}
            </p>
            <div className="mt-3 flex justify-between gap-4 text-left">
              <span>Name: ..............................</span>
              <span>Marks: {paperTotal(paper)}</span>
            </div>
          </header>
          {paper.sections.map((section, index) => (
            <section key={index}>
              <h3 className="mb-2 font-sans text-sm font-semibold">Section {SECTION_NAMES[index] ?? index + 1}</h3>
              <ol className="space-y-2">
                {section.map((q, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="w-7 pt-2">{startOf(index) + i}.</span>
                    <div className="min-w-0 flex-1">
                      {/* The text area does not grow on paper, so the print shows plain text. */}
                      <textarea
                        aria-label={`Question ${startOf(index) + i}`}
                        rows={Math.max(1, Math.ceil(q.text.length / 70), q.text.split('\n').length)}
                        value={q.text}
                        placeholder="Write the question"
                        onChange={(e) => setSection(index, section.map((x, n) => (n === i ? { ...x, text: e.target.value } : x)))}
                        className="w-full resize-none rounded-lg border border-slate-300 px-2.5 py-1.5 print:hidden"
                      />
                      <p className="hidden pt-1 whitespace-pre-wrap print:block">{q.text}</p>
                    </div>
                    <input
                      type="number"
                      min={1}
                      aria-label={`Marks for question ${startOf(index) + i}`}
                      value={q.marks}
                      onChange={(e) => setSection(index, section.map((x, n) => (n === i ? { ...x, marks: Math.max(0, Number(e.target.value)) } : x)))}
                      className="h-9 w-14 rounded-lg border border-slate-300 text-center print:border-0"
                    />
                    <button
                      type="button"
                      aria-label={`Remove question ${startOf(index) + i}`}
                      onClick={() => setSection(index, section.filter((_, n) => n !== i))}
                      className="grid size-9 cursor-pointer place-items-center text-slate-600 hover:text-rose-600 print:hidden"
                    >
                      <X className="size-4" />
                    </button>
                  </li>
                ))}
              </ol>
              <button
                type="button"
                onClick={() => setSection(index, [...section, { text: '', marks: section[section.length - 1]?.marks ?? 1 }])}
                className="mt-1 inline-flex min-h-10 cursor-pointer items-center gap-1 font-semibold text-brand-700 hover:underline print:hidden"
              >
                <Plus className="size-4" /> Add a question
              </button>
            </section>
          ))}
        </div>
      </div>
    </Panel>
  );
}
