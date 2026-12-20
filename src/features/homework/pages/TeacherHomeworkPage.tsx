import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { DataTable, EmptyLine, ListFoot, Meter, NameCell, Note, Panel, Row } from '@/shared/components/ui/Kit';
import { cn } from '@/shared/lib/cn';
import { formatDateShort } from '@/shared/lib/formatters';
import { classLabel, plural } from '@/shared/lib/labels';
import { GiveHomeworkModal } from '../components/GiveHomeworkModal';
import { localIsoDate } from '../homeworkFormat';
import { useHomeworkTargets, useTeacherHomework } from '../useHomework';

export function TeacherHomeworkPage() {
  const targets = useHomeworkTargets();
  const [searchParams] = useSearchParams();
  const [chosenFilter, setFilter] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [giving, setGiving] = useState(false);

  // Opened from a class, the list starts on that class and subject.
  const linked = (targets.data ?? []).findIndex((t) => t.classId === searchParams.get('classId') && t.subjectId === searchParams.get('subjectId'));
  const filter = chosenFilter ?? (linked >= 0 ? String(linked) : '');
  const selected = filter === '' ? undefined : targets.data?.[Number(filter)];
  const homework = useTeacherHomework({ classId: selected?.classId, subjectId: selected?.subjectId, page });
  const items = homework.data?.items ?? [];
  const lastPage = homework.data ? Math.max(1, Math.ceil(homework.data.total / homework.data.pageSize)) : 1;
  const noTargets = targets.data?.length === 0;
  const waiting = items.reduce((total, item) => total + item.toReviewCount, 0);
  const error = targets.error ?? homework.error;
  const today = localIsoDate();

  return (
    <div className="space-y-5">
      <PageHeader
        title="Homework"
        actions={
          <>
            {targets.data && targets.data.length > 1 ? (
              <div className="w-48">
                <SelectInput
                  aria-label="Class and subject"
                  className="h-11"
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All classes</option>
                  {targets.data.map((t, index) => (
                    <option key={`${t.classId}-${t.subjectId}`} value={String(index)}>
                      {classLabel(t)} {t.subjectName}
                    </option>
                  ))}
                </SelectInput>
              </div>
            ) : null}
            <Button size="lg" disabled={!targets.data || noTargets} onClick={() => setGiving(true)}>
              <Plus className="size-[18px]" /> Give homework
            </Button>
          </>
        }
      />
      {error ? <AlertBanner variant="error" message={getSafeErrorMessage(error)} /> : null}
      {noTargets ? <Note>No class and subject are set yet. The school office chooses who teaches what.</Note> : null}

      <Panel flush title={waiting > 0 ? `${waiting} waiting for your review` : 'Nothing is waiting for your review'}>
        {homework.isLoading ? (
          <SkeletonBlock className="m-5 h-40" />
        ) : items.length === 0 ? (
          <EmptyLine>No homework here yet. What you give shows here with the work handed in.</EmptyLine>
        ) : (
          <>
            <DataTable
              min={640}
              columns={[
                { label: 'Homework', width: 38 },
                { label: 'Due', width: 18 },
                { label: 'Handed in', width: 26 },
                { label: '', width: 18, align: 'right' },
              ]}
            >
              {items.map((item) => (
                <Row key={item.id}>
                  <NameCell name={item.title} detail={`${classLabel(item)} ${item.subjectName}, ${item.maxMarks === null ? 'feedback only' : `out of ${item.maxMarks}`}`} />
                  <td className={cn('whitespace-nowrap', item.dueDate === today && 'font-semibold')}>{item.dueDate === today ? 'Today' : formatDateShort(item.dueDate)}</td>
                  <td>
                    {item.submittedCount} of {item.classSize}
                    {item.returnedCount > 0 ? <span className="text-slate-600">, {item.returnedCount} sent back</span> : null}
                    <Meter
                      className="mt-1.5 h-1.5"
                      percent={item.classSize > 0 ? (item.submittedCount / item.classSize) * 100 : 0}
                      label={`${item.submittedCount} of ${item.classSize} handed in, ${item.reviewedCount} reviewed`}
                    />
                  </td>
                  <td className="text-right">
                    <Link
                      to={`/subject-teacher/homework/${item.id}`}
                      aria-label={`${item.toReviewCount > 0 ? 'Review' : 'Open'} ${item.title}`}
                      className={cn(
                        'inline-flex h-10 items-center rounded-[10px] px-4 font-semibold whitespace-nowrap',
                        item.toReviewCount > 0 ? 'bg-brand-700 text-white hover:bg-brand-800' : 'border border-slate-300 bg-white text-brand-700 hover:bg-slate-50',
                      )}
                    >
                      {item.toReviewCount > 0 ? `Review ${item.toReviewCount}` : 'Open'}
                    </Link>
                  </td>
                </Row>
              ))}
            </DataTable>
            <ListFoot
              action={
                <>
                  {page > 1 ? (
                    <Button variant="outline" onClick={() => setPage(page - 1)}>
                      Back
                    </Button>
                  ) : null}
                  {page < lastPage ? (
                    <Button variant="outline" onClick={() => setPage(page + 1)}>
                      Next
                    </Button>
                  ) : null}
                </>
              }
            >
              {lastPage > 1 ? `Page ${page} of ${lastPage}` : plural(homework.data?.total ?? 0, 'piece')}
            </ListFoot>
          </>
        )}
      </Panel>

      {giving && targets.data ? <GiveHomeworkModal targets={targets.data} onClose={() => setGiving(false)} /> : null}
    </div>
  );
}
