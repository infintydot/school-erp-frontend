export type ScoreBandKey = 'weak' | 'average' | 'good' | 'high';

export interface ScoreBand {
  key: ScoreBandKey;
  label: string;
  range: string;
  min: number;
  tone: 'rose' | 'amber' | 'teal' | 'emerald';
}

/** Same limits as the backend's teachers/bucketing.ts. Change both together. */
export const SCORE_BANDS: readonly ScoreBand[] = [
  { key: 'weak', label: 'Weak', range: 'below 40%', min: 0, tone: 'rose' },
  { key: 'average', label: 'Average', range: '40–65%', min: 40, tone: 'amber' },
  { key: 'good', label: 'Good', range: '66–85%', min: 66, tone: 'teal' },
  { key: 'high', label: 'High', range: '86% and above', min: 86, tone: 'emerald' },
];

export function scoreBandOf(percentage: number): ScoreBand {
  // The backend rounds to 2 decimals before grouping, so do the same here.
  const rounded = Math.round(percentage * 100) / 100;
  return [...SCORE_BANDS].reverse().find((band) => rounded >= band.min) ?? SCORE_BANDS[0]!;
}
