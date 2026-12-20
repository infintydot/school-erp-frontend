import { useState } from 'react';
import { Phone, Search } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { cn } from '@/shared/lib/cn';
import { getPermissionGrantLabel, getRoleLabel, STAFF_ROLES } from '@/shared/types/auth';
import type { ClassSectionItem, StaffMemberItem, SubjectItem, TeacherAssignmentItem } from '../../types/schoolAdminTypes';
import { Detail, PersonHeader } from './PersonPanel';

const PAGE_SIZE = 10;

interface Teaching {
  classTeacherOf: string[];
  subjects: Array<{ name: string; classes: string[] }>;
}

/** "11-A" with a hyphen that never breaks across two lines. */
const classLabel = (c: ClassSectionItem) => `${c.gradeName}\u2011${c.section}`;

function teachingOf(
  staffId: string,
  classes: ClassSectionItem[],
  subjects: SubjectItem[],
  mappings: TeacherAssignmentItem[],
): Teaching {
  const classNames = new Map(classes.map((c) => [c.id, classLabel(c)]));
  const bySubject = new Map<string, string[]>();
  for (const m of mappings) {
    const className = classNames.get(m.classId);
    if (m.staffId !== staffId || !className) continue;
    bySubject.set(m.subjectId, [...(bySubject.get(m.subjectId) ?? []), className]);
  }
  return {
    classTeacherOf: classes.filter((c) => c.classTeacherStaffId === staffId).map(classLabel),
    subjects: [...bySubject].map(([id, names]) => ({
      name: subjects.find((s) => s.id === id)?.name ?? 'Subject',
      classes: names,
    })),
  };
}

export interface StaffActions {
  onDocuments?: (staff: StaffMemberItem) => void;
  /** Only for people whose extra roles this user may change. */
  onRoles?: (staff: StaffMemberItem) => void;
  onPermissions?: (staff: StaffMemberItem) => void;
  onDelete?: (staff: StaffMemberItem) => void;
}

export function StaffTab({
  staff,
  classes,
  subjects,
  mappings,
  canHaveExtraRoles,
  onDocuments,
  onRoles,
  onPermissions,
  onDelete,
}: StaffActions & {
  staff: StaffMemberItem[] | undefined;
  classes: ClassSectionItem[];
  subjects: SubjectItem[];
  mappings: TeacherAssignmentItem[];
  canHaveExtraRoles: (staff: StaffMemberItem) => boolean;
}) {
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);

  if (!staff) return <SkeletonBlock className="h-[600px]" />;

  const query = search.trim().toLowerCase();
  const found = staff.filter(
    (s) =>
      (!role || [s.primaryRole, ...s.secondaryRoles].some((r) => r === role)) &&
      [s.fullName, s.designation, s.employeeCode, s.email, s.phone ?? ''].some((v) => v.toLowerCase().includes(query)),
  );
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const start = current * PAGE_SIZE;
  const rows = found.slice(start, start + PAGE_SIZE);
  const picked = rows.find((s) => s.id === pickedId) ?? rows[0];
  const teaching = picked ? teachingOf(picked.id, classes, subjects, mappings) : null;
  const rolesInUse = STAFF_ROLES.filter((r) => staff.some((s) => s.primaryRole === r || s.secondaryRoles.includes(r)));
  const documents = picked ? (picked.documentsCount ?? picked.documents?.length ?? 0) : 0;

  return (
    <div className="grid items-start gap-6 text-sm tabular-nums lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
      <Card className="min-w-0 overflow-hidden">
        <div className="flex flex-wrap gap-3 px-5 py-4">
          <label className="flex h-11 flex-[1_1_240px] items-center gap-2 rounded-[10px] border border-slate-300 px-3 text-slate-500 focus-within:border-brand-700 focus-within:ring-2 focus-within:ring-brand-700/20">
            <Search className="size-[18px] shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
              }}
              aria-label="Find staff"
              placeholder="Find staff"
              className="min-w-0 flex-1 bg-transparent text-slate-900 outline-none placeholder:text-slate-500"
            />
          </label>
          <div className="w-48">
            <SelectInput
              aria-label="Role"
              className="h-11"
              value={role}
              onChange={(event) => {
                setRole(event.target.value);
                setPage(0);
              }}
            >
              <option value="">All roles</option>
              {rolesInUse.map((r) => (
                <option key={r} value={r}>
                  {getRoleLabel(r)}
                </option>
              ))}
            </SelectInput>
          </div>
        </div>
        {rows.length === 0 ? (
          <p className="border-t border-hairline px-5 py-8 text-slate-600">
            {staff.length === 0 ? 'No staff yet. Add the first person, or import a list.' : 'No one matches this search.'}
          </p>
        ) : (
          <>
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[620px] text-left">
                <thead className="bg-white text-[13px] text-slate-600 [&_th]:border-y [&_th]:border-slate-300 [&_th]:px-2 [&_th]:py-2.5 [&_th]:font-semibold">
                  <tr>
                    <th scope="col" className="w-[34%] pl-5!">Name</th>
                    <th scope="col" className="w-[26%]">Role</th>
                    <th scope="col" className="w-[40%] pr-5!">Teaches</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((s) => {
                    const on = s.id === picked?.id;
                    const t = teachingOf(s.id, classes, subjects, mappings);
                    const lines = [
                      ...(t.classTeacherOf.length > 0 ? [`Class teacher of ${t.classTeacherOf.join(', ')}`] : []),
                      ...t.subjects.map((x) => `${x.name} in ${x.classes.length > 3 ? `${x.classes.length} classes` : x.classes.join(', ')}`),
                    ];
                    return (
                      <tr key={s.id} className={cn('h-[60px] [&>*]:border-b [&>*]:border-hairline [&>*]:px-2 [&>*]:py-1.5', on && 'bg-brand-50/60')}>
                        <th scope="row" className="pl-5! font-normal">
                          <button
                            type="button"
                            aria-pressed={on}
                            onClick={() => {
                              setPickedId(s.id);
                              document.getElementById('person')?.scrollIntoView({ block: 'nearest' });
                            }}
                            className="min-h-12 w-full cursor-pointer text-left"
                          >
                            <strong className={cn('block font-semibold', on && 'text-brand-700')}>{s.fullName}</strong>
                            <span className="text-[13px] text-slate-600">{s.designation}</span>
                          </button>
                        </th>
                        <td>
                          {getRoleLabel(s.primaryRole)}
                          {s.secondaryRoles.length > 0 ? (
                            <p className="text-[13px] text-slate-600">and {s.secondaryRoles.map(getRoleLabel).join(', ')}</p>
                          ) : null}
                        </td>
                        <td className="pr-5!">
                          {lines.length === 0 ? <span className="text-slate-500">–</span> : lines.map((line) => <p key={line}>{line}</p>)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex min-h-[60px] items-center justify-between gap-3 px-5 py-2.5 text-slate-600">
              <span>
                {start + 1} to {start + rows.length} of {found.length}
              </span>
              <div className="flex gap-2">
                {current > 0 ? (
                  <Button variant="outline" onClick={() => setPage(current - 1)}>
                    Back
                  </Button>
                ) : null}
                {current < pages - 1 ? (
                  <Button variant="outline" onClick={() => setPage(current + 1)}>
                    Next {Math.min(PAGE_SIZE, found.length - start - PAGE_SIZE)}
                  </Button>
                ) : null}
              </div>
            </div>
          </>
        )}
      </Card>

      <div id="person">
        {picked && teaching ? (
          <Card className="flex min-w-0 flex-col gap-[18px] p-6">
            <PersonHeader name={picked.fullName} detail={`${picked.designation}, ${picked.employeeCode}`} />
            <section className="rounded-xl bg-slate-100 p-4">
              <p className="break-all">{picked.email}</p>
              {picked.phone ? (
                <a
                  href={`tel:${picked.phone}`}
                  className="mt-3 flex h-11 items-center justify-center gap-2 rounded-[10px] border border-slate-300 bg-white font-semibold text-brand-700 hover:bg-slate-50"
                >
                  <Phone className="size-4" /> {picked.phone}
                </a>
              ) : (
                <p className="text-slate-600">No phone number saved</p>
              )}
            </section>
            <dl className="flex flex-col gap-2.5">
              <Detail label="Roles">{[picked.primaryRole, ...picked.secondaryRoles].map(getRoleLabel).join(', ')}</Detail>
              {teaching.classTeacherOf.length > 0 ? <Detail label="Class teacher of">{teaching.classTeacherOf.join(', ')}</Detail> : null}
              {teaching.subjects.map((s) => (
                <Detail key={s.name} label={s.name}>
                  {s.classes.join(', ')}
                </Detail>
              ))}
              {picked.department ? <Detail label="Department">{picked.department}</Detail> : null}
              <Detail label="Aadhaar">{picked.aadhaarMasked}</Detail>
              <Detail label="PAN">{picked.panMasked}</Detail>
            </dl>
            {picked.departmentPermissions.length > 0 ? (
              <section>
                <h3 className="mb-1.5 font-sans font-semibold">Can manage</h3>
                <p className="text-slate-600">{picked.departmentPermissions.map(getPermissionGrantLabel).join(', ')}</p>
              </section>
            ) : null}
            <div className="flex flex-col gap-2">
              {onDocuments ? (
                <Button size="lg" variant="outline" onClick={() => onDocuments(picked)}>
                  {documents > 0 ? `Open documents (${documents})` : 'Add documents'}
                </Button>
              ) : null}
              {onRoles && canHaveExtraRoles(picked) ? (
                <Button size="lg" variant="outline" onClick={() => onRoles(picked)}>
                  Change extra roles
                </Button>
              ) : null}
              {onPermissions && picked.primaryRole === 'SUB_ADMIN' ? (
                <Button size="lg" variant="outline" onClick={() => onPermissions(picked)}>
                  Change permissions
                </Button>
              ) : null}
            </div>
            {onDelete ? (
              <button type="button" onClick={() => onDelete(picked)} className="min-h-11 cursor-pointer font-semibold text-rose-600 hover:underline">
                Delete staff member
              </button>
            ) : null}
          </Card>
        ) : null}
      </div>
    </div>
  );
}
