import { scoreBandOf, type ScoreBand } from '@/shared/lib/scoreBands';
import type { ExamMarksSheet, MarksSheetStudent } from './types/subjectTeacherTypes';

/** One marks box per student: a section, or the single total when the exam has no sections. */
export interface MarksColumn {
  sectionId: string | null;
  label: string;
  max: number;
  marksPerQuestion: number;
  questionCount: number;
}

export interface RowDraft {
  /** One text value per column. */
  values: string[];
  isAbsent: boolean;
}

export interface RowReading {
  status: 'empty' | 'incomplete' | 'invalid' | 'absent' | 'ready';
  cellErrors: Array<string | null>;
  marks: Array<number | null>;
  /** Sum of the valid boxes so far, or null when nothing is typed. */
  total: number | null;
  /** Set once every box is valid. */
  percentage: number | null;
  band: ScoreBand | null;
}

export function columnsOf(sheet: ExamMarksSheet): MarksColumn[] {
  if (sheet.sections.length === 0) {
    return [
      {
        sectionId: null,
        label: 'Marks',
        max: sheet.exam.maxMarks,
        marksPerQuestion: 0,
        questionCount: 0,
      },
    ];
  }
  return sheet.sections.map(({ id, maxMarks, ...section }) => ({
    ...section,
    sectionId: id,
    max: maxMarks,
  }));
}

export function savedDraft(student: MarksSheetStudent, columns: readonly MarksColumn[]): RowDraft {
  const mark = student.mark;
  if (!mark || mark.isAbsent) {
    return { values: columns.map(() => ''), isAbsent: mark?.isAbsent ?? false };
  }
  return {
    isAbsent: false,
    values: columns.map((column) => {
      const marks =
        column.sectionId === null
          ? mark.marksObtained
          : mark.sectionMarks.find((s) => s.sectionId === column.sectionId)?.marksObtained;
      return marks === undefined ? '' : String(marks);
    }),
  };
}

export function isSameDraft(a: RowDraft, b: RowDraft): boolean {
  if (a.isAbsent || b.isAbsent) return a.isAbsent === b.isAbsent;
  return a.values.every((value, i) => value.trim() === b.values[i]);
}

function readCell(text: string, column: MarksColumn): { marks: number | null; error: string | null } {
  const trimmed = text.trim();
  if (trimmed === '') return { marks: null, error: null };
  const marks = Number(trimmed);
  if (!Number.isFinite(marks) || marks < 0) return { marks: null, error: 'Enter a number' };
  if (marks > column.max) return { marks: null, error: `Maximum is ${column.max}` };
  if (column.sectionId !== null && marks % 0.25 !== 0) {
    return { marks: null, error: 'Use steps of 0.25' };
  }
  return { marks, error: null };
}

export function readRow(
  draft: RowDraft,
  columns: readonly MarksColumn[],
  maxMarks: number,
): RowReading {
  if (draft.isAbsent) {
    return {
      status: 'absent',
      cellErrors: columns.map(() => null),
      marks: columns.map(() => null),
      total: null,
      percentage: null,
      band: null,
    };
  }
  const cells = columns.map((column, i) => readCell(draft.values[i] ?? '', column));
  const marks = cells.map((cell) => cell.marks);
  const filled = marks.filter((value) => value !== null);
  const hasError = cells.some((cell) => cell.error);
  const status = hasError
    ? 'invalid'
    : filled.length === 0
      ? 'empty'
      : filled.length < columns.length
        ? 'incomplete'
        : 'ready';
  const total = filled.length > 0 ? filled.reduce((sum, value) => sum + value, 0) : null;
  const percentage = status === 'ready' && total !== null ? (total / maxMarks) * 100 : null;
  return {
    status,
    cellErrors: cells.map((cell) => cell.error),
    marks,
    total,
    percentage,
    band: percentage === null ? null : scoreBandOf(percentage),
  };
}

/** "7 marks in a 5-mark section" reads as 1.4 correct answers. */
export function correctCount(marks: number, column: MarksColumn): number {
  return Math.round((marks / column.marksPerQuestion) * 10) / 10;
}

/** A section at half marks or less needs work. */
const WEAK_SECTION_PERCENTAGE = 50;
const STRONG_SECTION_PERCENTAGE = 86;

export interface StrengthTag {
  text: string;
  tone: 'rose' | 'amber' | 'emerald' | 'slate';
}

/** Where the student gains or loses marks. Needs sections and a complete row. */
export function strengthTag(reading: RowReading, columns: readonly MarksColumn[]): StrengthTag | null {
  if (reading.band === null || columns[0]?.sectionId === null) return null;
  const strong: string[] = [];
  const weak: string[] = [];
  columns.forEach((column, i) => {
    const percentage = ((reading.marks[i] ?? 0) / column.max) * 100;
    if (percentage <= WEAK_SECTION_PERCENTAGE) weak.push(column.label);
    else if (percentage >= STRONG_SECTION_PERCENTAGE) strong.push(column.label);
  });

  if (weak.length === columns.length) return { text: 'Weak in all sections', tone: 'rose' };
  if (weak.length > 0) {
    const strongText = strong.length > 0 ? `Strong in ${strong.join(', ')}; weak` : 'Weak';
    return { text: `${strongText} in ${weak.join(', ')}`, tone: 'amber' };
  }
  if (reading.band.key === 'high') return { text: 'Topper', tone: 'emerald' };
  return strong.length > 0
    ? { text: `Strong in ${strong.join(', ')}`, tone: 'emerald' }
    : { text: 'Steady', tone: 'slate' };
}

/** Cells copied from Excel or Google Sheets: tabs between columns, new lines between rows. */
export function parsePastedCells(text: string): string[][] {
  return text
    .replace(/\r/g, '')
    .replace(/\n$/, '')
    .split('\n')
    .map((line) => line.split('\t').map((cell) => cell.trim()));
}
