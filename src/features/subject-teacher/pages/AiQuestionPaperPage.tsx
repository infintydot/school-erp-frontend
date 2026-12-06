import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Printer, Sparkles } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { useGenerateQuestionPaper, useQuestionBank } from '../hooks/useSubjectTeacher';
import {
  aiQuestionPaperSchema,
  type AiQuestionPaperInput,
} from '../schemas/subjectTeacherSchemas';
import type { GeneratedQuestionPaper } from '../types/subjectTeacherTypes';

export function AiQuestionPaperPage() {
  const { toast } = useToast();
  const bank = useQuestionBank();
  const generatePaper = useGenerateQuestionPaper();
  const [activePaper, setActivePaper] = useState<GeneratedQuestionPaper | null>(null);

  const form = useForm<AiQuestionPaperInput>({
    resolver: zodResolver(aiQuestionPaperSchema),
    defaultValues: {
      subjectName: 'Mathematics',
      gradeLabel: '10-A',
      chapters: 'Quadratic Equations, Arithmetic Progressions',
      difficulty: 'medium',
      totalMarks: 50,
    },
  });

  const onSubmit = async (vals: AiQuestionPaperInput) => {
    const paper = await generatePaper.mutateAsync(vals);
    setActivePaper(paper);
    toast({
      title: 'Question Paper Generated',
      description: 'Saved to your Question Bank (local adapter — TODO: wire backend endpoint).',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Question Paper Generator"
        subtitle="Select subject, chapters, and difficulty level to generate formatted test papers and save to your Question Bank."
        badge={<Badge tone="indigo">AI Enabled</Badge>}
      />

      <AlertBanner
        variant="info"
        message="This module uses a typed local adapter (// TODO: wire backend endpoint POST /api/v1/teachers/question-papers/generate) until exposed in openapi.json."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Paper Blueprint" action={<Sparkles className="h-4 w-4 text-indigo-600" />} />
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3" noValidate>
              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper label="Subject" required error={form.formState.errors.subjectName?.message}>
                  <Input {...form.register('subjectName')} />
                </FieldWrapper>
                <FieldWrapper label="Grade / Class" required error={form.formState.errors.gradeLabel?.message}>
                  <Input {...form.register('gradeLabel')} />
                </FieldWrapper>
              </div>
              <FieldWrapper label="Chapters / Topics" required error={form.formState.errors.chapters?.message}>
                <Input {...form.register('chapters')} />
              </FieldWrapper>
              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper label="Difficulty" required>
                  <SelectInput {...form.register('difficulty')}>
                    <option value="easy">Easy (Foundation)</option>
                    <option value="medium">Medium (Standard)</option>
                    <option value="hard">Hard (Board Prep)</option>
                    <option value="hots">HOTS (90+ Challenge)</option>
                  </SelectInput>
                </FieldWrapper>
                <FieldWrapper label="Total Marks" required error={form.formState.errors.totalMarks?.message}>
                  <Input type="number" {...form.register('totalMarks', { valueAsNumber: true })} />
                </FieldWrapper>
              </div>
              <Button type="submit" className="w-full" isLoading={generatePaper.isPending}>
                <Sparkles className="h-4 w-4" /> Generate Formatted Paper
              </Button>
            </form>

            {(bank.data ?? []).length > 0 ? (
              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-600">Saved Question Bank</p>
                {(bank.data ?? []).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActivePaper(p)}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-left text-xs hover:bg-slate-50 cursor-pointer"
                  >
                    <span className="font-semibold text-slate-800">{p.title}</span>
                    <Badge tone="teal">{p.totalMarks}M</Badge>
                  </button>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title={activePaper ? activePaper.title : 'Formatted Preview'}
            action={
              activePaper ? (
                <Button size="sm" variant="outline" onClick={() => window.print()}>
                  <Printer className="h-3.5 w-3.5" /> Print / PDF
                </Button>
              ) : null
            }
          />
          <CardContent>
            {!activePaper ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Configure chapters and click Generate to preview your formatted exam paper.
              </p>
            ) : (
              <div className="space-y-5 rounded-xl border border-slate-200 bg-[#fdfcf9] p-6">
                <div className="border-b border-slate-200 pb-3 text-center">
                  <h3 className="text-base font-bold text-slate-900">{activePaper.title}</h3>
                  <p className="text-xs text-slate-500">
                    Chapters: {activePaper.chapters} • Max Marks: {activePaper.totalMarks}
                  </p>
                </div>
                {activePaper.sections.map((sec, idx) => (
                  <div key={idx} className="space-y-2">
                    <h4 className="text-xs font-bold tracking-wide text-teal-900 uppercase">
                      {sec.heading}
                    </h4>
                    <ol className="space-y-2 pl-4 text-sm text-slate-800">
                      {sec.questions.map((q) => (
                        <li key={q.qNo} className="flex justify-between gap-4">
                          <span>
                            {q.qNo}. {q.text}
                          </span>
                          <span className="shrink-0 font-mono text-xs font-semibold text-slate-500">
                            [{q.marks}M]
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
