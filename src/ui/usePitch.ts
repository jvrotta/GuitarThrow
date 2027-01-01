import { useEffect, useRef, useState } from 'preact/hooks';
import { MedianSmoother, MicError, Opener, startPitchSession, type MicInfo, type PitchFrame, type PitchSession } from '../audio';
import { acquireWakeLock } from './wakeLock';

export type MicStatus = 'idle' | 'starting' | 'running' | 'error';

export interface PitchState {
  status: MicStatus;
  error: string;
  info: MicInfo | null;
  /** The mic's AudioContext while running (metronome, calibration clicks). */
  ctx: AudioContext | null;
  /** Latest raw frame (debug). */
  frame: PitchFrame | null;
  /** Median-smoothed frequency, null when nothing pitched is heard. */
  freq: number | null;
  /** Analysis frames per second actually received. */
  fps: number;
  start(): void;
  stop(): void;
  record(seconds: number): Promise<Uint8Array<ArrayBuffer>>;
  /** Subscribe to every analysis frame (~90×/s); returns unsubscribe. */
  listen(fn: (f: PitchFrame) => void): () => void;
}

/**
 * Owns a PitchSession for a screen. Audio frames arrive ~90×/s; the UI re-renders once per
 * animation frame with the latest values — only when `live` (the tuner); other screens use listen().
 * Stops when the app goes to background (iOS cuts the mic) or when the system takes the mic (a call).
 */
export function usePitch(live: boolean): PitchState {
  const [status, setStatus] = useState<MicStatus>('idle');
  const [error, setError] = useState('');
  const [info, setInfo] = useState<MicInfo | null>(null);
  const [ctx, setCtx] = useState<AudioContext | null>(null);
  const [view, setView] = useState<{ frame: PitchFrame | null; freq: number | null; fps: number }>({
    frame: null,
    freq: null,
    fps: 0,
  });
  const mic = useRef(new Opener<PitchSession>()).current;
  const releaseLock = useRef<() => void>(() => {});
  const latest = useRef({ frame: null as PitchFrame | null, freq: null as number | null, count: 0 });
  const listeners = useRef(new Set<(f: PitchFrame) => void>());

  const stop = () => {
    mic.close();
    releaseLock.current();
    releaseLock.current = () => {};
    setStatus('idle');
    setCtx(null);
    setView({ frame: null, freq: null, fps: 0 });
  };

  const start = () => {
    if (mic.busy) return;
    setStatus('starting');
    setError('');
    const smoother = new MedianSmoother(5);
    // Called synchronously from the tap handler: iOS requires it for audio.
    const onFrame = (f: PitchFrame) => {
      const l = latest.current;
      l.frame = f;
      l.freq = smoother.push(f.freq);
      l.count++;
      for (const fn of listeners.current) fn(f);
    };
    const onLost = () => {
      stop();
      setError('O microfone foi interrompido (ligação ou fone desconectado).');
      setStatus('error');
    };
    mic
      .open(() => startPitchSession(onFrame, undefined, onLost))
      .then(async (s) => {
        if (!s) return; // left before it opened
        setInfo(s.info);
        setCtx(s.ctx);
        setStatus('running');
        const release = await acquireWakeLock();
        if (mic.current === s) releaseLock.current = release;
        else release();
      })
      .catch((e: unknown) => {
        setError(e instanceof MicError ? e.message : `Erro ao abrir o microfone: ${String(e)}`);
        setStatus('error');
      });
  };

  // Render loop + fps counter while running.
  useEffect(() => {
    if (status !== 'running' || !live) return;
    let raf = 0;
    let fps = 0;
    let t0 = performance.now();
    const tick = (now: number) => {
      const l = latest.current;
      if (now - t0 >= 1000) {
        fps = Math.round((l.count * 1000) / (now - t0));
        l.count = 0;
        t0 = now;
      }
      setView({ frame: l.frame, freq: l.freq, fps });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [status, live]);

  // Background → stop; unmount → stop.
  useEffect(() => {
    const onVis = () => document.hidden && stop();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      stop();
    };
  }, []);

  return {
    status,
    error,
    info,
    ctx,
    ...view,
    start,
    stop,
    listen: (fn) => {
      listeners.current.add(fn);
      return () => listeners.current.delete(fn);
    },
    record: (seconds) => mic.current?.record(seconds) ?? Promise.reject(new Error('Microfone desligado.')),
  };
}
