import { Session } from './session';

export type Timing = 'perfect' | 'good';

/** Timing windows (seconds, either side of the note): Perfeito ≤ 80 ms, Bom ≤ 160 ms. */
export const WINDOW = { perfect: 0.08, good: 0.16 };
/** Seconds the audio judge may take to decide after an attack (analysis window + steady frames). */
export const DECISION = 0.45;

export type TimedOutcome =
  | { kind: 'hit'; index: number; timing: Timing; offsetMs: number }
  /** Right note, outside the window: told apart so the UI can say "adiantado/atrasado". */
  | { kind: 'off'; index: number; offsetMs: number }
  | { kind: 'ignored' };

/**
 * Play-along: the clock runs at tempo × speed and never waits. Each note must be played within the
 * timing window; when its window (plus the judge's decision time) has passed unplayed, it is a miss.
 * Hits come with the attack's position in beats, so timing is measured from the attack, not from
 * when the judge decided.
 */
export class PlayAlongSession extends Session {
  readonly mode = 'play' as const;
  readonly timing: (Timing | null)[];

  constructor(song: ConstructorParameters<typeof Session>[0], countInBars = 1) {
    super(song, countInBars);
    this.timing = song.events.map(() => null);
  }

  get finished(): boolean {
    return !this.loop && this.position >= this.song.length && this.firstPending() < 0;
  }

  /** First event not judged yet in this stretch (events jumped over stay out of it), or -1. */
  private firstPending(): number {
    return this.song.events.findIndex((e, i) => this.status[i] === 'pending' && this.judged(i) && e.beat >= this.start - 1e-6);
  }

  tick(dt: number): void {
    this.position = this.advance(dt);
    const overdue = this.shift(this.position, -(WINDOW.good + DECISION));
    for (let i = this.firstAt(this.start); i < this.song.events.length; i++) {
      const e = this.song.events[i]!;
      if (e.beat >= overdue || (this.loop && e.beat >= this.loop.b)) break;
      if (this.status[i] === 'pending' && this.judged(i)) this.judge(i, false);
    }
    if (this.wrapLoop()) this.timing.fill(null);
    if (!this.loop) this.position = Math.min(this.position, this.shift(this.song.length, WINDOW.good + DECISION) + 1);
  }

  /** Pending events the player may be playing around now (targets for the audio judge). */
  candidates(): number[] {
    const from = Math.max(this.start - 1e-6, this.shift(this.position, -(WINDOW.good + DECISION)));
    const to = this.shift(this.position, WINDOW.good);
    const out: number[] = [];
    this.song.events.forEach((e, i) => {
      if (this.status[i] === 'pending' && this.judged(i) && e.beat >= from && e.beat <= to) out.push(i);
    });
    return out;
  }

  /** The judge heard the notes of event `heard`, attacked at `beat`: of equal events close by, the nearest was played. */
  hit(heard: number, beat: number): TimedOutcome {
    if (this.status[heard] !== 'pending') return { kind: 'ignored' };
    const notes = (i: number) => this.song.events[i]!.notes.map((n) => n.midi).sort((a, b) => a - b).join();
    const far = (i: number) => Math.abs(this.song.events[i]!.beat - beat);
    const key = notes(heard);
    const index = this.candidates().reduce((best, i) => (notes(i) === key && far(i) < far(best) ? i : best), heard);
    const e = this.song.events[index]!;
    const offset = (this.time(beat) - this.time(e.beat)) / this.speed;
    const offsetMs = Math.round(offset * 1000);
    if (Math.abs(offset) > WINDOW.good) return { kind: 'off', index, offsetMs };
    const timing: Timing = Math.abs(offset) <= WINDOW.perfect ? 'perfect' : 'good';
    this.judge(index, true);
    this.timing[index] = timing;
    return { kind: 'hit', index, timing, offsetMs };
  }

  /** The clock never waits, so a jump counts in to the chosen beat. */
  override seek(beat: number): void {
    super.seek(beat);
    this.position = this.start - this.countIn;
    this.timing.fill(null, this.firstAt(beat));
  }

  override restart(): void {
    super.restart();
    this.timing.fill(null);
  }

  /** Counts in again to the beat where it stopped (or to the first note still waiting for a verdict). */
  override resume(): void {
    this.jumps++;
    if (!this.counting) {
      const next = this.song.events[this.firstPending()]?.beat ?? this.position;
      this.start = Math.max(this.start, Math.floor(Math.min(next, this.position)));
    }
    this.position = this.start - this.countIn;
  }
}
