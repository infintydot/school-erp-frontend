import { useState } from 'react';
import { Bus, MapPin, MapPinOff, Phone } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useMyDriverRoutes, useUpdateRouteTripStatus } from '@/features/school-admin/hooks/useSchoolAdmin';
import type { DriverRouteItem } from '@/features/school-admin/types/schoolAdminTypes';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { EmptyState, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { cn } from '@/shared/lib/cn';
import { useBusSharing, type SharingState } from '../useBusSharing';

type TripStatus = 'idle' | 'pickup_started' | 'at_school' | 'drop_started' | 'completed';

const SHARING: Record<SharingState, string> = {
  off: 'Bus location is not being shared',
  finding: 'Finding the bus location',
  on: 'Parents can see the bus now',
  blocked: 'Parents cannot see the bus',
  noSignal: 'Parents cannot see the bus',
  unsupported: 'Parents cannot see the bus',
  offline: 'Parents cannot see the bus',
};
const SHARING_HELP: Partial<Record<SharingState, string>> = {
  blocked: 'Location is blocked. While parked, turn on location on your phone and allow it for this site in your browser settings.',
  noSignal: 'Your phone cannot find its location. Check that location is turned on. This page keeps trying.',
  unsupported: 'This browser cannot share your location. Open this page in Chrome or Safari on your phone.',
  offline: 'Your location could not be sent. Check your internet connection. This page keeps trying.',
};

const pad = (value: number) => String(value).padStart(2, '0');

/** Stops reached on this trip. Kept on this phone, so a refresh does not lose the place. */
function useStopsReached(routeId: string, status: TripStatus) {
  const now = new Date();
  const keyOf = (trip: TripStatus) =>
    `erp_trip:${routeId}:${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}:${trip}`;
  const read = () => {
    try {
      return Number(window.localStorage.getItem(keyOf(status))) || 0;
    } catch {
      return 0;
    }
  };
  const [, refresh] = useState(0);
  const save = (count: number, trip: TripStatus = status) => {
    try {
      window.localStorage.setItem(keyOf(trip), String(count));
    } catch {
      // Storage can be blocked; the trip still works, one stop at a time.
    }
    refresh((n) => n + 1);
  };
  return [read(), save] as const;
}

export function VanDriverPortalPage() {
  const routes = useMyDriverRoutes();
  const [routeId, setRouteId] = useState<string | null>(null);
  const list = routes.data ?? [];
  const item = list.find((r) => r.route.id === routeId) ?? list[0];

  if (routes.error) return <AlertBanner variant="error" message={getSafeErrorMessage(routes.error)} />;
  if (routes.isLoading) return <SkeletonBlock className="mx-auto h-[600px] max-w-xl" />;
  if (!item) {
    return (
      <EmptyState
        icon={<Bus className="h-5 w-5" />}
        title="You have no route yet"
        description="Ask the school to give you a bus route. It will show here."
      />
    );
  }
  return (
    <div className="mx-auto max-w-xl space-y-4">
      {list.length > 1 ? (
        <SelectInput aria-label="Route" className="h-12 text-base" value={item.route.id} onChange={(event) => setRouteId(event.target.value)}>
          {list.map(({ route }) => (
            <option key={route.id} value={route.id}>
              {route.routeName}, bus {route.busNumber}
            </option>
          ))}
        </SelectInput>
      ) : null}
      <Trip key={item.route.id} item={item} flush={list.length === 1} />
    </div>
  );
}

function Trip({ item, flush }: { item: DriverRouteItem; flush: boolean }) {
  const { route, students } = item;
  const update = useUpdateRouteTripStatus();
  const [error, setError] = useState<string | null>(null);
  const status = (route.tripStatus ?? 'idle') as TripStatus;
  const pickingUp = status === 'pickup_started';
  const driving = pickingUp || status === 'drop_started';
  const [savedReached, setReached] = useStopsReached(route.id, status);
  const sharing = useBusSharing(route.id, driving);

  const stops = route.stops;
  const reached = Math.min(savedReached, stops.length);
  const next = driving ? stops[reached] : undefined;
  const isLast = reached >= stops.length - 1;
  // After the school day has started, the next trip is the way home.
  const goingHome = status === 'at_school' || status === 'drop_started' || status === 'completed';
  const childrenAt = (stop: string) =>
    students.filter((s) => (goingHome ? s.dropStopName : s.pickupStopName).trim().toLowerCase() === stop.trim().toLowerCase());
  const unplaced = students.filter((s) => !stops.some((stop) => childrenAt(stop).includes(s)));

  const change = async (tripStatus: TripStatus) => {
    setError(null);
    try {
      await update.mutateAsync({ routeId: route.id, tripStatus });
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };
  const go = () => {
    if (!driving) {
      const trip = status === 'at_school' ? 'drop_started' : 'pickup_started';
      // A second trip on the same day starts at the first stop again.
      setReached(0, trip);
      return void change(trip);
    }
    if (next && !isLast) return setReached(reached + 1);
    return void change(pickingUp ? 'at_school' : 'completed');
  };

  const title = {
    idle: 'Morning pickup',
    pickup_started: 'Morning pickup',
    at_school: 'At school',
    drop_started: 'Afternoon drop',
    completed: 'Done for today',
  }[status];
  const button = !driving
    ? status === 'at_school'
      ? 'Start afternoon drop'
      : 'Start morning pickup'
    : next && !isLast
      ? `Reached ${next}`
      : pickingUp
        ? 'Reached school'
        : 'Last stop done, finish trip';
  const rest = {
    idle: ['Ready to go', 'Start when you leave for the first stop.'],
    at_school: ['Ready for the way home', 'Start the drop when everyone is on the bus.'],
    completed: ['The last trip is finished', 'Start again when you leave for the next morning pickup.'],
  };
  const help = SHARING_HELP[sharing];
  const SharingIcon = sharing === 'on' || sharing === 'finding' ? MapPin : MapPinOff;

  return (
    <div className="space-y-4 text-base">
      <header className={cn('-mx-4 bg-highlight p-5 text-white sm:mx-0 sm:rounded-2xl', flush && '-mt-4 sm:mt-0')}>
        <h1 className="text-[26px] leading-tight font-bold tracking-[-0.02em]">{title}</h1>
        <p className="mt-0.5 text-highlight-soft">
          Bus {route.busNumber}, {route.routeName}
        </p>
        <p aria-live="polite" className="mt-3.5 flex items-center gap-2 text-[15px] font-semibold">
          <SharingIcon className="size-5 shrink-0" /> {SHARING[sharing]}
        </p>
      </header>
      {help ? <AlertBanner variant="error" message={help} /> : null}
      {error ? <AlertBanner variant="error" message={error} /> : null}

      {next ? (
        <section aria-live="polite" className="rounded-[18px] border-2 border-brand-700 bg-white p-[18px]">
          <p className="text-[15px] font-semibold text-brand-700">Next stop</p>
          <h2 className="mt-0.5 mb-2.5 text-[30px] leading-tight font-bold tracking-[-0.02em]">{next}</h2>
          {childrenAt(next).length === 0 ? <p className="text-slate-600">No children at this stop.</p> : null}
          {childrenAt(next).map((s) => (
            <ChildRow key={s.assignmentId} child={s} />
          ))}
        </section>
      ) : !driving ? (
        <section className="rounded-[18px] border border-hairline bg-white px-[18px] py-[22px]">
          <h2 className="text-2xl leading-tight font-bold">{rest[status as keyof typeof rest][0]}</h2>
          <p className="mt-1.5 text-slate-600">{rest[status as keyof typeof rest][1]}</p>
        </section>
      ) : null}

      <section>
        <h2 className="mb-1 text-[17px] leading-snug font-semibold">All stops</h2>
        {stops.length === 0 ? <p className="text-slate-600">The school has not added stops to this route yet.</p> : null}
        <ol>
          {stops.map((stop, index) => {
            const done = (driving && index < reached) || status === 'completed';
            const current = driving && index === reached;
            const count = childrenAt(stop).length;
            return (
              <li key={`${index}-${stop}`} className="flex min-h-12 items-center gap-3 border-b border-hairline">
                <span
                  aria-hidden="true"
                  className={cn('size-4 shrink-0 rounded-full', done ? 'bg-slate-600' : current ? 'border-[5px] border-brand-700 bg-white' : 'border-2 border-slate-400 bg-white')}
                />
                <span className={cn('flex-1', current && 'font-semibold', done && 'text-slate-600')}>{stop}</span>
                <span className="text-[15px] text-slate-600">
                  {done ? (pickingUp ? 'Picked up' : 'Dropped') : `${count} ${count === 1 ? 'child' : 'children'}`}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
      {unplaced.length > 0 ? (
        <section>
          <h2 className="text-[17px] leading-snug font-semibold">Children without a stop on this route</h2>
          {unplaced.map((s) => (
            <ChildRow key={s.assignmentId} child={s} detail={goingHome ? s.dropStopName : s.pickupStopName} />
          ))}
        </section>
      ) : null}

      <footer className="sticky bottom-[calc(3.5rem+max(0.75rem,env(safe-area-inset-bottom)))] -mx-4 border-t border-hairline bg-white px-5 py-3 sm:mx-0 sm:rounded-2xl sm:border md:bottom-4">
        <Button className="min-h-16 w-full rounded-2xl text-[19px] whitespace-normal" isLoading={update.isPending} onClick={go}>
          {button}
        </Button>
      </footer>
    </div>
  );
}

function ChildRow({ child, detail }: { child: DriverRouteItem['students'][number]; detail?: string }) {
  return (
    <div className="flex min-h-16 items-center gap-3 border-t border-hairline">
      <div className="min-w-0 flex-1">
        <strong className="font-semibold">{child.studentName}</strong>
        <p className="truncate text-[15px] text-slate-600">{detail ?? `Parent ${child.parentName}`}</p>
      </div>
      <a
        href={`tel:${child.parentPhone}`}
        aria-label={`Call ${child.parentName}, parent of ${child.studentName}`}
        className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"
      >
        <Phone className="size-[22px]" />
      </a>
    </div>
  );
}
