import type { Session } from '../../engine';
import type { Subdivision } from '../../music';

/**
 * Metronome on the mic's AudioContext. Clicks are short band-passed noise bursts: no pitch, so the
 * note judge ignores them when the mic hears the speaker (same as a knock). Scheduled ~120 ms ahead.
 */
export class Metronome {
  private readonly burst: AudioBuffer;
  /** Next beat to schedule. */
  private next = Number.NaN;
  /** Last beat clicked. */
  private last = Number.NaN;
  private laps = 0;
  private jumps = 0;

  constructor(private readonly ctx: AudioContext) {
    const n = Math.round(ctx.sampleRate * 0.03);
    this.burst = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = this.burst.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n / 6));
  }

  /** One click at `at` (AudioContext seconds). Level 0 (first of the bar) is brightest, 2 (between beats) softest. */
  click(at: number, level: 0 | 1 | 2, volume: number): void {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.burst;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = [3400, 2300, 1700][level]!;
    band.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.value = volume * [6, 4, 1.8][level]!;
    src.connect(band).connect(gain).connect(ctx.destination);
    src.start(Math.max(ctx.currentTime, at));
  }

  /**
   * Called every animation frame while the clock runs: schedules the clicks about to come for which
   * `audible(beat)` is true. They follow the song's meter, tempo changes and the chosen subdivision.
   */
  schedule(s: Session, volume: number, div: Subdivision, audible: (beat: number) => boolean, now = this.ctx.currentTime): void {
    if (s.laps !== this.laps) {
      // The click of beat B, scheduled ahead, was already the first of the new turn.
      const first = s.loop ? s.loop.a - s.countIn : s.position;
      this.next = s.nextClick(this.last === s.loop?.b ? first + 1e-3 : first, div);
      this.laps = s.laps;
      this.last = Number.NaN;
    } else if (s.jumps !== this.jumps || !(this.next >= s.position - 0.05 && this.next <= s.position + 2.05)) {
      this.next = s.nextClick(s.position - 0.05, div);
    }
    this.jumps = s.jumps;
    const out = (this.ctx as AudioContext & { outputLatency?: number }).outputLatency ?? 0;
    for (let wait = s.until(this.next); wait <= 0.12; wait = s.until(this.next)) {
      const b = this.next;
      if (s.loop && b > s.loop.b + 1e-3) return;
      this.next = s.nextClick(b + 1e-3, div);
      if (!audible(b)) continue;
      this.click(now + wait - (s.mode === 'listen' ? 0 : out), s.clickLevel(b), volume);
      this.last = b;
    }
  }

  reset(): void {
    this.next = Number.NaN;
  }
}
