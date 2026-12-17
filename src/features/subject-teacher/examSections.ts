import type { ExamSectionInput } from './schemas/subjectTeacherSchemas';

/** Text fields, so a box can be empty while the teacher types. */
export interface SectionDraft {
  label: string;
  marksPerQuestion: string;
  questionCount: string;
}

export const DEFAULT_SECTIONS: readonly SectionDraft[] = [
  { label: '1-Mark', marksPerQuestion: '1', questionCount: '10' },
  { label: '2-Mark', marksPerQuestion: '2', questionCount: '10' },
  { label: '5-Mark', marksPerQuestion: '5', questionCount: '4' },
];

export function sectionMax(draft: SectionDraft): number {
  const max = Number(draft.marksPerQuestion) * Number(draft.questionCount);
  return Number.isFinite(max) && max > 0 ? max : 0;
}

export function sectionsMax(drafts: readonly SectionDraft[]): number {
  return drafts.reduce((sum, draft) => sum + sectionMax(draft), 0);
}

export function readSections(
  drafts: readonly SectionDraft[],
): { sections: ExamSectionInput[]; error: null } | { sections: null; error: string } {
  const sections = drafts.map((draft) => ({
    label: draft.label.trim(),
    marksPerQuestion: Number(draft.marksPerQuestion),
    questionCount: Number(draft.questionCount),
  }));
  const fail = (error: string) => ({ sections: null, error });
  if (sections.some((s) => !s.label)) return fail('Give every section a name.');
  if (new Set(sections.map((s) => s.label.toLowerCase())).size !== sections.length) {
    return fail('Two sections have the same name.');
  }
  if (sections.some((s) => !(s.marksPerQuestion > 0) || s.marksPerQuestion % 0.25 !== 0)) {
    return fail('Marks for each question must be above 0, in steps of 0.25.');
  }
  if (sections.some((s) => !Number.isInteger(s.questionCount) || s.questionCount < 1)) {
    return fail('Enter how many questions students answer in each section.');
  }
  return { sections, error: null };
}
