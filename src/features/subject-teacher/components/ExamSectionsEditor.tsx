import { ListPlus, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/FormControls';
import { DEFAULT_SECTIONS, sectionMax, sectionsMax, type SectionDraft } from '../examSections';

const MAX_SECTIONS = 10;

/** Optional question pattern of an exam. An empty list means one total per student. */
export function ExamSectionsEditor({
  value,
  onChange,
}: {
  value: SectionDraft[];
  onChange: (sections: SectionDraft[]) => void;
}) {
  if (value.length === 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-slate-300 p-3">
        <p className="text-xs text-slate-600">
          Split marks by question type to see where each student loses marks.
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onChange(DEFAULT_SECTIONS.map((section) => ({ ...section })))}
        >
          <ListPlus className="h-3.5 w-3.5" /> Add sections
        </Button>
      </div>
    );
  }

  const update = (index: number, change: Partial<SectionDraft>) =>
    onChange(value.map((section, i) => (i === index ? { ...section, ...change } : section)));

  return (
    <fieldset className="space-y-2 rounded-lg border border-slate-200 p-3">
      <legend className="px-1 text-[13px] font-medium text-slate-700">Sections</legend>
      <div className="grid grid-cols-[1fr_4.5rem_4.5rem_3rem_2rem] items-center gap-2 text-[11px] font-medium text-slate-500">
        <span>Name</span>
        <span>Marks each</span>
        <span>Questions</span>
        <span className="text-right">Total</span>
        <span />
      </div>
      {value.map((section, index) => (
        <div
          key={index}
          className="grid grid-cols-[1fr_4.5rem_4.5rem_3rem_2rem] items-center gap-2"
        >
          <Input
            aria-label={`Section ${index + 1} name`}
            value={section.label}
            maxLength={60}
            placeholder="5-Mark"
            onChange={(e) => update(index, { label: e.target.value })}
          />
          <Input
            aria-label={`Section ${index + 1} marks for each question`}
            inputMode="decimal"
            value={section.marksPerQuestion}
            onChange={(e) => update(index, { marksPerQuestion: e.target.value })}
          />
          <Input
            aria-label={`Section ${index + 1} number of questions`}
            inputMode="numeric"
            value={section.questionCount}
            onChange={(e) => update(index, { questionCount: e.target.value })}
          />
          <span className="text-right font-mono text-xs text-slate-700">{sectionMax(section)}</span>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="px-1.5"
            aria-label={`Remove section ${section.label || index + 1}`}
            onClick={() => onChange(value.filter((_, i) => i !== index))}
          >
            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={value.length >= MAX_SECTIONS}
          onClick={() => onChange([...value, { label: '', marksPerQuestion: '', questionCount: '' }])}
        >
          <Plus className="h-3.5 w-3.5" /> Add section
        </Button>
        <span className="text-xs font-semibold text-slate-900">
          Exam total: {sectionsMax(value)} marks
        </span>
      </div>
      <p className="text-[11px] leading-snug text-slate-500">
        Count only the questions a student answers. For “any 4 of 6”, enter 4.
      </p>
    </fieldset>
  );
}
