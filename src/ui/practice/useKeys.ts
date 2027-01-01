import { useEffect, useRef } from 'preact/hooks';

interface Keys {
  onPause: () => void;
  onBar: (dir: -1 | 1) => void;
  onLoop: () => void;
  onSkip: () => void;
  onMetronome: () => void;
}

/** Computer keys during the practice: space, ← →, L, P, M. Off while a panel or message is open. */
export function useKeys(active: boolean, keys: Keys) {
  const live = useRef(keys);
  live.current = keys;
  useEffect(() => {
    if (!active) return;
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = live.current;
      // Someone moving with Tab presses the focused button with space: leave that alone.
      if (e.key === ' ' && e.target instanceof HTMLElement && e.target.matches('button:focus-visible')) return;
      if (e.key === ' ') !e.repeat && k.onPause();
      else if (e.key === 'ArrowLeft') k.onBar(-1);
      else if (e.key === 'ArrowRight') k.onBar(1);
      else if (e.key.toLowerCase() === 'l') !e.repeat && k.onLoop();
      else if (e.key.toLowerCase() === 'p') !e.repeat && k.onSkip();
      else if (e.key.toLowerCase() === 'm') !e.repeat && k.onMetronome();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [active]);
}
