import { useEffect, useState } from 'react';
import { MapPin, Phone } from 'lucide-react';
import { ApiError, getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Panel, Split } from '@/shared/components/ui/Kit';
import { cn } from '@/shared/lib/cn';
import { plural } from '@/shared/lib/labels';
import { ChildSwitcher } from '../components/ChildSwitcher';
import { useLiveBus } from '../hooks/useParent';
import { useSelectedChild } from '../hooks/useSelectedChild';
import type { LiveBusDTO } from '../types/parentTypes';

/** A place older than this says little about where the bus is now. */
const FRESH_SECONDS = 180;
const same = (a: string, b: string | null | undefined) => a.trim().toLowerCase() === (b ?? '').trim().toLowerCase();

function ago(seconds: number): string {
  if (seconds < 60) return `${seconds} seconds ago`;
  if (seconds < 3600) return `${plural(Math.floor(seconds / 60), 'minute')} ago`;
  return `${plural(Math.floor(seconds / 3600), 'hour')} ago`;
}

export function ParentBusPage() {
  const { childrenList, selectedChildId, setSelectedChildId } = useSelectedChild();
  const bus = useLiveBus(selectedChildId);
  const noBus = bus.error instanceof ApiError && bus.error.status === 404;
  return (
    <div className="mx-auto max-w-5xl space-y-4 text-[15px]">
      <PageHeader title="Bus" />
      <ChildSwitcher childrenList={childrenList} selectedId={selectedChildId} onSelect={setSelectedChildId} />
      {bus.error && !noBus ? <AlertBanner variant="error" message={getSafeErrorMessage(bus.error)} /> : null}
      {bus.isLoading ? <SkeletonBlock className="h-72 rounded-[18px]" /> : null}
      {noBus ? <p className="rounded-[14px] bg-slate-100 px-4 py-5 text-slate-700">Your child is not on a school bus. The school office can add them.</p> : null}
      {bus.data && !noBus ? <BusDetails bus={bus.data} /> : null}
    </div>
  );
}

function BusDetails({ bus }: { bus: LiveBusDTO }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 5000);
    return () => window.clearInterval(timer);
  }, []);
  const seconds = now !== null && bus.updatedAt ? Math.max(0, Math.round((now - Date.parse(bus.updatedAt)) / 1000)) : null;
  const onTrip = bus.tripStatus === 'pickup_started' || bus.tripStatus === 'drop_started';
  const homeward = bus.tripStatus === 'drop_started' || bus.tripStatus === 'at_school';
  const place = bus.latitude !== null && bus.longitude !== null ? { lat: bus.latitude, lng: bus.longitude } : null;
  const fresh = onTrip && place !== null && seconds !== null && seconds <= FRESH_SECONDS;
  const title =
    bus.tripStatus === 'pickup_started'
      ? 'The bus is on the way to school'
      : bus.tripStatus === 'drop_started'
        ? 'The bus is on the way home'
        : bus.tripStatus === 'at_school'
          ? 'The bus is at school'
          : 'The bus is not running now';
  const yourStop = homeward ? (bus.dropStop ?? bus.nextStop) : bus.nextStop;

  return (
    <Split even>
      <section className={cn('space-y-4 rounded-[18px] p-5 text-white', onTrip ? 'bg-highlight' : 'bg-slate-700')}>
        <div>
          <h2 className="text-[26px] leading-tight font-bold">{title}</h2>
          <p className="mt-1 text-white/85">
            {!onTrip
              ? 'You can follow it here when the driver starts the trip.'
              : place === null || seconds === null
                ? 'Waiting for the first place from the driver’s phone.'
                : fresh
                  ? `Seen ${ago(seconds)}`
                  : `Last seen ${ago(seconds)}. The driver’s phone may have no signal.`}
          </p>
        </div>
        {onTrip && place ? (
          <a
            href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=16/${place.lat}/${place.lng}`}
            target="_blank"
            rel="noreferrer"
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-white font-semibold text-highlight"
          >
            <MapPin className="size-5" /> {fresh ? 'See the bus on a map' : 'See where it was last'}
          </a>
        ) : null}
        <div className="flex items-center justify-between gap-3 border-t border-white/30 pt-4">
          <div>
            <p className="font-semibold">{bus.driverName}</p>
            <p className="text-white/85">
              Driver, {bus.routeName}, {bus.busNumber}
            </p>
          </div>
          {bus.driverPhone ? (
            <a href={`tel:${bus.driverPhone}`} aria-label={`Call the driver, ${bus.driverName}`} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-[10px] bg-white px-4 font-semibold text-slate-900">
              <Phone className="size-4" /> Call
            </a>
          ) : null}
        </div>
      </section>
      <Panel title="Stops" sub={yourStop ? `Your stop is ${yourStop}.` : undefined}>
        <ol>
          {bus.stops.map((stop, i) => {
            const yours = same(stop, yourStop);
            return (
              <li key={`${stop}-${i}`} className="grid grid-cols-[18px_minmax(0,1fr)] gap-3">
                <span aria-hidden="true" className="flex flex-col items-center">
                  <span className={cn('mt-1 size-4 shrink-0 rounded-full border-4 bg-white', yours ? 'border-amber-600' : 'border-slate-400')} />
                  {i < bus.stops.length - 1 ? <span className="min-h-4 w-[3px] flex-1 bg-slate-200" /> : null}
                </span>
                <span className={cn('pb-3.5', yours && 'font-semibold')}>
                  {stop}
                  {yours ? ', your stop' : ''}
                </span>
              </li>
            );
          })}
        </ol>
        {bus.stops.length === 0 ? <p className="text-slate-600">The school has not added the stops yet.</p> : null}
      </Panel>
    </Split>
  );
}
