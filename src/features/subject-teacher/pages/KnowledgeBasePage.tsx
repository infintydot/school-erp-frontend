import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpenCheck, FileUp, Send, Archive } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { KNOWLEDGE_DOC_TYPE_LABELS, type KnowledgeDocType } from '@/shared/types/aiDoubts';
import { homeworkService } from '@/features/homework/homeworkService';
import {
  useArchiveKnowledge,
  useCreateKnowledge,
  useKnowledgeDocuments,
  useKnowledgeInsights,
  usePublishKnowledge,
  useUploadKnowledgePdf,
} from '../hooks/useKnowledge';

const inputClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900';
const STATUS_TONE = { draft: 'amber', published: 'emerald', archived: 'slate' } as const;
const DOC_TYPES: KnowledgeDocType[] = ['teacher_notes', 'qa_bank', 'marking_scheme'];

export function KnowledgeBasePage() {
  const targets = useQuery({
    queryKey: ['teacher', 'homework', 'targets'],
    queryFn: () => homeworkService.listTargets(),
  });

  const subjects = useMemo(() => {
    const seen = new Map<string, string>();
    for (const t of targets.data ?? []) seen.set(t.subjectId, t.subjectName);
    return [...seen.entries()].map(([id, name]) => ({ id, name }));
  }, [targets.data]);

  const [subjectId, setSubjectId] = useState<string | null>(null);
  const activeSubjectId = subjectId ?? subjects[0]?.id ?? null;

  const classes = useMemo(
    () =>
      (targets.data ?? [])
        .filter((t) => t.subjectId === activeSubjectId)
        .map((t) => ({ id: t.classId, label: `${t.gradeName}-${t.section}` })),
    [targets.data, activeSubjectId],
  );

  const documents = useKnowledgeDocuments(activeSubjectId);
  const insights = useKnowledgeInsights(activeSubjectId);
  const createText = useCreateKnowledge(activeSubjectId);
  const uploadPdf = useUploadKnowledgePdf(activeSubjectId);
  const publish = usePublishKnowledge(activeSubjectId);
  const archive = useArchiveKnowledge(activeSubjectId);

  const [mode, setMode] = useState<'text' | 'pdf'>('text');
  const [classId, setClassId] = useState<string>('');
  const [chapter, setChapter] = useState('');
  const [docType, setDocType] = useState<KnowledgeDocType>('teacher_notes');
  const [title, setTitle] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [pdf, setPdf] = useState<File | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const pending = createText.isPending || uploadPdf.isPending;
  const canSubmitText = chapter.trim() && title.trim().length >= 3 && bodyText.trim().length >= 20;
  const canSubmitPdf = chapter.trim() && title.trim().length >= 3 && pdf !== null;

  const resetForm = () => {
    setTitle('');
    setBodyText('');
    setPdf(null);
  };

  const submit = () => {
    if (!activeSubjectId) return;
    setFeedback(null);
    const onSuccess = () => {
      resetForm();
      setFeedback({ tone: 'success', text: 'Saved as a draft. Review it, then press Publish so students can use it.' });
    };
    const onError = (error: unknown) => setFeedback({ tone: 'error', text: getSafeErrorMessage(error) });
    if (mode === 'text') {
      createText.mutate(
        {
          subjectId: activeSubjectId,
          classId: classId || null,
          chapter: chapter.trim(),
          docType,
          title: title.trim(),
          bodyText: bodyText.trim(),
        },
        { onSuccess, onError },
      );
    } else if (pdf) {
      const form = new FormData();
      form.append('file', pdf);
      form.append('subjectId', activeSubjectId);
      if (classId) form.append('classId', classId);
      form.append('chapter', chapter.trim());
      form.append('docType', docType);
      form.append('title', title.trim());
      uploadPdf.mutate(form, { onSuccess, onError });
    }
  };

  const runPublish = (documentId: string) => {
    setFeedback(null);
    publish.mutate(documentId, {
      onSuccess: () => setFeedback({ tone: 'success', text: 'Published. The chatbot can use this now.' }),
      onError: (error) => setFeedback({ tone: 'error', text: getSafeErrorMessage(error) }),
    });
  };

  const runArchive = (documentId: string) => {
    setFeedback(null);
    archive.mutate(documentId, {
      onError: (error) => setFeedback({ tone: 'error', text: getSafeErrorMessage(error) }),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notes & Doubt Insights"
        subtitle="Upload your notes and answers. The chatbot uses them first, and you see which chapters students ask about."
        actions={
          subjects.length > 0 ? (
            <select
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              value={activeSubjectId ?? ''}
              onChange={(e) => setSubjectId(e.target.value)}
              aria-label="Subject"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          ) : null
        }
      />

      {feedback ? <AlertBanner variant={feedback.tone === 'error' ? 'error' : 'success'} message={feedback.text} /> : null}

      {targets.isLoading ? (
        <SkeletonBlock className="h-72" />
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={<BookOpenCheck className="h-5 w-5" />}
          title="No subjects assigned"
          description="You will see your subjects here once the school assigns you to a class."
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Upload notes"
                description="Paste text, or upload a PDF. Gemini reads the PDF for you."
                action={
                  <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setMode('text')}
                      className={`rounded-md px-2.5 py-1 ${mode === 'text' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
                    >
                      Paste text
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('pdf')}
                      className={`rounded-md px-2.5 py-1 ${mode === 'pdf' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
                    >
                      PDF
                    </button>
                  </div>
                }
              />
              <CardContent className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
                    Chapter
                    <input className={inputClass} value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="Chapter 4 Laws of Motion" />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
                    Type
                    <select className={inputClass} value={docType} onChange={(e) => setDocType(e.target.value as KnowledgeDocType)}>
                      {DOC_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {KNOWLEDGE_DOC_TYPE_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
                    Class
                    <select className={inputClass} value={classId} onChange={(e) => setClassId(e.target.value)}>
                      <option value="">All my classes for this subject</option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
                    Title
                    <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Newton laws — class notes" />
                  </label>
                </div>

                {mode === 'text' ? (
                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
                    Notes or Q&A text
                    <textarea
                      className={`${inputClass} min-h-40`}
                      value={bodyText}
                      onChange={(e) => setBodyText(e.target.value)}
                      placeholder="Paste the notes here. Leave a blank line between paragraphs."
                    />
                  </label>
                ) : (
                  <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
                    PDF file (up to 10 MB)
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => setPdf(e.target.files?.[0] ?? null)}
                      className="text-sm text-slate-700"
                    />
                  </label>
                )}

                <Button
                  size="sm"
                  onClick={submit}
                  disabled={pending || !(mode === 'text' ? canSubmitText : canSubmitPdf)}
                >
                  <FileUp className="h-4 w-4" /> {pending ? 'Saving…' : 'Save as draft'}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader
                title="What students asked"
                description={`Last ${insights.data?.windowDays ?? 7} days, for this subject`}
                action={
                  insights.data && insights.data.pendingEscalations > 0 ? (
                    <Badge tone="rose">{insights.data.pendingEscalations} waiting for you</Badge>
                  ) : null
                }
              />
              <CardContent className="space-y-4">
                {insights.data?.alerts.map((alert) => (
                  <AlertBanner key={alert.chapter} variant="warning" message={alert.message} />
                ))}
                {insights.isLoading ? (
                  <SkeletonBlock className="h-32" />
                ) : insights.data && insights.data.chapters.length > 0 ? (
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs text-slate-500">
                      <tr>
                        <th className="py-2 font-semibold">Chapter</th>
                        <th className="py-2 font-semibold">Questions</th>
                        <th className="py-2 font-semibold">Students</th>
                        <th className="py-2 font-semibold">Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {insights.data.chapters.map((row) => (
                        <tr key={row.chapter} className="border-t border-slate-100">
                          <td className="py-2 text-slate-800">{row.chapter}</td>
                          <td className="py-2">{row.questions}</td>
                          <td className="py-2">{row.students}</td>
                          <td className="py-2">
                            <Badge tone={row.hasTeacherNotes ? 'emerald' : 'amber'}>
                              {row.hasTeacherNotes ? 'Published' : 'Missing'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-sm text-slate-500">No doubts from students this week.</p>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader title="My documents" description="Publish a draft to make it available to the chatbot. Archive removes it from search." />
            <CardContent>
              {documents.isLoading ? (
                <SkeletonBlock className="h-40" />
              ) : documents.data && documents.data.length > 0 ? (
                <ul className="divide-y divide-slate-100">
                  {documents.data.map((doc) => (
                    <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-semibold text-slate-900">{doc.title}</p>
                        <p className="text-xs text-slate-500">
                          {doc.chapter} · {KNOWLEDGE_DOC_TYPE_LABELS[doc.docType]} · {doc.characterCount} characters
                          {doc.status === 'published' ? ` · ${doc.chunkCount} parts indexed` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={STATUS_TONE[doc.status]}>{doc.status}</Badge>
                        {doc.status === 'draft' ? (
                          <Button size="sm" onClick={() => runPublish(doc.id)} disabled={publish.isPending}>
                            <Send className="h-4 w-4" /> Publish
                          </Button>
                        ) : null}
                        {doc.status !== 'archived' ? (
                          <Button size="sm" variant="outline" onClick={() => runArchive(doc.id)} disabled={archive.isPending}>
                            <Archive className="h-4 w-4" /> Archive
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">No documents yet for this subject.</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
