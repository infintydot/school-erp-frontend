import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bus, MapPin, Navigation } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import {
  useCreateTransportRoute,
  useSendBusGps,
  useTransportRoutes,
} from '../hooks/useSchoolAdmin';
import {
  createRouteSchema,
  gpsPingSchema,
  type CreateRouteInput,
  type GpsPingInput,
} from '../schemas/schoolAdminSchemas';

export function TransportPage() {
  const { toast } = useToast();
  const routes = useTransportRoutes();
  const createRoute = useCreateTransportRoute();
  const sendGps = useSendBusGps();

  const [routeErr, setRouteErr] = useState<string | null>(null);
  const [gpsErr, setGpsErr] = useState<string | null>(null);

  const routeForm = useForm<CreateRouteInput>({
    resolver: zodResolver(createRouteSchema),
    defaultValues: { routeCode: '', routeName: '', busNumber: '', driverName: '', driverPhone: '', stopsText: '' },
  });

  const gpsForm = useForm<GpsPingInput>({
    resolver: zodResolver(gpsPingSchema),
    defaultValues: { routeId: '', latitude: 13.0067, longitude: 80.2573, speedKmh: 32, heading: 90 },
  });

  const onCreateRoute = async (vals: CreateRouteInput) => {
    setRouteErr(null);
    try {
      await createRoute.mutateAsync(vals);
      toast({ title: 'Bus Route Created', description: vals.routeName, variant: 'success' });
      routeForm.reset();
    } catch (err) {
      setRouteErr(applyApiErrorsToForm(err, routeForm.setError));
    }
  };

  const onSendGps = async (vals: GpsPingInput) => {
    setGpsErr(null);
    try {
      await sendGps.mutateAsync(vals);
      toast({ title: 'GPS Coordinates Ingested', description: 'Live bus location updated.', variant: 'success' });
    } catch (err) {
      setGpsErr(applyApiErrorsToForm(err, gpsForm.setError));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transport & Live GPS Admin"
        subtitle="Manage bus routes, pickup stops, driver contacts, and real-time GPS telemetry."
        badge={<Badge tone="teal">Bus Tracking Active</Badge>}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title="Create Bus Route & Driver" />
          <CardContent className="space-y-5">
            <form onSubmit={routeForm.handleSubmit(onCreateRoute)} className="space-y-3" noValidate>
              {routeErr ? <AlertBanner variant="error" message={routeErr} /> : null}
              <div className="grid grid-cols-3 gap-3">
                <FieldWrapper label="Route Code" required error={routeForm.formState.errors.routeCode?.message}>
                  <Input placeholder="BUS-01" {...routeForm.register('routeCode')} />
                </FieldWrapper>
                <FieldWrapper label="Route Name" required error={routeForm.formState.errors.routeName?.message}>
                  <Input placeholder="Route 1 - Adyar" {...routeForm.register('routeName')} />
                </FieldWrapper>
                <FieldWrapper label="Vehicle Number" required error={routeForm.formState.errors.busNumber?.message}>
                  <Input placeholder="TN-01-SC-101" {...routeForm.register('busNumber')} />
                </FieldWrapper>
              </div>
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
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader title="Active Bus Routes" />
          <CardContent className="divide-y divide-slate-100 p-0">
            {(routes.data ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No transport routes configured yet.</p>
            ) : (
              (routes.data ?? []).map((r) => (
                <div key={r.id} className="space-y-2 px-5 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {r.routeName} • <span className="font-mono text-xs">{r.busNumber}</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        Driver: {r.driverName} ({r.driverPhone})
                      </p>
                    </div>
                    <Badge tone="emerald">On Route</Badge>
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
      </div>
    </div>
  );
}
