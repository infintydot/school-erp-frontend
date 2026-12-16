import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bus, MapPin, Navigation, Trash2, UserPlus } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { ConfirmDeleteModal } from '@/shared/components/ui/ConfirmDeleteModal';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { canDeleteImportant } from '@/shared/types/auth';
import {
  useAssignStudentBus,
  useBusAssignments,
  useCreateTransportRoute,
  useDeleteStudentBusAssignment,
  useDeleteTransportRoute,
  useSendBusGps,
  useStaffList,
  useStudentsList,
  useTransportRoutes,
} from '../hooks/useSchoolAdmin';
import {
  createRouteSchema,
  gpsPingSchema,
  type CreateRouteInput,
  type GpsPingInput,
} from '../schemas/schoolAdminSchemas';

export function TransportPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const canDelete = canDeleteImportant(user, 'transport');

  const routes = useTransportRoutes();
  const staff = useStaffList();
  const students = useStudentsList();
  const assignments = useBusAssignments();

  const createRoute = useCreateTransportRoute();
  const deleteRoute = useDeleteTransportRoute();
  const assignStudentBus = useAssignStudentBus();
  const deleteAssignment = useDeleteStudentBusAssignment();
  const sendGps = useSendBusGps();

  const [routeErr, setRouteErr] = useState<string | null>(null);
  const [gpsErr, setGpsErr] = useState<string | null>(null);
  const [assignStudentId, setAssignStudentId] = useState('');
  const [assignRouteId, setAssignRouteId] = useState('');
  const [pickupStop, setPickupStop] = useState('');
  const [dropStop, setDropStop] = useState('');
  const [assignErr, setAssignErr] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'route' | 'assignment';
    id: string;
    label: string;
  } | null>(null);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  const vanDrivers = useMemo(
    () => (staff.data ?? []).filter((s) => s.primaryRole === 'VAN_DRIVER'),
    [staff.data],
  );

  const routeForm = useForm<CreateRouteInput>({
    resolver: zodResolver(createRouteSchema),
    defaultValues: {
      routeCode: '',
      routeName: '',
      busNumber: '',
      driverStaffId: '',
      driverName: '',
      driverPhone: '',
      stopsText: '',
    },
  });

  const gpsForm = useForm<GpsPingInput>({
    resolver: zodResolver(gpsPingSchema),
    defaultValues: { routeId: '', latitude: 13.0067, longitude: 80.2573, speedKmh: 32, heading: 90 },
  });

  const handleDriverStaffSelect = (staffId: string) => {
    routeForm.setValue('driverStaffId', staffId);
    const driver = vanDrivers.find((d) => d.id === staffId);
    if (driver) {
      routeForm.setValue('driverName', driver.fullName, { shouldValidate: true });
      if (driver.phone) {
        routeForm.setValue('driverPhone', driver.phone, { shouldValidate: true });
      }
    }
  };

  const onCreateRoute = async (vals: CreateRouteInput) => {
    setRouteErr(null);
    try {
      await createRoute.mutateAsync(vals);
      toast({ title: 'Saved successfully', description: `Route ${vals.routeName} created.`, variant: 'success' });
      routeForm.reset();
    } catch (err) {
      setRouteErr(applyApiErrorsToForm(err, routeForm.setError));
    }
  };

  const onAssignStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignErr(null);
    if (!assignStudentId || !assignRouteId || !pickupStop.trim()) {
      setAssignErr('Select a student, a van/bus route, and enter the pickup stop.');
      return;
    }
    try {
      await assignStudentBus.mutateAsync({
        studentId: assignStudentId,
        routeId: assignRouteId,
        pickupStopName: pickupStop.trim(),
        dropStopName: dropStop.trim() || pickupStop.trim(),
      });
      toast({ title: 'Saved successfully', description: 'Student assigned to van/bus route.', variant: 'success' });
      setAssignStudentId('');
      setPickupStop('');
      setDropStop('');
    } catch (err) {
      setAssignErr(getSafeErrorMessage(err));
    }
  };

  const onSendGps = async (vals: GpsPingInput) => {
    setGpsErr(null);
    try {
      await sendGps.mutateAsync(vals);
      toast({ title: 'GPS Coordinates Ingested', description: 'Live van/bus location updated.', variant: 'success' });
    } catch (err) {
      setGpsErr(applyApiErrorsToForm(err, gpsForm.setError));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteErr(null);
    try {
      if (deleteTarget.kind === 'route') {
        await deleteRoute.mutateAsync(deleteTarget.id);
      } else {
        await deleteAssignment.mutateAsync(deleteTarget.id);
      }
      toast({ title: 'Deleted successfully', description: deleteTarget.label, variant: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      setDeleteErr(getSafeErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Campus Transport"
        title="Van Drivers, Routes & Live Tracking"
        subtitle="Manage school vans/buses, link Van Driver logins to routes, assign student pickup/drop stops, and track live GPS."
        badge={<Badge tone="teal">Transport Active</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Create Van / Bus Route & Link Driver" />
          <CardContent className="space-y-5">
            <form onSubmit={routeForm.handleSubmit(onCreateRoute)} className="space-y-3" noValidate>
              {routeErr ? <AlertBanner variant="error" message={routeErr} /> : null}
              <div className="grid grid-cols-3 gap-2">
                <FieldWrapper label="Route Code" required error={routeForm.formState.errors.routeCode?.message}>
                  <Input placeholder="VAN-01" {...routeForm.register('routeCode')} />
                </FieldWrapper>
                <FieldWrapper label="Route Name" required error={routeForm.formState.errors.routeName?.message}>
                  <Input placeholder="Route 1 - Adyar" {...routeForm.register('routeName')} />
                </FieldWrapper>
                <FieldWrapper label="Vehicle No." required error={routeForm.formState.errors.busNumber?.message}>
                  <Input placeholder="TN-01-SC-101" {...routeForm.register('busNumber')} />
                </FieldWrapper>
              </div>
              <FieldWrapper
                label="Link Van Driver Account (Optional)"
                hint="Linking a Van Driver staff profile unlocks this route in their Van Driver Portal."
              >
                <SelectInput
                  value={routeForm.watch('driverStaffId') ?? ''}
                  onChange={(e) => handleDriverStaffSelect(e.target.value)}
                >
                  <option value="">Select Van Driver staff (or type below)</option>
                  {vanDrivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName} ({d.employeeCode})
                    </option>
                  ))}
                </SelectInput>
              </FieldWrapper>
              <div className="grid grid-cols-2 gap-3">
                <FieldWrapper label="Driver Name" required error={routeForm.formState.errors.driverName?.message}>
                  <Input placeholder="Murugan K" {...routeForm.register('driverName')} />
                </FieldWrapper>
                <FieldWrapper label="Driver Phone" required error={routeForm.formState.errors.driverPhone?.message}>
                  <Input placeholder="+919876543210" {...routeForm.register('driverPhone')} />
                </FieldWrapper>
              </div>
              <FieldWrapper label="Pickup Stops (comma separated)" required error={routeForm.formState.errors.stopsText?.message}>
                <Input placeholder="Adyar Signal, LB Road, School Gate" {...routeForm.register('stopsText')} />
              </FieldWrapper>
              <Button type="submit" className="w-full" isLoading={createRoute.isPending}>
                <Bus className="h-4 w-4" /> Save Route
              </Button>
            </form>

            {user?.effectiveRoles.includes('VAN_DRIVER') ? (
              <form onSubmit={gpsForm.handleSubmit(onSendGps)} className="space-y-3 border-t border-slate-100 pt-4" noValidate>
                <p className="text-xs font-semibold text-slate-700">GPS Telemetry Ping</p>
                {gpsErr ? <AlertBanner variant="error" message={gpsErr} /> : null}
                <FieldWrapper label="Route" required error={gpsForm.formState.errors.routeId?.message}>
                  <SelectInput {...gpsForm.register('routeId')}>
                    <option value="">Select route</option>
                    {(routes.data ?? []).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.routeName} ({r.busNumber})
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>
                <div className="grid grid-cols-2 gap-2">
                  <FieldWrapper label="Latitude" required>
                    <Input type="number" step="0.0001" {...gpsForm.register('latitude', { valueAsNumber: true })} />
                  </FieldWrapper>
                  <FieldWrapper label="Longitude" required>
                    <Input type="number" step="0.0001" {...gpsForm.register('longitude', { valueAsNumber: true })} />
                  </FieldWrapper>
                </div>
                <Button type="submit" size="sm" variant="secondary" isLoading={sendGps.isPending}>
                  <Navigation className="h-3.5 w-3.5" /> Send Live GPS Ping
                </Button>
              </form>
            ) : null}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader title="Active Van & Bus Routes" />
            <CardContent className="divide-y divide-slate-100 p-0">
              {(routes.data ?? []).length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">No transport routes configured yet.</p>
              ) : (
                (routes.data ?? []).map((r) => (
                  <div key={r.id} className="space-y-2 px-5 py-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {r.routeName} • <span className="font-mono text-xs">{r.busNumber}</span>
                        </p>
                        <p className="text-xs text-slate-500">
                          Driver: {r.driverName} ({r.driverPhone})
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge tone="emerald">
                          {(r.tripStatus ?? 'idle').replace('_', ' ')}
                        </Badge>
                        {canDelete ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Delete route ${r.routeName}`}
                            onClick={() => {
                              setDeleteErr(null);
                              setDeleteTarget({
                                kind: 'route',
                                id: r.id,
                                label: `${r.routeName} (${r.busNumber})`,
                              });
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                          </Button>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(r.stops ?? []).map((stop, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700"
                        >
                          <MapPin className="h-3 w-3 text-teal-700" />
                          {stop}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              title="Student Van / Bus Assignments"
              description="Assign students to routes so drivers see their pickup/drop manifest and parents can track the vehicle."
            />
            <CardContent className="space-y-4">
              <form onSubmit={onAssignStudent} className="space-y-3">
                {assignErr ? <AlertBanner variant="error" message={assignErr} /> : null}
                <div className="grid gap-3 sm:grid-cols-2">
                  <FieldWrapper label="Student" required>
                    <SelectInput
                      value={assignStudentId}
                      onChange={(e) => setAssignStudentId(e.target.value)}
                    >
                      <option value="">Select student</option>
                      {(students.data ?? []).map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.fullName} ({st.admissionNumber})
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                  <FieldWrapper label="Route" required>
                    <SelectInput
                      value={assignRouteId}
                      onChange={(e) => setAssignRouteId(e.target.value)}
                    >
                      <option value="">Select route</option>
                      {(routes.data ?? []).map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.routeName} ({r.busNumber})
                        </option>
                      ))}
                    </SelectInput>
                  </FieldWrapper>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FieldWrapper label="Pickup Stop" required>
                    <Input
                      value={pickupStop}
                      onChange={(e) => setPickupStop(e.target.value)}
                      placeholder="e.g. Adyar Signal"
                    />
                  </FieldWrapper>
                  <FieldWrapper label="Drop Stop (Optional)">
                    <Input
                      value={dropStop}
                      onChange={(e) => setDropStop(e.target.value)}
                      placeholder="Defaults to pickup stop"
                    />
                  </FieldWrapper>
                </div>
                <Button type="submit" size="sm" isLoading={assignStudentBus.isPending}>
                  <UserPlus className="h-3.5 w-3.5" /> Assign Student to Route
                </Button>
              </form>

              <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
                {(assignments.data ?? []).length === 0 ? (
                  <p className="py-3 text-center text-xs text-slate-500">
                    No student transport assignments yet.
                  </p>
                ) : (
                  (assignments.data ?? []).map((a) => (
                    <div key={a.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {a.studentName} ({a.admissionNumber}) → {a.routeName}
                        </p>
                        <p className="text-slate-500">
                          Pickup: {a.pickupStopName} • Drop: {a.dropStopName} • Parent: {a.parentPhone}
                        </p>
                      </div>
                      {canDelete ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Remove ${a.studentName} from ${a.routeName}`}
                          onClick={() => {
                            setDeleteErr(null);
                            setDeleteTarget({
                              kind: 'assignment',
                              id: a.id,
                              label: `${a.studentName} on ${a.routeName}`,
                            });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                        </Button>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={deleteTarget?.kind === 'route' ? 'Delete Transport Route' : 'Remove Student Assignment'}
        itemName={deleteTarget?.label ?? ''}
        error={deleteErr}
        isLoading={deleteRoute.isPending || deleteAssignment.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
