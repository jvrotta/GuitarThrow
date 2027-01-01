import { useRef, useState } from 'preact/hooks';
import type { Session } from '../../engine';
import type { Song } from '../../music';

/** A–B loop: off → A marked (waiting for B) → on. */
export type LoopStep = 'off' | 'a' | 'on';

/** Moving around the song: jump to a point, bar by bar, and the A–B loop. `moved` runs after every jump. */
export function useTransport(song: Song | null, s: Session | null, moved: () => void) {
  const [loopStep, setLoopStep] = useState<LoopStep>('off');
  const loopA = useRef(0);

  const barStart = (b: number) => song?.bars.filter((x) => x <= b + 1e-6).pop() ?? 0;
  const barEnd = (b: number) => song?.bars.find((x) => x > b + 1e-6) ?? song?.length ?? 0;
  const here = () => Math.min(Math.max(s!.start, s!.position), song!.length - 0.01);

  /** Espera holds on any note; the modes that run on go to the start of a bar. */
  const seek = (beat: number) => {
    if (!s || !song) return;
    s.seek(s.mode === 'wait' ? beat : barStart(Math.min(beat, song.length - 0.01)));
    moved();
  };
  const jumpBar = (dir: -1 | 1) => {
    if (!s || !song) return;
    const pos = here();
    const bar = barStart(pos);
    if (dir > 0) return void (barEnd(pos) < song.length && seek(barEnd(pos)));
    seek(pos - bar > 1 ? bar : barStart(Math.max(0, bar - 0.01)));
  };
  const tapLoop = () => {
    if (!s || !song) return;
    const pos = here();
    if (loopStep === 'off') {
      loopA.current = barStart(pos);
      setLoopStep('a');
    } else if (loopStep === 'a') {
      s.setLoop({ a: loopA.current, b: Math.max(barEnd(pos), barEnd(loopA.current)) });
      s.restart();
      setLoopStep('on');
      moved();
    } else {
      s.setLoop(null);
      setLoopStep('off');
    }
  };

  /** Repeats [a, b) from now on. */
  const setRegion = (a: number, b: number) => {
    if (!s) return;
    s.setLoop({ a, b });
    s.restart();
    setLoopStep('on');
    moved();
  };

  /** Start of the bar being played. */
  const bar = () => (s && song ? barStart(here()) : 0);
  return { loopStep, seek, jumpBar, tapLoop, setRegion, bar };
}
