import { useEffect, useRef, useState } from 'preact/hooks';
import { closeOutput, openOutput } from '../audio';
import { acquireWakeLock } from './wakeLock';

export interface SoundState {
  /** The output's AudioContext while it can play; null = closed, or cut by the system. */
  ctx: AudioContext | null;
  /** Call inside the tap (iOS only starts audio there). */
  start(): void;
  stop(): void;
}

/** Sound for Ouvir, with the mic closed. Stops in the background and when the system takes the audio (a call). */
export function useSound(): SoundState {
  const [ctx, setCtx] = useState<AudioContext | null>(null);
  const open = useRef<AudioContext | null>(null);
  const releaseLock = useRef<() => void>(() => {});

  const stop = () => {
    if (open.current) closeOutput(open.current);
    open.current = null;
    releaseLock.current();
    releaseLock.current = () => {};
    setCtx(null);
  };
  const start = () => {
    if (open.current) return;
    const c = openOutput();
    open.current = c;
    const changed = () => {
      if (open.current !== c) return;
      if (c.state === 'running') setCtx(c);
      else stop();
    };
    c.addEventListener('statechange', changed);
    if (c.state === 'running') setCtx(c);
    void acquireWakeLock().then((release) => {
      if (open.current === c) releaseLock.current = release;
      else release();
    });
  };

  useEffect(() => {
    const onVis = () => document.hidden && stop();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      stop();
    };
  }, []);

  return { ctx, start, stop };
}
