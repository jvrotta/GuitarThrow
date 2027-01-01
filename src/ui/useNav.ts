import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';

interface Entry<S> {
  screen: S;
  /** Screens under this one that Back can reach. */
  depth: number;
  scroll?: number;
}

/**
 * Screen stack on the browser history, so the phone's back gesture, the browser's Back and the app's own
 * back button are the same thing, and a reload stays where it was. `onLeave` runs before every change.
 */
export function useNav<S extends object>(home: S, onLeave: () => void) {
  const saved = () => {
    const s = history.state as Entry<S> | null;
    return s?.screen ? s : null;
  };
  const [cur, setCur] = useState<Entry<S>>(() => saved() ?? { screen: home, depth: 0 });
  const live = useRef(cur);
  const leave = useRef(onLeave);
  leave.current = onLeave;

  const show = (e: Entry<S>) => {
    live.current = e;
    setCur(e);
  };

  useEffect(() => {
    history.scrollRestoration = 'manual';
    history.replaceState(live.current, '');
    const pop = () => {
      leave.current();
      show(saved() ?? { screen: home, depth: 0 });
    };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);

  useLayoutEffect(() => window.scrollTo(0, cur.scroll ?? 0), [cur]);

  return {
    screen: cur.screen,
    depth: cur.depth,
    push(screen: S) {
      leave.current();
      history.replaceState({ ...live.current, scroll: window.scrollY }, '');
      const e = { screen, depth: live.current.depth + 1 };
      history.pushState(e, '');
      show(e);
    },
    replace(screen: S) {
      leave.current();
      const e = { screen, depth: live.current.depth };
      history.replaceState(e, '');
      show(e);
    },
    /** Back to the first screen, dropping everything above it. */
    home() {
      if (live.current.depth > 0) history.go(-live.current.depth);
    },
    back() {
      if (live.current.depth > 0) history.back();
      else if (live.current.screen !== home) this.replace(home);
    },
  };
}
