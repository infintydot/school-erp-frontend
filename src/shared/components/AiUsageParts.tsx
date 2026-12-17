import { RankedBars } from '@/shared/components/charts/UsageCharts';
import { formatCount } from '@/shared/components/charts/usageFormat';
import type { AiTopicUsage } from '@/shared/types/aiUsage';

/** The chapters asked about most, as a ranked list. */
export function MostAskedTopics({
  topics,
  showSubject = false,
  showStudents = true,
}: {
  topics: AiTopicUsage[];
  showSubject?: boolean;
  showStudents?: boolean;
}) {
  return (
    <RankedBars
      items={topics.map((topic) => ({
        key: `${topic.subjectName}:${topic.topic}`,
        label: topic.topic,
        value: topic.questions,
        hint: [
          showSubject ? topic.subjectName : null,
          showStudents ? `${formatCount(topic.students)} ${topic.students === 1 ? 'student' : 'students'}` : null,
        ]
          .filter(Boolean)
          .join(', '),
      }))}
      format={(value) => `${formatCount(value)} ${value === 1 ? 'question' : 'questions'}`}
      emptyText="No questions in this period."
    />
  );
}

export function TopicTags({ topics }: { topics: string[] }) {
  if (topics.length === 0) return <span className="text-slate-400">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {topics.map((topic) => (
        <span key={topic} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
          {topic}
        </span>
      ))}
    </div>
  );
}
