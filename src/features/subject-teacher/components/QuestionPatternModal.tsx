import { useState } from 'react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';
import { readSections, sectionsMax, type SectionDraft } from '../examSections';
import { useSetExamSections } from '../hooks/useSubjectTeacher';
import type { ExamMarksSheet } from '../types/subjectTeacherTypes';
import { ExamSectionsEditor } from './ExamSectionsEditor';

export function QuestionPatternModal({
  sheet,
  onClose,
}: {
  sheet: ExamMarksSheet;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const setSections = useSetExamSections(sheet.exam.id);
  const [drafts, setDrafts] = useState<SectionDraft[]>(
    sheet.sections.map((section) => ({
      label: section.label,
      marksPerQuestion: String(section.marksPerQuestion),
      questionCount: String(section.questionCount),
    })),
  );
  const [error, setError] = useState<string | null>(null);
  const savedCount = sheet.students.filter((s) => s.mark).length;
  const { maxMarks } = sheet.exam;

  const handleSave = async () => {
    const parsed = readSections(drafts);
    if (parsed.error !== null) {
      setError(parsed.error);
      return;
    }
    if (drafts.length > 0 && sectionsMax(drafts) !== maxMarks) {
      setError(`The sections must add up to ${maxMarks} marks, the total of this exam.`);
      return;
    }
    setError(null);
    try {
      await setSections.mutateAsync({ sections: parsed.sections, clearMarks: savedCount > 0 });
      toast({ title: 'Sections saved', description: sheet.exam.title, variant: 'success' });
      onClose();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <Modal
      open
      onOpenChange={(open) => !open && !setSections.isPending && onClose()}
      title="Exam sections"
      description={`${sheet.exam.title} is out of ${maxMarks} marks.`}
    >
      <div className="space-y-4">
        {error ? <AlertBanner variant="error" message={error} /> : null}
        {savedCount > 0 ? (
          <AlertBanner
            variant="warning"
            message={`Marks are saved for ${savedCount} student(s). Changing the sections deletes them, and you will have to enter them again.`}
          />
        ) : null}
        <ExamSectionsEditor value={drafts} onChange={setDrafts} />
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={setSections.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={savedCount > 0 ? 'danger' : 'primary'}
            isLoading={setSections.isPending}
            onClick={() => void handleSave()}
          >
            {savedCount > 0 ? 'Delete marks and save' : 'Save sections'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
