import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from 'react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { cn } from '@/shared/lib/cn';
import { SCORE_BANDS, type ScoreBandKey } from '@/shared/lib/scoreBands';
import { usePublishMarks, useSaveMarks, useUnpublishMarks } from '../hooks/useSubjectTeacher';
import {
  columnsOf,
  isSameDraft,
  parsePastedCells,
  readRow,
  savedDraft,
  strengthTag,
  type RowDraft,
} from '../marksGrid';
import type { ExamMarksSheet } from '../types/subjectTeacherTypes';
import { QuestionPatternModal } from './QuestionPatternModal';

const BAND_LOOKS: Record<ScoreBandKey, { chip: string; bar: string }> = {
  weak: { chip: 'bg-rose-50 text-rose-600', bar: 'bg-rose-600' },
  average: { chip: 'bg-amber-100 text-amber-800', bar: 'bg-amber-500' },
  good: { chip: 'bg-brand-50 text-brand-700', bar: 'bg-brand-300' },
  high: { chip: 'bg-brand-700 text-white', bar: 'bg-brand-700' },
};

const students = (count: number) => `${count} student${count === 1 ? '' : 's'}`;

export function MarksGrid({
  sheet,
  onUnsavedChange,
  examPicker,
  previousExams,
}: {
  sheet: ExamMarksSheet;
  examPicker: ReactNode;
  /** Earlier exams of this class and subject, oldest first. */
  previousExams: Array<{ title: string; averagePercentage: number }>;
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

  const complete = rows.filter((row) => row.reading.status === 'ready');
  const average = complete.length
    ? Math.round(complete.reduce((sum, row) => sum + (row.reading.percentage ?? 0), 0) / complete.length)
    : null;
  const sectionAverages = columns.map((column, i) => ({
    label: column.label,
    percentage: complete.length
      ? Math.round((complete.reduce((sum, row) => sum + (row.reading.marks[i] ?? 0), 0) / complete.length / column.max) * 100)
      : 0,
  }));
  const before = previousExams.slice(-2).map((e) => `${Math.round(e.averagePercentage)}% in ${e.title}`).join(' and ');
  const asking = openModal === 'publish' || openModal === 'unpublish';

  const mainAction = hasUnsaved
    ? { label: isPublished ? 'Save corrections' : 'Save draft', run: () => void handleSave(), disabled: false }
    : isPublished
      ? { label: 'Unpublish', run: () => setOpenModal('unpublish'), disabled: false }
      : {
          label: 'Publish marks',
          run: () => (missingCount > 0 ? setOpenModal('publish') : void handlePublish()),
          disabled: savedCount === 0,
        };

  return (
    <div className="space-y-5 tabular-nums">
      <header className="flex flex-wrap items-center gap-3">
        <div className="flex-[1_1_280px]">
          <h1 className="text-[28px] leading-tight font-bold tracking-[-0.02em]">
            {exam.subjectName} marks for {exam.className}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {missingCount > 0 ? `${missingCount} of ${students(sheet.students.length)} still need marks. ` : 'Everyone has marks. '}
            {hasUnsaved ? `${changedRows.length} not saved. ` : ''}
            {isPublished ? 'Students and parents can see these marks.' : 'Only staff can see these marks.'}
            {canEdit ? '' : ' You can view them, but not change them.'}
          </p>
        </div>
        {examPicker}
        {canEdit ? (
          <>
            {!isPublished ? (
              <Button size="lg" variant="outline" disabled={isBusy || hasUnsaved} onClick={() => setOpenModal('pattern')}>
                {hasSections ? 'Edit sections' : 'Add sections'}
              </Button>
            ) : null}
            <Button size="lg" className="min-w-32" disabled={isBusy || mainAction.disabled} isLoading={isBusy} onClick={mainAction.run}>
              {mainAction.label}
            </Button>
          </>
        ) : null}
      </header>

      {error ? <AlertBanner variant="error" message={error} /> : null}
      {asking ? (
        <div role="status" className="flex flex-wrap items-center gap-2.5 rounded-[14px] bg-amber-100 py-2 pr-3 pl-[18px] text-sm text-amber-800">
          <span className="flex-[1_1_300px] font-semibold">
            {isPublished
              ? 'Students and parents will stop seeing these marks until you publish them again.'
              : `${students(missingCount)} ${missingCount === 1 ? 'has' : 'have'} no marks yet. They and their parents will see nothing for this exam.`}
          </span>
          <button type="button" disabled={isBusy} onClick={() => setOpenModal(null)} className="h-11 cursor-pointer rounded-[10px] px-3.5 font-semibold hover:bg-amber-200">
            {isPublished ? 'Keep published' : 'Not yet'}
          </button>
          <Button size="lg" isLoading={isBusy} onClick={() => void handlePublish()}>
            {isPublished ? 'Unpublish' : 'Publish marks'}
          </Button>
        </div>
      ) : null}

      <div className="grid items-start gap-6 text-sm lg:grid-cols-[minmax(0,2.4fr)_minmax(270px,1fr)]">
        <Card className="min-w-0 overflow-hidden">
          {canEdit ? (
            <p className="bg-slate-100 px-5 py-3.5 text-slate-700">
              Press Enter to go down a column. You can also paste a column from Excel.
            </p>
          ) : null}
          {sheet.students.length === 0 ? (
            <p className="p-6 text-slate-600">This class has no active students yet.</p>
          ) : (
            <div className="max-h-[740px] overflow-auto">
              <table ref={tableRef} className="w-full min-w-[690px] border-separate border-spacing-0 text-left">
                <thead className="text-[13px] text-slate-600 [&_th]:sticky [&_th]:top-0 [&_th]:z-10 [&_th]:border-b [&_th]:border-slate-300 [&_th]:bg-white [&_th]:px-2 [&_th]:py-2.5 [&_th]:font-semibold">
                  <tr>
                    <th scope="col" className="pl-5!">Student</th>
                    {columns.map((column) => (
                      <th key={column.sectionId ?? 'total'} scope="col" className="text-center whitespace-nowrap">
                        {column.label}
                        <span className="block font-normal">out of {column.max}</span>
                      </th>
                    ))}
                    {hasSections ? (
                      <th scope="col" className="text-center whitespace-nowrap">
                        Total<span className="block font-normal">out of {exam.maxMarks}</span>
                      </th>
                    ) : null}
                    <th scope="col" className="text-center">Absent</th>
                    <th scope="col" className="w-[25%]">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ student, draft, reading, isChanged }, rowIndex) => {
                    const tag = strengthTag(reading, columns);
                    // Only what needs work; the result itself already says how good it is.
                    const weakNote = tag?.text.match(/weak in .*/i)?.[0].replace(/^w/, 'W');
                    const errorAt = reading.cellErrors.findIndex(Boolean);
                    const note =
                      errorAt >= 0
                        ? `${columns[errorAt]!.label}: ${reading.cellErrors[errorAt]}`
                        : reading.status === 'incomplete'
                          ? 'Not finished'
                          : reading.status === 'empty'
                            ? 'No marks yet'
                            : (weakNote ?? '');
                    return (
                      <tr
                        key={student.studentId}
                        className={cn('h-[52px] [&>*]:border-b [&>*]:border-hairline [&>*]:px-2', isChanged ? 'bg-brand-50/60' : 'bg-white')}
                      >
                        <th scope="row" className="pl-5! font-medium">
                          <span className="mr-1.5 inline-block min-w-6 text-[13px] whitespace-nowrap font-normal text-slate-500">{student.rollNumber ?? '–'}</span>
                          {student.fullName}
                        </th>
                        {columns.map((column, columnIndex) => {
                          const cellError = reading.cellErrors[columnIndex];
                          return (
                            <td key={column.sectionId ?? 'total'}>
                              <input
                                data-cell={`${rowIndex}:${columnIndex}`}
                                aria-label={`${student.fullName}, ${column.label}`}
                                aria-invalid={Boolean(cellError)}
                                inputMode="decimal"
                                autoComplete="off"
                                disabled={!canEdit || draft.isAbsent || saveMarks.isPending}
                                value={draft.isAbsent ? '' : (draft.values[columnIndex] ?? '')}
                                onChange={(e) => setCells([{ row: rowIndex, column: columnIndex, value: e.target.value }])}
                                onKeyDown={(e) => moveOnKey(e, rowIndex, columnIndex)}
                                onPaste={(e) => pasteCells(e, rowIndex, columnIndex)}
                                onFocus={(e) => e.target.select()}
                                className={cn(
                                  'mx-auto block h-10 w-16 rounded-lg border text-center text-[15px] focus:ring-2 focus:ring-brand-700/30 focus:outline-none disabled:border-hairline disabled:bg-slate-100',
                                  cellError ? 'border-2 border-rose-600 bg-rose-50' : 'border-slate-400 bg-white focus:border-brand-700',
                                )}
                              />
                            </td>
                          );
                        })}
                        {hasSections ? <td className="text-center font-semibold">{reading.total ?? '–'}</td> : null}
                        <td className="text-center">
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
                            className="size-5 align-middle accent-brand-700"
                          />
                        </td>
                        <td>
                          <div className="flex flex-col items-start gap-px py-1">
                            {reading.status === 'absent' ? (
                              <span className="rounded-[7px] bg-slate-600 px-2 py-0.5 text-[13px] font-semibold text-white">Absent</span>
                            ) : reading.band ? (
                              <span className={cn('rounded-[7px] px-2 py-0.5 text-[13px] font-semibold whitespace-nowrap', BAND_LOOKS[reading.band.key].chip)}>
                                {reading.band.label} {Math.round(reading.percentage ?? 0)}%
                              </span>
                            ) : null}
                            {note ? (
                              <span className={cn('text-[13px]', errorAt >= 0 ? 'font-semibold text-rose-600' : 'text-slate-600')}>{note}</span>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="flex min-w-0 flex-col gap-[26px] p-6">
          <div>
            <h2 className="text-base font-semibold">Class average so far</h2>
            <p className="mt-1 font-display text-[44px] leading-tight font-bold tracking-[-0.03em]">{average === null ? '–' : `${average}%`}</p>
            {before ? <p className="mt-1 text-slate-600">It was {before}.</p> : null}
          </div>
          <div className="flex flex-col gap-3">
            <h3 className="font-sans font-semibold">Students by result</h3>
            {SCORE_BANDS.map((band) => {
              const count = complete.filter((row) => row.reading.band?.key === band.key).length;
              return (
                <Bar key={band.key} label={band.label} detail={band.range} value={String(count)} percent={complete.length ? (count / complete.length) * 100 : 0} color={BAND_LOOKS[band.key].bar} />
              );
            })}
          </div>
          {hasSections ? (
            <div className="flex flex-col gap-3">
              <h3 className="font-sans font-semibold">Average in each section</h3>
              {sectionAverages.map((section) => (
                <Bar key={section.label} label={section.label} value={`${section.percentage}%`} percent={section.percentage} color="bg-brand-600" />
              ))}
            </div>
          ) : null}
        </Card>
      </div>

      {openModal === 'pattern' ? <QuestionPatternModal sheet={sheet} onClose={() => setOpenModal(null)} /> : null}
    </div>
  );
}

function Bar({ label, detail, value, percent, color }: { label: string; detail?: string; value: string; percent: number; color: string }) {
  return (
    <div className="grid grid-cols-[104px_1fr_40px] items-center gap-2.5">
      <span>
        {label}
        {detail ? <span className="block text-[13px] text-slate-600 first-letter:uppercase">{detail}</span> : null}
      </span>
      <span aria-hidden="true" className="h-3.5 overflow-hidden rounded bg-slate-100">
        <span className={cn('block h-full rounded', color)} style={{ width: `${percent}%` }} />
      </span>
      <strong className="text-right font-semibold">{value}</strong>
    </div>
  );
}
