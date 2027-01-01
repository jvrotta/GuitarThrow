import { useEffect, useState } from 'preact/hooks';
import { registerSW } from 'virtual:pwa-register';

/** An installed app can stay open for days: look for a new version when it comes back, at most this often. */
const CHECK_MS = 15 * 60_000;

/** Registers the service worker (offline). Returns the function that reloads into a new version, when there is one. */
export function useUpdate(): (() => void) | null {
  const [update, setUpdate] = useState<(() => void) | null>(null);
  useEffect(() => {
    let reg: ServiceWorkerRegistration | undefined;
    let checked = Date.now();
    const apply = registerSW({
      onNeedRefresh: () => setUpdate(() => () => void apply(true)),
      onRegisteredSW: (_url, r) => (reg = r),
    });
    const back = () => {
      if (document.hidden || !reg || Date.now() - checked < CHECK_MS) return;
      checked = Date.now();
      void reg.update().catch(() => {}); // offline
    };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, []);
  return update;
}
