/** Clicks of the standalone metronome. Pure: it is told the audio time and asks for clicks a little ahead. */
export class Ticker {
  bpm = 80;
  beats = 4;
  /** Clicks per beat. */
  div = 1;
  private next: number | null = null;
  private count = 0;

  constructor(private readonly click: (at: number, level: 0 | 1 | 2, beat: number) => void) {}

  /** Call often; schedules every click up to `ahead` seconds from `now`. */
  run(now: number, ahead = 0.15): void {
    // First call, or the page slept: start from now instead of hurrying through the missed clicks.
    if (this.next === null || this.next < now - 0.2) {
      this.next = now + 0.06;
      this.count = 0;
    }
    while (this.next <= now + ahead) {
      const k = this.count % (this.beats * this.div);
      this.click(this.next, k === 0 ? 0 : k % this.div === 0 ? 1 : 2, Math.floor(k / this.div));
      this.next += 60 / this.bpm / this.div;
      this.count++;
    }
  }

  reset(): void {
    this.next = null;
  }
}

/** Tempo from taps (ms timestamps): the average of the last ones, without a pause in between. */
export function tapTempo(taps: readonly number[]): number | null {
  let from = taps.length - 1;
  while (from > 0 && from > taps.length - 6 && taps[from]! - taps[from - 1]! < 2000) from--;
  const n = taps.length - 1 - from;
  return n < 1 ? null : Math.round(60000 / ((taps[taps.length - 1]! - taps[from]!) / n));
}
