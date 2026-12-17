import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { Eye, EyeOff, Rows3, Save, Send } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { Input } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { formatDateTime, formatPercentage } from '@/shared/lib/formatters';
import { SCORE_BANDS } from '@/shared/lib/scoreBands';
import { usePublishMarks, useSaveMarks, useUnpublishMarks } from '../hooks/useSubjectTeacher';
import {
  columnsOf,
  correctCount,
  isSameDraft,
  parsePastedCells,
  readRow,
  savedDraft,
  strengthTag,
  type RowDraft,
} from '../marksGrid';
import type { ExamMarksSheet } from '../types/subjectTeacherTypes';
import { QuestionPatternModal } from './QuestionPatternModal';

const CARD_TONES = {
  rose: 'border-rose-200 bg-rose-50/70 text-rose-900',
  amber: 'border-amber-200 bg-amber-50/70 text-amber-950',
  teal: 'border-brand-200 bg-brand-50 text-brand-800',
  emerald: 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
} as const;

const students = (count: number) => `${count} student${count === 1 ? '' : 's'}`;

export function MarksGrid({
  sheet,
  onUnsavedChange,
}: {
  sheet: ExamMarksSheet;
  onUnsavedChange: (hasUnsaved: boolean) => void;
}) {
  const { exam, canEdit } = sheet;
  const { toast } = useToast();
  const saveMarks = useSaveMarks(exam.id);
  const publishMarks = usePublishMarks(exam.id);
  const unpublishMarks = useUnpublishMarks(exam.id);
  const tableRef = useRef<HTMLTableElement>(null);

  const [edits, setEdits] = useState<Record<string, RowDraft>>({});
  const [error, setError] = useState<string | null>(null);
  const [openModal, setOpenModal] = useState<'publish' | 'unpublish' | 'pattern' | null>(null);

  const columns = useMemo(() => columnsOf(sheet), [sheet]);
  const hasSections = sheet.sections.length > 0;
  const rows = sheet.students.map((student) => {
    const saved = savedDraft(student, columns);
    const draft = edits[student.studentId] ?? saved;
    return {
      student,
      draft,
      isChanged: !isSameDraft(draft, saved),
      reading: readRow(draft, columns, exam.maxMarks),
    };
  });
  const changedRows = rows.filter((row) => row.isChanged);
  const hasUnsaved = changedRows.length > 0;
  const savedCount = sheet.students.filter((s) => s.mark).length;
  const missingCount = sheet.students.length - savedCount;
  const absentCount = rows.filter((row) => row.reading.status === 'absent').length;
  const isPublished = exam.marksPublishedAt !== null;
  const isBusy = saveMarks.isPending || publishMarks.isPending || unpublishMarks.isPending;

  useEffect(() => {
    onUnsavedChange(hasUnsaved);
    if (!hasUnsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsaved, onUnsavedChange]);

  const setCells = (cells: { row: number; column: number; value: string }[]) =>
    setEdits((previous) => {
      const next = { ...previous };
      for (const { row, column, value } of cells) {
        const target = rows[row];
        if (!target) continue;
        const id = target.student.studentId;
        const draft = next[id] ?? target.draft;
        next[id] = {
          isAbsent: false,
          values: draft.values.map((old, i) => (i === column ? value : old)),
        };
      }
      return next;
    });

  const moveOnKey = (event: KeyboardEvent, row: number, column: number) => {
    const step = event.key === 'Enter' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    // Absent students have no boxes to fill, so step over them.
    for (let next = row + step; next >= 0 && next < rows.length; next += step) {
      const cell = tableRef.current?.querySelector<HTMLInputElement>(
        `[data-cell="${next}:${column}"]:not(:disabled)`,
      );
      if (cell) {
        cell.focus();
        cell.select();
        return;
      }
    }
  };

  const pasteCells = (event: ClipboardEvent, row: number, column: number) => {
    const block = parsePastedCells(event.clipboardData.getData('text'));
    if (block.length <= 1 && (block[0]?.length ?? 0) <= 1) return;
    event.preventDefault();
    setCells(
      block.flatMap((line, r) =>
        line
          .slice(0, columns.length - column)
          .map((value, c) => ({ row: row + r, column: column + c, value })),
      ),
    );
  };

  const handleSave = async () => {
    setError(null);
    const unfinished = changedRows.filter((row) =>
      ['invalid', 'incomplete'].includes(row.reading.status),
    );
    if (unfinished.length > 0) {
      const names = unfinished.slice(0, 3).map((row) => row.student.fullName).join(', ');
      const more = unfinished.length > 3 ? ` and ${unfinished.length - 3} more` : '';
      setError(`Fill in or correct every box for ${names}${more}. Nothing was saved.`);
      return;
    }
    try {
      await saveMarks.mutateAsync({
        entries: changedRows
          .filter((row) => row.reading.status !== 'empty')
          .map(({ student, reading }) => ({
            studentId: student.studentId,
            isAbsent: reading.status === 'absent',
            remarks: student.mark?.remarks ?? null,
            ...(reading.status === 'absent'
              ? {}
              : hasSections
                ? {
                    sectionMarks: columns.map((column, i) => ({
                      sectionId: column.sectionId!,
                      marksObtained: reading.marks[i]!,
                    })),
                  }
                : { marksObtained: reading.marks[0]! }),
          })),
        clearStudentIds: changedRows
          .filter((row) => row.reading.status === 'empty')
          .map((row) => row.student.studentId),
      });
      setEdits({});
      toast({
        title: 'Marks saved',
        description: isPublished
          ? 'Students and parents see the corrected marks now.'
          : 'Only staff can see them until you publish.',
        variant: 'success',
      });
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  const handlePublish = async () => {
    setError(null);
    try {
      if (isPublished) await unpublishMarks.mutateAsync();
      else await publishMarks.mutateAsync(missingCount > 0);
      toast({
        title: isPublished ? 'Marks hidden again' : 'Marks published',
        description: isPublished
          ? 'Students and parents no longer see them.'
          : 'Students and parents can see them now.',
        variant: 'success',
      });
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
    setOpenModal(null);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {SCORE_BANDS.map((band) => (
          <div key={band.key} className={`rounded-xl border p-4 ${CARD_TONES[band.tone]}`}>
            <p className="text-xs font-semibold">
              {band.label} ({band.range})
            </p>
            <p className="mt-1 text-2xl font-bold">
              {rows.filter((row) => row.reading.band?.key === band.key).length}
            </p>
          </div>
        ))}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-900">
          <p className="text-xs font-semibold">Absent (not in averages)</p>
          <p className="mt-1 text-2xl font-bold">{absentCount}</p>
        </div>
      </div>

      {error ? <AlertBanner variant="error" message={error} /> : null}

      <Card>
        <CardHeader
          title={`${exam.className} · ${exam.subjectName} · ${exam.title}`}
          description={
            `${savedCount} of ${students(sheet.students.length)} saved. ` +
            (isPublished
              ? `Published on ${formatDateTime(exam.marksPublishedAt)}.`
              : 'Draft: students and parents cannot see these marks yet.')
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={isPublished ? 'emerald' : 'slate'}>{isPublished ? 'Published' : 'Draft'}</Badge>
              {canEdit ? (
                <>
                  {!isPublished ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isBusy || hasUnsaved}
                      onClick={() => setOpenModal('pattern')}
                    >
                      <Rows3 className="h-3.5 w-3.5" /> {hasSections ? 'Edit sections' : 'Add sections'}
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    disabled={!hasUnsaved || isBusy}
                    isLoading={saveMarks.isPending}
                    onClick={() => void handleSave()}
                  >
                    <Save className="h-3.5 w-3.5" /> {isPublished ? 'Save corrections' : 'Save draft'}
                  </Button>
                  <Button
                    size="sm"
                    variant={isPublished ? 'outline' : 'secondary'}
                    disabled={isBusy || hasUnsaved || (!isPublished && savedCount === 0)}
                    onClick={() => setOpenModal(isPublished ? 'unpublish' : 'publish')}
                  >
                    {isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
                    {isPublished ? 'Unpublish' : 'Publish marks'}
                  </Button>
                </>
              ) : (
                <Badge tone="slate">
                  <Eye className="h-3 w-3" /> View only
                </Badge>
              )}
            </div>
          }
        />
        <CardContent className="p-0">
          {sheet.students.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">This class has no active students yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table ref={tableRef} className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">Roll</th>
                    <th scope="col" className="sticky left-0 z-10 bg-slate-50 px-4 py-3">Student</th>
                    {columns.map((column) => (
                      <th key={column.sectionId ?? 'total'} scope="col" className="px-3 py-3 whitespace-nowrap">
                        {column.label}
                        <span className="block font-normal">
                          {hasSections ? `${column.questionCount} × ${column.marksPerQuestion} = ` : 'out of '}
                          {column.max}
                        </span>
                      </th>
                    ))}
                    {hasSections ? (
                      <th scope="col" className="px-3 py-3 whitespace-nowrap">
                        Total<span className="block font-normal">out of {exam.maxMarks}</span>
                      </th>
                    ) : null}
                    <th scope="col" className="px-3 py-3">Absent</th>
                    <th scope="col" className="px-4 py-3">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map(({ student, draft, reading, isChanged }, rowIndex) => {
                    const tag = strengthTag(reading, columns);
                    return (
                      <tr key={student.studentId} className={isChanged ? 'bg-amber-50' : 'bg-white'}>
                        <td className="px-4 py-2 align-top leading-9 font-mono text-xs text-slate-600">
                          {student.rollNumber ?? '—'}
                        </td>
                        <td className="sticky left-0 z-10 min-w-36 bg-inherit px-4 py-2 align-top leading-9 font-medium text-slate-900">
                          {student.fullName}
                        </td>
                        {columns.map((column, columnIndex) => {
                          const cellError = reading.cellErrors[columnIndex];
                          const marks = reading.marks[columnIndex];
                          return (
                            <td key={column.sectionId ?? 'total'} className="px-3 py-2 align-top">
                              <Input
                                data-cell={`${rowIndex}:${columnIndex}`}
                                aria-label={`${student.fullName}, ${column.label}`}
                                aria-invalid={Boolean(cellError)}
                                inputMode="decimal"
                                autoComplete="off"
                                hasError={Boolean(cellError)}
                                disabled={!canEdit || draft.isAbsent || saveMarks.isPending}
                                value={draft.isAbsent ? '' : (draft.values[columnIndex] ?? '')}
                                onChange={(e) =>
                                  setCells([{ row: rowIndex, column: columnIndex, value: e.target.value }])
                                }
                                onKeyDown={(e) => moveOnKey(e, rowIndex, columnIndex)}
                                onPaste={(e) => pasteCells(e, rowIndex, columnIndex)}
                                onFocus={(e) => e.target.select()}
                                className="w-20 text-center font-mono"
                              />
                              <p
                                className={`mt-0.5 min-h-4 w-20 text-center text-[11px] ${cellError ? 'font-medium text-rose-600' : 'text-slate-500'}`}
                              >
                                {cellError ??
                                  (hasSections && marks != null ? `${correctCount(marks, column)} correct` : '')}
                              </p>
                            </td>
                          );
                        })}
                        {hasSections ? (
                          <td className="px-3 py-2 align-top leading-9 font-mono font-bold text-slate-900">
                            {reading.total ?? '—'}
                          </td>
                        ) : null}
                        <td className="px-3 py-2 align-top leading-9">
                          <input
                            type="checkbox"
                            aria-label={`${student.fullName} was absent`}
                            checked={draft.isAbsent}
                            disabled={!canEdit || saveMarks.isPending}
                            onChange={(e) =>
                              setEdits((previous) => ({
                                ...previous,
                                [student.studentId]: { values: draft.values, isAbsent: e.target.checked },
                              }))
                            }
                            className="h-4 w-4 accent-brand-700"
                          />
                        </td>
                        <td className="px-4 py-2 align-top">
                          <div className="flex min-h-9 flex-wrap items-center gap-1.5">
                            {reading.status === 'absent' ? (
                              <Badge tone="slate">Absent</Badge>
                            ) : reading.band ? (
                              <>
                                <Badge tone={reading.band.tone}>
                                  {reading.band.label} {formatPercentage(reading.percentage)}
                                </Badge>
                                {tag ? <Badge tone={tag.tone}>{tag.text}</Badge> : null}
                              </>
                            ) : (
                              <span className="text-xs text-slate-500">
                                {reading.status === 'incomplete' ? 'Not finished' : 'No marks'}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {openModal === 'pattern' ? (
        <QuestionPatternModal sheet={sheet} onClose={() => setOpenModal(null)} />
      ) : null}

      <Modal
        open={openModal === 'publish' || openModal === 'unpublish'}
        onOpenChange={(open) => !open && !isBusy && setOpenModal(null)}
        title={isPublished ? 'Hide these marks again?' : 'Publish these marks?'}
        description={`${exam.className} · ${exam.subjectName} · ${exam.title}`}
      >
        <div className="space-y-4 text-sm text-slate-700">
          <p>
            {isPublished
              ? 'Students and parents will stop seeing these marks until you publish them again.'
              : 'Students and parents will see these marks straight away.'}
          </p>
          {!isPublished && missingCount > 0 ? (
            <AlertBanner
              variant="warning"
              message={`${students(missingCount)} still have no marks. They will see nothing for this exam.`}
            />
          ) : null}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={isBusy} onClick={() => setOpenModal(null)}>
              Cancel
            </Button>
            <Button isLoading={isBusy} onClick={() => void handlePublish()}>
              {isPublished ? 'Unpublish' : 'Publish marks'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
