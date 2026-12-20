export interface PaperQuestion {
  text: string;
  marks: number;
}

export interface QuestionPaper {
  id: string;
  title: string;
  subject: string;
  className: string;
  chapters: string;
  sections: PaperQuestion[][];
}

export const SECTION_NAMES = ['A', 'B', 'C', 'D', 'E', 'F'];

export function paperTotal(paper: Pick<QuestionPaper, 'sections'>): number {
  return paper.sections.flat().reduce((total, q) => total + (Number.isFinite(q.marks) ? q.marks : 0), 0);
}

/** Empty questions of 1, 2 and 5 marks that add up to the total. The teacher writes the questions. */
export function emptySections(total: number): PaperQuestion[][] {
  const fives = Math.floor((total * 0.4) / 5);
  const twos = Math.floor((total - fives * 5) * 0.65 / 2);
  const ones = total - fives * 5 - twos * 2;
  return [
    [ones, 1],
    [twos, 2],
    [fives, 5],
  ]
    .filter(([count]) => count! > 0)
    .map(([count, marks]) => Array.from({ length: count! }, () => ({ text: '', marks: marks! })));
}

const key = (userId: string) => `question-papers:${userId}`;

/** Papers live in this browser only. The server has no place for them yet. */
export function readPapers(userId: string): QuestionPaper[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key(userId)) ?? '[]');
    return Array.isArray(saved) ? (saved as QuestionPaper[]) : [];
  } catch {
    return [];
  }
}

/** False when the browser has no room or does not allow saving. */
export function savePapers(userId: string, papers: QuestionPaper[]): boolean {
  try {
    localStorage.setItem(key(userId), JSON.stringify(papers));
    return true;
  } catch {
    return false;
  }
}
