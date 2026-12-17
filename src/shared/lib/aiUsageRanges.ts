import type { AiUsageRange } from '@/shared/types/aiUsage';

export const AI_USAGE_RANGES: ReadonlyArray<{ value: AiUsageRange; label: string }> = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
  { value: 'contract', label: 'This contract' },
];
