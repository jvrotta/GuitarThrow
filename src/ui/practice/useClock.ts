import { useEffect, useRef } from 'preact/hooks';
import { Guitar } from '../../audio';
import { WaitSession, type Session } from '../../engine';
import type { Song } from '../../music';
import type { Settings } from '../../storage';
import { SmoothClock } from './clock';
import { Metronome } from './metronome';
import { Playback } from './playback';

interface Refs {
  session: { current: Session | null };
  idle: { current: boolean };
  tickAt: { current: number };
}

interface Events {
  onFinish: () => void;
  /** The loop wrapped back to A. */
  onLap: () => void;
  /** Seconds of the player practicing. */
  onPlayed: (seconds: number) => void;
}

/**
 * The practice clock: every animation frame, while `running` (mic or sound on) and not paused, advances
 * the session and schedules the metronome — the count-in always clicks; in Play-along the click goes
 * on through the song when the setting is on. With `song` (Ouvir) the app also plays it, on the audio clock.
 */
export function useClock(active: boolean, running: boolean, ctx: AudioContext | null, refs: Refs, settings: Settings, song: Song | null, ev: Events) {
  const live = useRef({ running, settings, ev });
  live.current = { running, settings, ev };

  useEffect(() => {
    if (!active) return;
    const metro = ctx ? new Metronome(ctx) : null;
    const guitar = ctx && song ? new Guitar(ctx) : null;
    const play = guitar && song ? new Playback(song, guitar) : null;
    const audio = new SmoothClock();
    let raf = 0;
    let last = performance.now();
    let laps = refs.session.current?.laps ?? 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const s = refs.session.current;
      const l = live.current;
      if (!s || !l.running || refs.idle.current) {
        metro?.reset();
        play?.stop();
        return audio.reset();
      }
      const click = (now?: number) => {
        if (!metro || l.settings.clickVolume === 0) return;
        const always = s.mode !== 'wait' && l.settings.metronome;
        metro.schedule(s, l.settings.clickVolume, l.settings.subdivision, (b) => always || b < s.start, now);
      };
      if (ctx && play) {
        guitar!.volume = l.settings.guitarVolume;
        audio.sync(ctx.currentTime);
        play.schedule(s, audio.time);
        click(audio.time);
        s.tick(audio.step(ctx.currentTime, dt));
      } else s.tick(dt);
      refs.tickAt.current = now / 1000;
      if (!play && !(s instanceof WaitSession && s.away)) l.ev.onPlayed(dt);
      if (s.laps !== laps) {
        laps = s.laps;
        l.ev.onLap();
      }
      if (!play) click();
      if (s.finished) l.ev.onFinish();
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      play?.stop();
    };
  }, [active, ctx, song]);
}
