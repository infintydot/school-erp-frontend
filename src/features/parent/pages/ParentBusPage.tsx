import { Bus, Clock, MapPin, PhoneCall } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { formatDateTime } from '@/shared/lib/formatters';
import { ChildSwitcher } from '../components/ChildSwitcher';
import { useLiveBus } from '../hooks/useParent';
import { useSelectedChild } from '../hooks/useSelectedChild';

export function ParentBusPage() {
  const { childrenList, selectedChildId, setSelectedChildId } = useSelectedChild();
  const bus = useLiveBus(selectedChildId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live School Bus Tracking"
        subtitle="Real-time GPS coordinates, pickup/drop ETA, and emergency driver contact."
        actions={
          <ChildSwitcher
            childrenList={childrenList}
            selectedId={selectedChildId}
            onSelect={setSelectedChildId}
          />
        }
      />

      {bus.error ? <AlertBanner variant="error" message={getSafeErrorMessage(bus.error)} /> : null}

      {bus.isLoading ? (
        <SkeletonBlock className="h-56" />
      ) : !bus.data ? (
        <EmptyState
          icon={<Bus className="h-5 w-5" />}
          title="No active bus assignment"
          description="Transport telemetry will appear here once your child is assigned to an active bus route."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader
              title={`${bus.data.routeName} (${bus.data.busNumber})`}
              action={<Badge tone="emerald">Live GPS</Badge>}
            />
            <CardContent className="space-y-4">
              <div className="flex h-60 flex-col items-center justify-center rounded-2xl border border-teal-200 bg-teal-50/50 p-6 text-center">
                <MapPin className="h-8 w-8 text-teal-700" />
                {bus.data.latitude !== null && bus.data.longitude !== null ? (
                  <>
                    <p className="mt-2 font-mono text-sm font-bold text-slate-900">
                      {bus.data.latitude.toFixed(5)}, {bus.data.longitude.toFixed(5)}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Speed: {bus.data.speedKmh ?? 0} km/h • Updated {formatDateTime(bus.data.updatedAt)}
                    </p>
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${bus.data.latitude}&mlon=${bus.data.longitude}#map=16/${bus.data.latitude}/${bus.data.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      Open Live Map Pin
                    </a>
                  </>
                ) : (
                  <p className="mt-2 text-xs text-slate-600">
                    Waiting for the first live GPS ping from this school bus.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader title="ETA & Emergency Driver Contact" />
            <CardContent className="space-y-4">
              <div className="rounded-xl bg-amber-50 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                  <Clock className="h-4 w-4" /> Estimated Arrival
                </p>
                <p className="mt-1 text-2xl font-bold text-amber-950">
                  {bus.data.etaMinutes !== null && bus.data.etaMinutes !== undefined
                    ? `${bus.data.etaMinutes} mins`
                    : 'En Route'}
                </p>
                {bus.data.nextStop ? (
                  <p className="mt-1 text-xs text-amber-900">Next Stop: {bus.data.nextStop}</p>
                ) : null}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs font-medium text-slate-500">Assigned Driver</p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">{bus.data.driverName}</p>
                <p className="font-mono text-xs text-slate-600">{bus.data.driverPhone}</p>
                <a href={`tel:${bus.data.driverPhone}`} className="mt-3 block">
                  <Button variant="outline" className="w-full">
                    <PhoneCall className="h-4 w-4 text-teal-700" /> Call Driver
                  </Button>
                </a>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
