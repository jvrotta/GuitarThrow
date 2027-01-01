import { useRef, useState } from 'preact/hooks';
import { Trainer, type HardBar, type Session } from '../../engine';
import { stepSpeed } from '../speeds';

/** Progressive training: while on, clean turns of the A–B loop raise the speed and poor ones lower it. */
export function useTraining(session: { current: Session | null }, speed: number, setSpeed: (v: number) => void, setRegion: (a: number, b: number) => void, cheer: (text: string) => void) {
  const [on, setOn] = useState(false);
  const trainer = useRef(new Trainer());
  const set = (v: boolean) => {
    trainer.current.reset();
    setOn(v);
  };
  const go = (v: number) => {
    if (session.current) session.current.speed = v;
    setSpeed(v);
  };

  /** A turn of the loop ended. */
  const lap = () => {
    const s = session.current;
    if (!on || !s || s.mode === 'listen') return;
    const step = trainer.current.lap(s.lapAccuracy);
    if (!step) return;
    const next = stepSpeed(speed, step);
    if (next === null) return void (step > 0 && cheer('Trecho pronto em 100%!'));
    go(next);
    cheer(step > 0 ? `Duas voltas limpas: agora a ${Math.round(next * 100)}%` : `Mais devagar: ${Math.round(next * 100)}%`);
  };

  /** From the summary: only this bar, two steps slower, speeding up by itself. */
  const train = (b: HardBar) => {
    const slow = stepSpeed(speed, -1) ?? speed;
    go(stepSpeed(slow, -1) ?? slow);
    set(true);
    setRegion(b.a, b.b);
  };
  return { on, set, lap, train };
}
