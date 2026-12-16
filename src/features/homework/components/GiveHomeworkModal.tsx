import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { localIsoDate } from '../homeworkFormat';
import type { HomeworkTarget } from '../homeworkTypes';
import { useCreateHomework } from '../useHomework';

const schema = z.object({
  target: z.string().min(1, 'Select a class and subject'),
  title: z.string().trim().min(3, 'Enter at least 3 characters').max(160),
  description: z.string().trim().min(5, 'Enter at least 5 characters').max(3000),
  dueDate: z
    .string()
    .min(1, 'Select a due date')
    .refine((value) => value >= localIsoDate(), 'Due date cannot be in the past'),
  maxMarks: z
    .string()
    .refine(
      (value) => value === '' || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 1000),
      'Enter a whole number from 1 to 1000, or leave empty',
    ),
});
type FormValues = z.infer<typeof schema>;

export function GiveHomeworkModal({
  targets,
  onClose,
}: {
  targets: HomeworkTarget[];
  onClose: () => void;
}) {
  const { toast } = useToast();
  const create = useCreateHomework();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      target: targets.length === 1 ? '0' : '',
      title: '',
      description: '',
      dueDate: localIsoDate(1),
      maxMarks: '',
    },
  });
  const { errors } = form.formState;

  const onSubmit = async (values: FormValues) => {
    setFormError(null);
    const { classId, subjectId, gradeName, section } = targets[Number(values.target)]!;
    try {
      await create.mutateAsync({
        classId,
        subjectId,
        title: values.title,
        description: values.description,
        dueDate: values.dueDate,
        maxMarks: values.maxMarks === '' ? null : Number(values.maxMarks),
      });
      toast({
        title: 'Homework given',
        description: `${values.title} is now visible to Grade ${gradeName}-${section}.`,
        variant: 'success',
      });
      onClose();
    } catch (err) {
      setFormError(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <Modal open onOpenChange={(open) => !open && !create.isPending && onClose()} title="Give Homework">
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {formError ? <AlertBanner variant="error" message={formError} /> : null}
        <FieldWrapper label="Class and subject" htmlFor="hw-target" required error={errors.target?.message}>
          <SelectInput id="hw-target" hasError={Boolean(errors.target)} {...form.register('target')}>
            <option value="">Select class and subject</option>
            {targets.map((target, index) => (
              <option key={`${target.classId}-${target.subjectId}`} value={String(index)}>
                Grade {target.gradeName}-{target.section} • {target.subjectName}
              </option>
            ))}
          </SelectInput>
        </FieldWrapper>
        <FieldWrapper label="Title" htmlFor="hw-title" required error={errors.title?.message}>
          <Input
            id="hw-title"
            maxLength={160}
            placeholder="Exercise 4.2, Q1 to Q10"
            hasError={Boolean(errors.title)}
            {...form.register('title')}
          />
        </FieldWrapper>
        <FieldWrapper
          label="Instructions"
          htmlFor="hw-description"
          required
          error={errors.description?.message}
        >
          <Textarea
            id="hw-description"
            maxLength={3000}
            placeholder="Solve in your notebook and show each step."
            hasError={Boolean(errors.description)}
            {...form.register('description')}
          />
        </FieldWrapper>
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldWrapper label="Due date" htmlFor="hw-due" required error={errors.dueDate?.message}>
            <Input
              id="hw-due"
              type="date"
              min={localIsoDate()}
              hasError={Boolean(errors.dueDate)}
              {...form.register('dueDate')}
            />
          </FieldWrapper>
          <FieldWrapper
            label="Maximum marks"
            htmlFor="hw-marks"
            hint="Leave empty for feedback only"
            error={errors.maxMarks?.message}
          >
            <Input
              id="hw-marks"
              inputMode="numeric"
              placeholder="Optional"
              hasError={Boolean(errors.maxMarks)}
              {...form.register('maxMarks')}
            />
          </FieldWrapper>
        </div>
        <Button type="submit" size="lg" className="w-full" isLoading={create.isPending}>
          <Send className="h-4 w-4" /> Give Homework
        </Button>
      </form>
    </Modal>
  );
}
