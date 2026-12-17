import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, ClipboardList, List, Plus, Trash2 } from 'lucide-react';
import { ScheduleCalendar } from '@/shared/components/ui/ScheduleCalendar';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AnnouncementsFeedCard } from '@/shared/components/AnnouncementsFeedCard';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { formatDateShort } from '@/shared/lib/formatters';
import { hasSubAdminDept } from '@/shared/types/auth';
import { ExamSectionsEditor } from '@/features/subject-teacher/components/ExamSectionsEditor';
import { readSections, sectionsMax, type SectionDraft } from '@/features/subject-teacher/examSections';
import {
  useAcademicYears,
  useClasses,
  useCreateSchoolExam,
  useDeleteSchoolExam,
  useSchoolExams,
  useStaffList,
  useSubjects,
} from '../hooks/useSchoolAdmin';
import type { SchoolExamItem } from '../types/schoolAdminTypes';

export function ExamTimetablePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const years = useAcademicYears();
  const classes = useClasses();
  const subjects = useSubjects();
  const staff = useStaffList();

  const [filterClassId, setFilterClassId] = useState('');
  const [filterExamType, setFilterExamType] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('calendar');
  const [selectedCalDate, setSelectedCalDate] = useState<string | null>(
    new Date().toISOString().slice(0, 10),
  );

  const exams = useSchoolExams({
    classId: filterClassId || undefined,
    examType: filterExamType || undefined,
  });
  const createExam = useCreateSchoolExam();
  const deleteExam = useDeleteSchoolExam();

  const canManage =
    user?.effectiveRoles.includes('SCHOOL_ADMIN') ||
    user?.effectiveRoles.includes('EXAM_COORDINATOR') ||
    hasSubAdminDept(user, 'exams');

  const [academicYearId, setAcademicYearId] = useState('');
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [examType, setExamType] = useState<SchoolExamItem['examType']>('quarterly');
  const [examDate, setExamDate] = useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('09:30');
  const [endTime, setEndTime] = useState('12:30');
  const [roomNumber, setRoomNumber] = useState('');
  const [invigilatorStaffId, setInvigilatorStaffId] = useState('');
  const [maxMarks, setMaxMarks] = useState(100);
  const [sections, setSections] = useState<SectionDraft[]>([]);
  const examMaxMarks = sections.length > 0 ? sectionsMax(sections) : maxMarks;
  const [chapterTopic, setChapterTopic] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SchoolExamItem | null>(null);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  const effectiveAcademicYearId =
    academicYearId || years.data?.find((y) => y.isCurrent)?.id || years.data?.[0]?.id || '';

  const classMap = useMemo(
    () => new Map((classes.data ?? []).map((c) => [c.id, `Grade ${c.gradeName}-${c.section}`])),
    [classes.data],
  );
  const subjectMap = useMemo(
    () => new Map((subjects.data ?? []).map((s) => [s.id, s.name])),
    [subjects.data],
  );
  const staffMap = useMemo(
    () => new Map((staff.data ?? []).map((s) => [s.id, s.fullName])),
    [staff.data],
  );

  const groupedByDate = useMemo(() => {
    const map = new Map<string, SchoolExamItem[]>();
    for (const ex of exams.data ?? []) {
      const list = map.get(ex.examDate) ?? [];
      list.push(ex);
      map.set(ex.examDate, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [exams.data]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    setSavedMsg(null);
    if (!effectiveAcademicYearId || !classId || !subjectId || title.trim().length < 2) {
      setFormErr('Please select Academic Year, Class, Subject, and enter an Exam Title.');
      return;
    }
    const parsed = readSections(sections);
    if (parsed.error !== null) {
      setFormErr(parsed.error);
      return;
    }
    try {
      await createExam.mutateAsync({
        academicYearId: effectiveAcademicYearId,
        classId,
        subjectId,
        title: title.trim(),
        examType,
        examDate,
        startTime: startTime || null,
        endTime: endTime || null,
        roomNumber: roomNumber.trim() || null,
        invigilatorStaffId: invigilatorStaffId || null,
        maxMarks: examMaxMarks,
        sections: parsed.sections,
        chapterTopic: chapterTopic.trim() || null,
      });
      setTitle('');
      setChapterTopic('');
      setSavedMsg('Saved successfully');
      toast({
        title: 'Saved successfully',
        description: 'Exam added to school-wide exam timetable.',
        variant: 'success',
      });
    } catch (err) {
      setFormErr(getSafeErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteErr(null);
    try {
      await deleteExam.mutateAsync(deleteTarget.id);
      toast({ title: 'Exam Deleted', description: deleteTarget.title, variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteErr(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Examinations"
        title="School-Wide Exam Timetable"
        subtitle="Schedule and manage exams, halls, timings, and invigilators across all classes."
        badge={<Badge tone="indigo">Exam Coordination</Badge>}
      />

      {exams.error ? <AlertBanner variant="error" message={getSafeErrorMessage(exams.error)} /> : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {canManage ? (
          <Card className="lg:col-span-5">
            <CardHeader
              title="Schedule School Exam"
              action={<ClipboardList className="h-4 w-4 text-teal-700" />}
            />
            <CardContent>
              <form onSubmit={(e) => void handleCreate(e)} className="space-y-3">
                {formErr ? <AlertBanner variant="error" message={formErr} /> : null}
                {savedMsg ? <AlertBanner variant="success" message={savedMsg} /> : null}

                <FieldWrapper label="Academic Year" required>
                  <SelectInput
                    value={effectiveAcademicYearId}
                    onChange={(e) => setAcademicYearId(e.target.value)}
                  >
                    <option value="">Select year</option>
                    {(years.data ?? []).map((y) => (
                      <option key={y.id} value={y.id}>
                        {y.name} {y.isCurrent ? '(Current)' : ''}
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>

                <div className="grid grid-cols-2 gap-3">
                  <FieldWrapper label="Class & Section" required>
                    <SelectInput value={classId} onChange={(e) => setClassId(e.target.value)}>
                      <option value="">Select class</option>
                      {(classes.data ?? []).map((c) => (
                        <option key={c.id} value={c.id}>
                          Grade {c.gradeName}-{c.section}
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                  <FieldWrapper label="Subject" required>
                    <SelectInput value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                      <option value="">Select subject</option>
                      {(subjects.data ?? []).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                </div>

                <FieldWrapper label="Exam Title" required>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Quarterly Mathematics Examination"
                  />
                </FieldWrapper>

                <div className="grid grid-cols-3 gap-2">
                  <FieldWrapper label="Exam Type" required>
                    <SelectInput
                      value={examType}
                      onChange={(e) => setExamType(e.target.value as SchoolExamItem['examType'])}
                    >
                      <option value="daily">Daily</option>
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="half_yearly">Half-Yearly</option>
                      <option value="annual">Annual</option>
                    </SelectInput>
                  </FieldWrapper>
                  <FieldWrapper label="Date" required>
                    <Input
                      type="date"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Max Marks" required>
                    <Input
                      type="number"
                      min={1}
                      max={1000}
                      value={examMaxMarks}
                      readOnly={sections.length > 0}
                      onChange={(e) => setMaxMarks(Number(e.target.value))}
                    />
                  </FieldWrapper>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <FieldWrapper label="Start Time">
                    <Input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="End Time">
                    <Input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Room / Hall">
                    <Input
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      placeholder="Hall A"
                    />
                  </FieldWrapper>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <FieldWrapper label="Invigilator (Optional)">
                    <SelectInput
                      value={invigilatorStaffId}
                      onChange={(e) => setInvigilatorStaffId(e.target.value)}
                    >
                      <option value="">Assign later</option>
                      {(staff.data ?? []).map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.fullName}
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                  <FieldWrapper label="Portion / Chapters">
                    <Input
                      value={chapterTopic}
                      onChange={(e) => setChapterTopic(e.target.value)}
                      placeholder="Ch 1–5"
                    />
                  </FieldWrapper>
                </div>

                <ExamSectionsEditor value={sections} onChange={setSections} />

                <Button type="submit" className="w-full" isLoading={createExam.isPending}>
                  <Plus className="h-4 w-4" /> Add to Exam Timetable
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : null}

        <Card className={canManage ? 'lg:col-span-7' : 'lg:col-span-12'}>
          <CardHeader
            title={`Exam Schedule (${exams.data?.length ?? 0})`}
            description="Chronological exam timetable across the entire school."
            action={
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                      viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" /> List
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('calendar')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition ${
                      viewMode === 'calendar' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" /> Calendar
                  </button>
                </div>
                <SelectInput
                  value={filterClassId}
                  onChange={(e) => setFilterClassId(e.target.value)}
                  className="w-36"
                >
                  <option value="">All Classes</option>
                  {(classes.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      Grade {c.gradeName}-{c.section}
                    </option>
                  ))}
                </SelectInput>
                <SelectInput
                  value={filterExamType}
                  onChange={(e) => setFilterExamType(e.target.value)}
                  className="w-36"
                >
                  <option value="">All Types</option>
                  <option value="daily">Daily</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="half_yearly">Half-Yearly</option>
                  <option value="annual">Annual</option>
                </SelectInput>
              </div>
            }
          />
          <CardContent className="space-y-4">
            {viewMode === 'calendar' ? (
              <div className="space-y-4">
                <ScheduleCalendar
                  selectedDate={selectedCalDate}
                  onSelectDate={(iso) => {
                    setSelectedCalDate(iso);
                    if (canManage) setExamDate(iso);
                  }}
                  getEventsForDate={(isoDate) =>
                    (exams.data ?? [])
                      .filter((ex) => ex.examDate === isoDate)
                      .map((ex) => ({
                        id: ex.id,
                        title: `${subjectMap.get(ex.subjectId) ?? 'Exam'} (${classMap.get(ex.classId) ?? ''})`,
                        subtitle: `${ex.startTime}–${ex.endTime}`,
                        tone: 'amber' as const,
                      }))
                  }
                />
                {selectedCalDate ? (
                  <div className="overflow-hidden rounded-xl border border-slate-200/80">
                    <div className="flex items-center justify-between bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700">
                      <span>Exams on {formatDateShort(selectedCalDate)}</span>
                      <span>
                        {(exams.data ?? []).filter((ex) => ex.examDate === selectedCalDate).length} exam(s)
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {(exams.data ?? []).filter((ex) => ex.examDate === selectedCalDate).length === 0 ? (
                        <p className="px-4 py-4 text-center text-xs text-slate-500">
                          No exams scheduled on {formatDateShort(selectedCalDate)}.
                        </p>
                      ) : (
                        (exams.data ?? [])
                          .filter((ex) => ex.examDate === selectedCalDate)
                          .map((ex) => (
                            <div
                              key={ex.id}
                              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                            >
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="text-sm font-semibold text-slate-900">{ex.title}</p>
                                  <Badge tone="teal">{classMap.get(ex.classId) ?? 'Class'}</Badge>
                                  <Badge tone="indigo">{subjectMap.get(ex.subjectId) ?? 'Subject'}</Badge>
                                </div>
                                <p className="mt-0.5 text-slate-500">
                                  {ex.startTime && ex.endTime ? `${ex.startTime}–${ex.endTime} • ` : ''}
                                  {ex.roomNumber ? `Room: ${ex.roomNumber} • ` : ''}
                                  Max {ex.maxMarks} marks
                                  {ex.invigilatorStaffId
                                    ? ` • Invigilator: ${staffMap.get(ex.invigilatorStaffId) ?? 'Assigned'}`
                                    : ''}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Badge tone="amber" className="capitalize">
                                  {ex.examType.replace('_', ' ')}
                                </Badge>
                                {canManage ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-rose-600 hover:bg-rose-50"
                                    onClick={() => {
                                      setDeleteErr(null);
                                      setDeleteTarget(ex);
                                    }}
                                    aria-label="Delete exam"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                ) : null}
                              </div>
                            </div>
                          ))
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : exams.isLoading ? (
              <SkeletonBlock className="h-36" />
            ) : groupedByDate.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                No exams scheduled matching your filters.
              </p>
            ) : (
              groupedByDate.map(([dateStr, items]) => (
                <div
                  key={dateStr}
                  className="overflow-hidden rounded-xl border border-slate-200/80"
                >
                  <div className="flex items-center justify-between bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700">
                    <span>{formatDateShort(dateStr)}</span>
                    <span>{items.length} exam(s)</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {items.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-semibold text-slate-900">{ex.title}</p>
                            <Badge tone="teal">{classMap.get(ex.classId) ?? 'Class'}</Badge>
                            <Badge tone="indigo">{subjectMap.get(ex.subjectId) ?? 'Subject'}</Badge>
                          </div>
                          <p className="mt-0.5 text-slate-500">
                            {ex.startTime && ex.endTime ? `${ex.startTime}–${ex.endTime} • ` : ''}
                            {ex.roomNumber ? `Room: ${ex.roomNumber} • ` : ''}
                            Max {ex.maxMarks} marks
                            {ex.invigilatorStaffId
                              ? ` • Invigilator: ${staffMap.get(ex.invigilatorStaffId) ?? 'Assigned'}`
                              : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge tone="amber" className="capitalize">
                            {ex.examType.replace('_', ' ')}
                          </Badge>
                          {user?.effectiveRoles.includes('EXAM_COORDINATOR') ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                navigate(`/subject-teacher/marks?examId=${encodeURIComponent(ex.id)}`)
                              }
                            >
                              Marks
                            </Button>
                          ) : null}
                          {canManage ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-rose-600 hover:bg-rose-50"
                              onClick={() => {
                                setDeleteErr(null);
                                setDeleteTarget(ex);
                              }}
                              aria-label="Delete exam"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <AnnouncementsFeedCard />

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Scheduled Exam"
        itemName={deleteTarget?.title ?? ''}
        error={deleteErr}
        isLoading={deleteExam.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
