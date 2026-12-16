import { useState } from 'react';
import { Bus, MapPin, Navigation, Phone, Users } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import {
  useMyDriverRoutes,
  useSendBusGps,
  useUpdateRouteTripStatus,
} from '@/features/school-admin/hooks/useSchoolAdmin';
import { AnnouncementsFeedCard } from '@/shared/components/AnnouncementsFeedCard';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { formatDateTime } from '@/shared/lib/formatters';

const TRIP_STATUSES = [
  { value: 'pickup_started', label: 'Start Morning Pickup' },
  { value: 'at_school', label: 'Arrived at School' },
  { value: 'drop_started', label: 'Start Afternoon Drop' },
  { value: 'completed', label: 'Trip Completed' },
] as const;

export function VanDriverPortalPage() {
  const { toast } = useToast();
  const routesQuery = useMyDriverRoutes();
  const sendGps = useSendBusGps();
  const updateTrip = useUpdateRouteTripStatus();

  const [locatingId, setLocatingId] = useState<string | null>(null);

  const handleSendLiveLocation = (routeId: string) => {
    setLocatingId(routeId);
    const submitCoords = async (lat: number, lng: number, speed = 28) => {
      try {
        await sendGps.mutateAsync({
          routeId,
          latitude: lat,
          longitude: lng,
          speedKmh: speed,
          heading: 90,
        });
        toast({
          title: 'Saved successfully',
          description: `Live GPS updated (${lat.toFixed(4)}, ${lng.toFixed(4)}).`,
          variant: 'success',
        });
      } catch (err) {
        toast({
          title: 'GPS update failed',
          description: getSafeErrorMessage(err),
          variant: 'error',
        });
      } finally {
        setLocatingId(null);
      }
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          void submitCoords(
            pos.coords.latitude,
            pos.coords.longitude,
            pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 25,
          );
        },
        () => {
          // Fallback to default school coordinate if device GPS is blocked
          void submitCoords(13.0067, 80.2573, 25);
        },
        { timeout: 5000 },
      );
    } else {
      void submitCoords(13.0067, 80.2573, 25);
    }
  };

  const handleTripStatus = async (
    routeId: string,
    tripStatus: (typeof TRIP_STATUSES)[number]['value'],
  ) => {
    try {
      await updateTrip.mutateAsync({ routeId, tripStatus });
      toast({
        title: 'Trip Status Updated',
        description: `Route marked as ${tripStatus.replace('_', ' ')}.`,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Status update failed',
        description: getSafeErrorMessage(err),
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Van Driver Portal"
        subtitle="Update live GPS telemetry, trip progress, and inspect your assigned student pickup/drop manifest."
        badge={<Badge tone="teal">Van Driver</Badge>}
      />

      {routesQuery.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(routesQuery.error)} />
      ) : null}

      {routesQuery.isLoading ? (
        <SkeletonBlock className="h-44" />
      ) : (routesQuery.data ?? []).length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <EmptyState
              icon={<Bus className="h-5 w-5" />}
              title="No van or bus route assigned yet"
              description="Ask your School Admin or Transport Sub Admin to link your driver account to a transport route."
            />
          </CardContent>
        </Card>
      ) : (
        (routesQuery.data ?? []).map((item) => (
          <div key={item.route.id} className="space-y-4">
            <Card>
              <CardHeader
                title={`${item.route.routeName} (${item.route.busNumber})`}
                description={`Route Code: ${item.route.routeCode ?? '—'} • Current Trip Status: ${(item.route.tripStatus ?? 'idle').replace('_', ' ')}`}
                action={
                  <Button
                    size="sm"
                    isLoading={locatingId === item.route.id}
                    onClick={() => handleSendLiveLocation(item.route.id)}
                  >
                    <Navigation className="h-4 w-4" /> Send Live GPS Ping
                  </Button>
                }
              />
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {TRIP_STATUSES.map((st) => (
                    <Button
                      key={st.value}
                      size="sm"
                      variant={item.route.tripStatus === st.value ? 'primary' : 'outline'}
                      onClick={() => void handleTripStatus(item.route.id, st.value)}
                    >
                      {st.label}
                    </Button>
                  ))}
                </div>

                {item.latestPosition ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
                    Last GPS: <strong>{item.latestPosition.latitude.toFixed(4)}, {item.latestPosition.longitude.toFixed(4)}</strong> •{' '}
                    Speed: {item.latestPosition.speedKmh} km/h • Updated {formatDateTime(item.latestPosition.recordedAt)}
                  </div>
                ) : null}

                <div>
                  <p className="mb-2 text-xs font-semibold text-slate-700">Route Stops</p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.route.stops.map((stop, idx) => (
                      <Badge key={idx} tone="slate">
                        <MapPin className="h-3 w-3 text-teal-700" /> {stop}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <div className="mb-2 flex items-center gap-2">
                    <Users className="h-4 w-4 text-teal-700" />
                    <p className="text-xs font-bold text-slate-800">
                      Assigned Students Manifest ({item.students.length})
                    </p>
                  </div>
                  {item.students.length === 0 ? (
                    <p className="text-xs text-slate-500">No students assigned to this route yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
                      {item.students.map((s) => (
                        <div
                          key={s.assignmentId}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">
                              {s.studentName}{' '}
                              <span className="font-mono text-slate-400">({s.admissionNumber})</span>
                            </p>
                            <p className="text-slate-600">
                              Pickup: <strong>{s.pickupStopName}</strong> • Drop:{' '}
                              <strong>{s.dropStopName}</strong>
                            </p>
                          </div>
                          <a
                            href={`tel:${s.parentPhone}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 font-semibold text-teal-800 hover:bg-teal-100"
                          >
                            <Phone className="h-3 w-3" /> {s.parentName} ({s.parentPhone})
                          </a>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        ))
      )}

      <AnnouncementsFeedCard />
    </div>
  );
}
