import { useEffect, useEffectEvent, useState } from 'react';
import { useSendBusGps } from '@/features/school-admin/hooks/useSchoolAdmin';

const LOCATION_TIMEOUT_MS = 15_000;
const SEND_EVERY_MS = 30_000;

export type SharingState = 'off' | 'finding' | 'on' | 'blocked' | 'noSignal' | 'unsupported' | 'offline';

/** Metres per second to km/h. Undefined when the phone gives no speed; a real 0 stays 0. */
function toSpeedKmh(metresPerSecond: number | null): number | undefined {
  return metresPerSecond !== null && metresPerSecond >= 0 ? Math.round(metresPerSecond * 3.6) : undefined;
}

/** Undefined when the phone gives no direction (null, or NaN while standing still). */
function toHeading(degrees: number | null): number | undefined {
  return degrees !== null && degrees >= 0 && degrees <= 360 ? degrees : undefined;
}

/**
 * Sends the bus position while a trip runs and this page is open.
 * Only real readings from the phone are sent: parents see them as the bus position.
 */
export function useBusSharing(routeId: string | null, driving: boolean): SharingState {
  const { mutateAsync } = useSendBusGps();
  const [result, setResult] = useState<SharingState>('finding');
  const supported = typeof navigator !== 'undefined' && Boolean(navigator.geolocation);

  const send = useEffectEvent((isCurrent: () => boolean) => {
    if (!routeId) return;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        mutateAsync({
          routeId,
          latitude: coords.latitude,
          longitude: coords.longitude,
          speedKmh: toSpeedKmh(coords.speed),
          heading: toHeading(coords.heading),
        }).then(
          () => isCurrent() && setResult('on'),
          () => isCurrent() && setResult('offline'),
        );
      },
      (error) => isCurrent() && setResult(error.code === error.PERMISSION_DENIED ? 'blocked' : 'noSignal'),
      { timeout: LOCATION_TIMEOUT_MS, enableHighAccuracy: true },
    );
  });

  const active = driving && routeId !== null && supported;
  useEffect(() => {
    if (!active) return;
    let current = true;
    const isCurrent = () => current;
    send(isCurrent);
    const timer = window.setInterval(() => send(isCurrent), SEND_EVERY_MS);
    return () => {
      current = false;
      window.clearInterval(timer);
    };
  }, [active, routeId]);

  if (!driving) return 'off';
  return supported ? result : 'unsupported';
}
