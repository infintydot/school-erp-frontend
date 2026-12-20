import { useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bus, Phone, Plus } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Chip, EmptyLine, ListFoot, Panel, RemoveButton, RemoveDialog, Split, type ChipTone } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { cn } from '@/shared/lib/cn';
import { plural } from '@/shared/lib/labels';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { canDeleteImportant } from '@/shared/types/auth';
import { StudentPicker } from '../components/people/StudentPicker';
import {
  useAssignStudentBus,
  useBusAssignments,
  useCreateTransportRoute,
  useDeleteStudentBusAssignment,
  useDeleteTransportRoute,
  useStaffList,
  useTransportRoutes,
} from '../hooks/useSchoolAdmin';
import { createRouteSchema, type CreateRouteInput } from '../schemas/schoolAdminSchemas';
import type { StudentBusAssignmentItem, StudentDirectoryItem, TransportRouteItem } from '../types/schoolAdminTypes';

const TRIPS: Record<string, { label: string; tone: ChipTone }> = {
  idle: { label: 'Not started', tone: 'grey' },
  pickup_started: { label: 'Morning pickup', tone: 'blue' },
  at_school: { label: 'At school', tone: 'grey' },
  drop_started: { label: 'Afternoon drop', tone: 'blue' },
  completed: { label: 'Trip over', tone: 'grey' },
};
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function TransportPage() {
  const { user } = useAuth();
  const canDelete = canDeleteImportant(user, 'transport');
  const routes = useTransportRoutes();
  const assignments = useBusAssignments();
  const deleteRoute = useDeleteTransportRoute();
  const deleteAssignment = useDeleteStudentBusAssignment();
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<{ kind: 'route' | 'student'; id: string; name: string } | null>(null);

  const list = routes.data ?? [];
  const riders = assignments.data ?? [];
  const picked = list.find((r) => r.id === pickedId) ?? list[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Transport"
        actions={
          <Button size="lg" onClick={() => setAdding(true)}>
            <Plus className="size-[18px]" /> Add a route
          </Button>
        }
      />
      {routes.error ? <AlertBanner variant="error" message={getSafeErrorMessage(routes.error)} /> : null}
      {routes.isLoading ? (
        <SkeletonBlock className="h-96" />
      ) : (
        <Split className="lg:grid-cols-[minmax(320px,1fr)_minmax(0,2fr)]">
          <Panel flush title="Routes">
            {list.length === 0 ? <EmptyLine>No routes yet. Add the first one.</EmptyLine> : null}
            {list.map((route) => {
              const on = route.id === picked?.id;
              const trip = TRIPS[route.tripStatus ?? 'idle'] ?? TRIPS.idle!;
              const count = riders.filter((a) => a.routeId === route.id).length;
              return (
                <button
                  key={route.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setPickedId(route.id);
                    document.getElementById('route')?.scrollIntoView({ block: 'nearest' });
                  }}
                  className={cn('flex w-full cursor-pointer items-center gap-3.5 border-t border-hairline px-5 py-3.5 text-left', on ? 'bg-brand-50/60' : 'hover:bg-slate-50')}
                >
                  <Bus className="size-6 shrink-0 text-brand-700" />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block font-semibold', on && 'text-brand-700')}>{route.routeName}</span>
                    <span className="block text-[13px] text-slate-600">
                      {route.driverName}, {plural(count, 'student')}
                    </span>
                  </span>
                  {route.driverStaffId ? <Chip tone={trip.tone}>{trip.label}</Chip> : <Chip tone="amber">No driver login</Chip>}
                </button>
              );
            })}
            {list.length > 0 ? (
              <ListFoot>
                {plural(riders.length, 'student')} on {plural(list.length, 'route')}
              </ListFoot>
            ) : null}
          </Panel>
          {picked ? (
            <RouteDetails
              key={picked.id}
              route={picked}
              riders={riders.filter((a) => a.routeId === picked.id)}
              taken={riders}
              onDeleteRoute={canDelete ? () => setDeleting({ kind: 'route', id: picked.id, name: `${picked.routeName} (${picked.busNumber})` }) : undefined}
              onRemoveStudent={canDelete ? (a) => setDeleting({ kind: 'student', id: a.id, name: `${a.studentName} on ${a.routeName}` }) : undefined}
            />
          ) : null}
        </Split>
      )}

      <Modal open={adding} onOpenChange={setAdding} title="Add a route" maxWidth="max-w-xl">
        {adding ? <RouteForm onSaved={() => setAdding(false)} /> : null}
      </Modal>
      {deleting ? (
        <RemoveDialog
          title={deleting.kind === 'route' ? 'Delete route' : 'Take off the bus'}
          name={deleting.name}
          onClose={() => setDeleting(null)}
          onRemove={() => (deleting.kind === 'route' ? deleteRoute : deleteAssignment).mutateAsync(deleting.id)}
        />
      ) : null}
    </div>
  );
}

function RouteDetails({
  route,
  riders,
  taken,
  onDeleteRoute,
  onRemoveStudent,
}: {
  route: TransportRouteItem;
  riders: StudentBusAssignmentItem[];
  /** Students on any route, so nobody is added twice by mistake. */
  taken: StudentBusAssignmentItem[];
  onDeleteRoute?: () => void;
  onRemoveStudent?: (assignment: StudentBusAssignmentItem) => void;
}) {
  const { toast } = useToast();
  const assign = useAssignStudentBus();
  const [student, setStudent] = useState<StudentDirectoryItem | null>(null);
  const [pickup, setPickup] = useState('');
  const [drop, setDrop] = useState('');
  const [error, setError] = useState<string | null>(null);
  const stops = route.stops ?? [];
  // A stop can be renamed or typed by hand, so some students may be at a stop that is not on the route.
  const others = [...new Set(riders.map((a) => a.pickupStopName).filter((name) => !stops.some((s) => same(s, name))))];
  const already = student ? taken.find((a) => a.studentId === student.id) : undefined;

  const add = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!student || !pickup) return setError('Choose a student and a stop.');
    try {
      await assign.mutateAsync({ studentId: student.id, routeId: route.id, pickupStopName: pickup, dropStopName: drop || pickup });
      toast({ title: `${student.fullName} added to ${route.routeName}`, variant: 'success' });
      setStudent(null);
      setPickup('');
      setDrop('');
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <Panel
      id="route"
      title={<span className="text-xl">{route.routeName}</span>}
      sub={`${route.busNumber}${route.routeCode ? `, route ${route.routeCode}` : ''}. Parents see the bus only during a trip.`}
    >
      <div className="grid gap-x-8 gap-y-6 md:grid-cols-[minmax(0,1.4fr)_minmax(240px,1fr)]">
        <section>
          <h3 className="mb-3 font-sans text-sm font-semibold">Stops</h3>
          <ol>
            {[...stops, ...others].map((stop, i, every) => (
              <li key={`${stop}-${i}`} className="grid grid-cols-[18px_minmax(0,1fr)] gap-3">
                <span aria-hidden="true" className="flex flex-col items-center">
                  <span className="mt-1 size-3.5 shrink-0 rounded-full border-[3px] border-brand-700 bg-white" />
                  {i < every.length - 1 ? <span className="min-h-6 w-[3px] flex-1 bg-brand-200" /> : null}
                </span>
                <div className="pb-4">
                  <p className="font-semibold">{stop}</p>
                  {riders.filter((a) => same(a.pickupStopName, stop)).length === 0 ? <p className="text-slate-600">No students</p> : null}
                  {riders
                    .filter((a) => same(a.pickupStopName, stop))
                    .map((a) => (
                      <div key={a.id} className="flex items-center justify-between gap-2">
                        <p className="min-w-0">
                          {a.studentName}
                          {same(a.dropStopName, a.pickupStopName) ? null : <span className="text-slate-600">, gets off at {a.dropStopName}</span>}
                          <a href={`tel:${a.parentPhone}`} className="ml-2 text-brand-700 hover:underline" aria-label={`Call the parent of ${a.studentName}`}>
                            {a.parentPhone}
                          </a>
                        </p>
                        {onRemoveStudent ? (
                          <RemoveButton label={`Take ${a.studentName} off the bus`} onClick={() => onRemoveStudent(a)}>
                            Remove
                          </RemoveButton>
                        ) : null}
                      </div>
                    ))}
                </div>
              </li>
            ))}
          </ol>
        </section>
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-100 p-4">
            <p className="text-[13px] text-slate-600">Driver</p>
            <p className="font-semibold">{route.driverName}</p>
            {route.driverStaffId ? null : <p className="text-amber-800">Without a driver login, parents cannot follow this bus.</p>}
            <a href={`tel:${route.driverPhone}`} className="mt-3 flex h-11 items-center justify-center gap-2 rounded-[10px] border border-slate-300 bg-white font-semibold text-brand-700">
              <Phone className="size-4" /> {route.driverPhone}
            </a>
          </div>
          <form onSubmit={(event) => void add(event)} className="space-y-3">
            <h3 className="font-sans text-sm font-semibold">Add a student</h3>
            <FieldWrapper label="Student" htmlFor="bus-student">
              <StudentPicker id="bus-student" value={student} onChange={setStudent} />
            </FieldWrapper>
            {already ? (
              <p className="text-amber-800">
                Already on {already.routeName}, at {already.pickupStopName}.
              </p>
            ) : null}
            <FieldWrapper label="Gets on at" htmlFor="bus-on">
              <SelectInput id="bus-on" value={pickup} onChange={(e) => setPickup(e.target.value)}>
                <option value="">Choose a stop</option>
                {stops.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </SelectInput>
            </FieldWrapper>
            <FieldWrapper label="Gets off at" htmlFor="bus-off">
              <SelectInput id="bus-off" value={drop} onChange={(e) => setDrop(e.target.value)}>
                <option value="">The same stop</option>
                {stops.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </SelectInput>
            </FieldWrapper>
            {error ? <AlertBanner variant="error" message={error} /> : null}
            <Button type="submit" size="lg" className="w-full" isLoading={assign.isPending}>
              Add to this bus
            </Button>
          </form>
          {onDeleteRoute ? (
            <div className="text-center">
              <RemoveButton onClick={onDeleteRoute}>Delete this route</RemoveButton>
            </div>
          ) : null}
        </div>
      </div>
    </Panel>
  );
}

function RouteForm({ onSaved }: { onSaved: () => void }) {
  const { toast } = useToast();
  const staff = useStaffList();
  const create = useCreateTransportRoute();
  const [error, setError] = useState<string | null>(null);
  const drivers = (staff.data ?? []).filter((s) => s.primaryRole === 'VAN_DRIVER');
  const form = useForm<CreateRouteInput>({
    resolver: zodResolver(createRouteSchema),
    defaultValues: { routeCode: '', routeName: '', busNumber: '', driverStaffId: '', driverName: '', driverPhone: '', stopsText: '' },
  });
  const { errors } = form.formState;

  const chooseDriver = (staffId: string) => {
    form.setValue('driverStaffId', staffId);
    const driver = drivers.find((d) => d.id === staffId);
    if (!driver) return;
    form.setValue('driverName', driver.fullName, { shouldValidate: true });
    if (driver.phone) form.setValue('driverPhone', driver.phone, { shouldValidate: true });
  };
  const save = async (values: CreateRouteInput) => {
    setError(null);
    try {
      await create.mutateAsync(values);
      toast({ title: `${values.routeName} added`, variant: 'success' });
      onSaved();
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError));
    }
  };

  return (
    <form onSubmit={form.handleSubmit(save)} className="space-y-3.5" noValidate>
      <FieldWrapper label="Route name" htmlFor="rt-name" required error={errors.routeName?.message}>
        <Input id="rt-name" placeholder="Bus 7, Lake Road" hasError={Boolean(errors.routeName)} {...form.register('routeName')} />
      </FieldWrapper>
      <div className="grid grid-cols-2 gap-3">
        <FieldWrapper label="Route code" htmlFor="rt-code" required error={errors.routeCode ? 'Enter a code' : undefined}>
          <Input id="rt-code" placeholder="BUS-07" hasError={Boolean(errors.routeCode)} {...form.register('routeCode')} />
        </FieldWrapper>
        <FieldWrapper label="Number plate" htmlFor="rt-plate" required error={errors.busNumber ? 'Enter the number plate' : undefined}>
          <Input id="rt-plate" placeholder="TN 01 SC 1010" hasError={Boolean(errors.busNumber)} {...form.register('busNumber')} />
        </FieldWrapper>
      </div>
      <FieldWrapper label="Driver" htmlFor="rt-driver" hint="A driver with a login can start trips, so parents can follow the bus.">
        <SelectInput id="rt-driver" defaultValue="" onChange={(e) => chooseDriver(e.target.value)}>
          <option value="">No login, type the name below</option>
          {drivers.map((d) => (
            <option key={d.id} value={d.id}>
              {d.fullName}
            </option>
          ))}
        </SelectInput>
      </FieldWrapper>
      <div className="grid grid-cols-2 gap-3">
        <FieldWrapper label="Driver’s name" htmlFor="rt-dname" required error={errors.driverName?.message}>
          <Input id="rt-dname" hasError={Boolean(errors.driverName)} {...form.register('driverName')} />
        </FieldWrapper>
        <FieldWrapper label="Driver’s phone" htmlFor="rt-dphone" required error={errors.driverPhone?.message}>
          <Input id="rt-dphone" type="tel" hasError={Boolean(errors.driverPhone)} {...form.register('driverPhone')} />
        </FieldWrapper>
      </div>
      <FieldWrapper label="Stops, in order" htmlFor="rt-stops" required error={errors.stopsText ? 'Enter the stops' : undefined} hint="Put a comma between stops.">
        <Input id="rt-stops" placeholder="Station Road, Lake Road, Green Park" hasError={Boolean(errors.stopsText)} {...form.register('stopsText')} />
      </FieldWrapper>
      {error ? <AlertBanner variant="error" message={error} /> : null}
      <Button type="submit" size="lg" className="w-full" isLoading={create.isPending}>
        Add route
      </Button>
    </form>
  );
}
