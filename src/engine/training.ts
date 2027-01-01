import type { Session } from './session';

/** A bar that went wrong, to practice alone: [a, b) in beats, `number` counted from 1. */
export interface HardBar {
  number: number;
  a: number;
  b: number;
  misses: number;
}

/** The bars with most wrong notes, worst first. Very short bars (3/8) take the next one along. */
export function hardBars(s: Session, max = 3): HardBar[] {
  const { bars, length, events } = s.song;
  const ends = [...bars.slice(1), length];
  const out = bars.map((a, i): HardBar => {
    const misses = events.filter((e, k) => e.beat >= a - 1e-6 && e.beat < ends[i]! - 1e-6 && s.status[k] === 'miss').length;
    return { number: i + 1, a, b: ends[i]! - a <= 2 ? (ends[i + 1] ?? ends[i]!) : ends[i]!, misses };
  });
  return out.filter((b) => b.misses > 0).sort((x, y) => y.misses - x.misses || x.a - y.a).slice(0, max);
}

const CLEAN = 0.9;
const POOR = 0.6;
const LAPS = 2;

/** Progressive training of a loop: two clean turns in a row ask for more speed, two poor ones for less. */
export class Trainer {
  private clean = 0;
  private poor = 0;

  /** After each turn: 1 = faster, -1 = slower, 0 = stay. */
  lap(accuracy: number): -1 | 0 | 1 {
    this.clean = accuracy >= CLEAN ? this.clean + 1 : 0;
    this.poor = accuracy < POOR ? this.poor + 1 : 0;
    const step = this.clean >= LAPS ? 1 : this.poor >= LAPS ? -1 : 0;
    if (step) this.reset();
    return step;
  }

  reset(): void {
    this.clean = this.poor = 0;
  }
}
