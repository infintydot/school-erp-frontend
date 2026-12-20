import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { homeworkService } from '@/features/homework/homeworkService';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { Chip, Choice, DataTable, EmptyLine, Meter, NameCell, Note, Panel, Row, Split } from '@/shared/components/ui/Kit';
import { classLabel, plural } from '@/shared/lib/labels';
import { KNOWLEDGE_DOC_TYPE_LABELS, type KnowledgeDocType, type KnowledgeDocumentView } from '@/shared/types/aiDoubts';
import { useArchiveKnowledge, useCreateKnowledge, useKnowledgeDocuments, useKnowledgeInsights, usePublishKnowledge, useUploadKnowledgePdf } from '../hooks/useKnowledge';

const DOC_TYPES: KnowledgeDocType[] = ['teacher_notes', 'qa_bank', 'marking_scheme'];
const STATUS = { draft: ['Draft', 'amber'], published: ['In use', 'blue'], archived: ['Not used', 'grey'] } as const;

export function KnowledgeBasePage() {
  const targets = useQuery({ queryKey: ['teacher', 'homework', 'targets'], queryFn: () => homeworkService.listTargets() });
  const [chosenSubject, setChosenSubject] = useState<string | null>(null);
  const [chapter, setChapter] = useState('');
  const subjects = [...new Map((targets.data ?? []).map((t) => [t.subjectId, t.subjectName]))];
  const subjectId = chosenSubject ?? subjects[0]?.[0] ?? null;
  const insights = useKnowledgeInsights(subjectId);
  const rows = insights.data?.chapters ?? [];
  const most = Math.max(1, ...rows.map((r) => r.questions));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notes & doubt insights"
        subtitle="The AI helper answers students from your notes first."
        actions={
          subjects.length > 1 ? (
            <div className="w-44">
              <SelectInput aria-label="Subject" className="h-11" value={subjectId ?? ''} onChange={(e) => setChosenSubject(e.target.value)}>
                {subjects.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </SelectInput>
            </div>
          ) : undefined
        }
      />
      {targets.error ? <AlertBanner variant="error" message={getSafeErrorMessage(targets.error)} /> : null}
      {targets.isLoading ? <SkeletonBlock className="h-72" /> : null}
      {targets.data && !subjectId ? <Note>Your subjects show here once the school gives you a class.</Note> : null}

      {subjectId ? (
        <>
          <Split className="lg:grid-cols-[minmax(0,1.5fr)_minmax(310px,1fr)]">
            <Panel title={`What students asked in the last ${insights.data?.windowDays ?? 7} days`}>
              {insights.error ? <AlertBanner variant="error" message={getSafeErrorMessage(insights.error)} /> : null}
              {insights.isLoading ? <SkeletonBlock className="h-32" /> : null}
              {insights.data && insights.data.pendingEscalations > 0 ? (
                <Note tone="amber" className="flex flex-wrap items-center justify-between gap-3">
                  <strong className="font-semibold">
                    {insights.data.pendingEscalations === 1 ? '1 doubt is' : `${insights.data.pendingEscalations} doubts are`} waiting for you
                  </strong>
                  <Link to="/subject-teacher/doubts" className="inline-flex h-10 items-center rounded-[10px] bg-white px-4 font-semibold text-brand-700">
                    Answer
                  </Link>
                </Note>
              ) : null}
              {insights.data?.alerts.map((alert) => (
                <Note key={alert.chapter} tone="amber">
                  {alert.message}
                </Note>
              ))}
              {insights.data && rows.length === 0 ? <p className="text-slate-600">No questions this week.</p> : null}
              {rows.map((r) => (
                <div key={r.chapter} className="border-b border-hairline pb-3.5 last:border-0 last:pb-0">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{r.chapter}</p>
                      <p className="text-[13px] text-slate-600">
                        {plural(r.questions, 'question')} from {plural(r.students, 'student')}
                      </p>
                    </div>
                    {r.hasTeacherNotes ? (
                      <Chip tone="blue">Your notes are used</Chip>
                    ) : (
                      <Button
                        aria-label={`Add notes for ${r.chapter}`}
                        onClick={() => {
                          setChapter(r.chapter);
                          document.getElementById('add-notes')?.scrollIntoView({ block: 'nearest' });
                        }}
                      >
                        Add notes
                      </Button>
                    )}
                  </div>
                  <Meter className="h-2" percent={(r.questions / most) * 100} warn={!r.hasTeacherNotes} label={plural(r.questions, 'question')} />
                </div>
              ))}
            </Panel>
            <AddNotes
              key={`${subjectId}-${chapter}`}
              subjectId={subjectId}
              firstChapter={chapter}
              classes={(targets.data ?? []).filter((t) => t.subjectId === subjectId).map((t) => ({ id: t.classId, label: classLabel(t) }))}
            />
          </Split>
          <YourNotes subjectId={subjectId} />
        </>
      ) : null}
    </div>
  );
}

function AddNotes({ subjectId, firstChapter, classes }: { subjectId: string; firstChapter: string; classes: Array<{ id: string; label: string }> }) {
  const { toast } = useToast();
  const createText = useCreateKnowledge(subjectId);
  const uploadPdf = useUploadKnowledgePdf(subjectId);
  const [mode, setMode] = useState<'pdf' | 'text'>('pdf');
  const [chapter, setChapter] = useState(firstChapter);
  const [title, setTitle] = useState('');
  const [classId, setClassId] = useState('');
  const [docType, setDocType] = useState<KnowledgeDocType>('teacher_notes');
  const [text, setText] = useState('');
  const [pdf, setPdf] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!chapter.trim()) return setError('Enter the chapter.');
    if (title.trim().length < 3) return setError('Enter a title of at least 3 letters.');
    if (mode === 'pdf' && !pdf) return setError('Choose a PDF.');
    if (mode === 'pdf' && pdf && pdf.size > 10 * 1024 * 1024) return setError('This PDF is larger than 10 MB.');
    if (mode === 'text' && text.trim().length < 20) return setError('Paste at least 20 letters of notes.');
    try {
      if (mode === 'text') {
        await createText.mutateAsync({ subjectId, classId: classId || null, chapter: chapter.trim(), docType, title: title.trim(), bodyText: text.trim() });
      } else if (pdf) {
        const form = new FormData();
        form.append('file', pdf);
        form.append('subjectId', subjectId);
        if (classId) form.append('classId', classId);
        form.append('chapter', chapter.trim());
        form.append('docType', docType);
        form.append('title', title.trim());
        await uploadPdf.mutateAsync(form);
      }
      toast({ title: 'Saved as a draft', description: 'Check it below, then select Start using.', variant: 'success' });
      setTitle('');
      setText('');
      setPdf(null);
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <Panel id="add-notes" title="Add notes">
      <form onSubmit={(event) => void save(event)} className="space-y-3.5">
        <Choice
          label="How"
          grow
          value={mode}
          onChange={setMode}
          options={[
            { value: 'pdf', label: 'Upload a PDF' },
            { value: 'text', label: 'Paste text' },
          ]}
        />
        {mode === 'pdf' ? (
          <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-400 bg-slate-50 px-4 text-center font-semibold text-brand-700 focus-within:ring-2 focus-within:ring-brand-700/40">
            <Upload className="size-6" />
            <span className="break-all">{pdf ? pdf.name : 'Choose a PDF, up to 10 MB'}</span>
            <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => setPdf(e.target.files?.[0] ?? null)} />
          </label>
        ) : (
          <FieldWrapper label="Notes, or questions with answers" htmlFor="kn-text">
            <Textarea id="kn-text" rows={7} value={text} onChange={(e) => setText(e.target.value)} />
          </FieldWrapper>
        )}
        <FieldWrapper label="Chapter" htmlFor="kn-chapter" required>
          <Input id="kn-chapter" value={chapter} placeholder="Chapter 4, Laws of motion" onChange={(e) => setChapter(e.target.value)} />
        </FieldWrapper>
        <FieldWrapper label="Title" htmlFor="kn-title" required>
          <Input id="kn-title" value={title} placeholder="Newton’s laws, class notes" onChange={(e) => setTitle(e.target.value)} />
        </FieldWrapper>
        <div className="grid grid-cols-2 gap-3">
          <FieldWrapper label="For" htmlFor="kn-class">
            <SelectInput id="kn-class" value={classId} onChange={(e) => setClassId(e.target.value)}>
              <option value="">All my classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Only {c.label}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
          <FieldWrapper label="Kind" htmlFor="kn-type">
            <SelectInput id="kn-type" value={docType} onChange={(e) => setDocType(e.target.value as KnowledgeDocType)}>
              {DOC_TYPES.map((t) => (
                <option key={t} value={t}>
                  {KNOWLEDGE_DOC_TYPE_LABELS[t]}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
        </div>
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <Button type="submit" size="lg" className="w-full" isLoading={createText.isPending || uploadPdf.isPending}>
          Save as a draft
        </Button>
      </form>
    </Panel>
  );
}

function YourNotes({ subjectId }: { subjectId: string }) {
  const { toast } = useToast();
  const documents = useKnowledgeDocuments(subjectId);
  const publish = usePublishKnowledge(subjectId);
  const archive = useArchiveKnowledge(subjectId);
  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      toast({ title: done, variant: 'success' });
    } catch (err) {
      toast({ title: 'Could not save this', description: getSafeErrorMessage(err), variant: 'error' });
    }
  };
  const describe = (d: KnowledgeDocumentView) => `${KNOWLEDGE_DOC_TYPE_LABELS[d.docType]}${d.sourceFileName ? `, ${d.sourceFileName}` : ''}`;
  return (
    <Panel flush title="Your notes" sub="Students get answers only from notes that are in use.">
      {documents.error ? (
        <div className="p-5">
          <AlertBanner variant="error" message={getSafeErrorMessage(documents.error)} />
        </div>
      ) : documents.isLoading ? (
        <SkeletonBlock className="m-5 h-32" />
      ) : (documents.data ?? []).length === 0 ? (
        <EmptyLine>No notes for this subject yet.</EmptyLine>
      ) : (
        <DataTable
          min={620}
          columns={[
            { label: 'Notes', width: 40 },
            { label: 'Chapter', width: 26 },
            { label: 'Status', width: 14 },
            { label: '', width: 20, align: 'right' },
          ]}
        >
          {documents.data!.map((d) => (
            <Row key={d.id}>
              <NameCell name={d.title} detail={describe(d)} />
              <td>{d.chapter}</td>
              <td>
                <Chip tone={STATUS[d.status][1]}>{STATUS[d.status][0]}</Chip>
              </td>
              <td>
                <div className="flex justify-end gap-2">
                  {d.status === 'draft' ? (
                    <Button disabled={publish.isPending} aria-label={`Start using ${d.title}`} onClick={() => void run(() => publish.mutateAsync(d.id), 'The AI helper can use these notes now')}>
                      Start using
                    </Button>
                  ) : null}
                  {d.status !== 'archived' ? (
                    <Button
                      variant="outline"
                      disabled={archive.isPending}
                      aria-label={`${d.status === 'draft' ? 'Put away' : 'Stop using'} ${d.title}`}
                      onClick={() => void run(() => archive.mutateAsync(d.id), 'These notes are no longer used')}
                    >
                      {d.status === 'draft' ? 'Put away' : 'Stop using'}
                    </Button>
                  ) : null}
                </div>
              </td>
            </Row>
          ))}
        </DataTable>
      )}
    </Panel>
  );
}
