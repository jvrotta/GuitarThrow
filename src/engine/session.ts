import { clickStep, meterAt, meterOf, TempoMap, type Meter, type Song, type Subdivision } from '../music';

/** Result of one event once judged. Wait mode: `hit` = right on the first try, `miss` = needed retries. */
export type EventStatus = 'pending' | 'hit' | 'miss';
export type Mode = 'wait' | 'play';
/** What the practice screen can be doing: the two judged modes, or the app playing (Ouvir). */
export type View = Mode | 'listen';

/** 1–3 stars from accuracy (0..1): ≥ 60% = 1, ≥ 80% = 2, ≥ 95% = 3. */
export function starsFor(accuracy: number): number {
  return accuracy >= 0.95 ? 3 : accuracy >= 0.8 ? 2 : accuracy >= 0.6 ? 1 : 0;
}

/** A loop region in beats: reaching `b` jumps back to `a` (after a count-in). */
export interface Loop {
  a: number;
  b: number;
}

/**
 * What both practice modes share: per-event status, combo, accuracy, a clock in beats that starts with
 * a count-in, seek/restart and an A–B loop. Pure: time is pushed in by tick(dt).
 * `start` is the beat the current stretch begins on; positions before it are its count-in.
 */
export abstract class Session {
  abstract readonly mode: View;
  readonly status: EventStatus[];
  combo = 0;
  bestCombo = 0;
  /** Beat where playing begins (0, a loop's A, the beat jumped to). */
  start = 0;
  /** Current position in beats (before `start` during the count-in). */
  position: number;
  speed = 1;
  loop: Loop | null = null;
  /** Times the loop wrapped (the UI clears its popups then). */
  laps = 0;
  /** Accuracy of the turn of the loop that just ended. */
  lapAccuracy = 1;
  /** Times the clock was moved (seek, restart, recount): sounds scheduled ahead are stale then. */
  jumps = 0;
  /** Played from the first note with no jump or loop: only these runs are records. */
  full = true;
  private slowest = Infinity;
  private readonly tempo: TempoMap;

  constructor(
    readonly song: Song,
    readonly countInBars = 1,
  ) {
    this.status = song.events.map(() => 'pending');
    this.tempo = new TempoMap(song);
    this.position = this.start - this.countIn;
  }

  private meter(beat: number): Meter {
    return meterOf(meterAt(this.song, Math.max(this.start, beat)));
  }

  get countIn(): number {
    return this.meter(this.start).bar * this.countInBars;
  }

  /** Number to show during the count-in (in 6/8 it counts the six eighths). */
  get countNumber(): number | undefined {
    return this.counting ? Math.floor(this.beatInBar(this.position) / this.meter(this.start).unit + 1e-6) + 1 : undefined;
  }

  get counting(): boolean {
    return this.position < this.start;
  }

  /** Seconds per beat now, at the current speed. */
  get spb(): number {
    return 60 / (this.tempo.bpmAt(Math.max(this.start, this.position)) * this.speed);
  }

  /** The slowest speed used since the run began: what the record is saved with. */
  get runSpeed(): number {
    return Math.min(this.slowest, this.speed);
  }

  /** Beat number inside its bar (0 = downbeat); in the count-in, counted from where it starts. */
  beatInBar(beat: number): number {
    if (beat < this.start) {
      const { bar } = this.meter(this.start);
      return (((beat - this.start) % bar) + bar) % bar;
    }
    let bar = 0;
    for (const b of this.song.bars) if (b <= beat + 1e-6) bar = b;
    return beat - bar;
  }

  /** The first metronome click at or after `beat`, counted from each bar's start; the count-in counts every unit. */
  nextClick(beat: number, div: Subdivision = 1): number {
    const b = beat - 1e-6;
    const m = this.meter(b);
    const step = b < this.start ? m.unit : clickStep(m, div);
    const at = this.beatInBar(b);
    const click = b - at + Math.ceil(at / step) * step;
    const bar = this.song.bars.find((x) => x > b) ?? Infinity;
    return b < this.start ? Math.min(click, this.start) : Math.min(click, bar);
  }

  /** Strength of a click: 0 = first of the bar, 1 = pulse, 2 = in between. */
  clickLevel(beat: number): 0 | 1 | 2 {
    const at = this.beatInBar(beat + 1e-6);
    const off = at % this.meter(beat).pulse;
    return at < 1e-3 ? 0 : off < 1e-3 ? 1 : 2;
  }

  /** Real seconds from now until `beat`. */
  until(beat: number): number {
    return this.seconds(this.position, beat);
  }

  /** Real seconds between two beats, at the current speed. */
  seconds(from: number, to: number): number {
    return (this.time(to) - this.time(from)) / this.speed;
  }

  /** Judged-right events over judged events (1 when nothing judged yet). */
  get accuracy(): number {
    let judged = 0;
    let hits = 0;
    for (const s of this.status) {
      if (s === 'pending') continue;
      judged++;
      if (s === 'hit') hits++;
    }
    return judged ? hits / judged : 1;
  }

  /** The song (or the loop) is over. */
  abstract get finished(): boolean;

  /** Advance the clock by `dt` seconds of real time. */
  abstract tick(dt: number): void;

  /** Song time (s, at speed 1) of a beat; the count-in runs at the tempo of the beat it leads to. */
  protected time(beat: number): number {
    const t = this.tempo.seconds(this.start);
    return beat < this.start ? t - ((this.start - beat) * 60) / this.tempo.bpmAt(this.start) : this.tempo.seconds(beat);
  }

  /** The beat `seconds` of real time after (or before) `beat`. */
  shift(beat: number, seconds: number): number {
    const t = this.time(beat) + seconds * this.speed;
    const s = this.tempo.seconds(this.start);
    return t < s ? this.start - ((s - t) * this.tempo.bpmAt(this.start)) / 60 : this.tempo.beat(t);
  }

  /** Where the clock is after `dt` seconds; notes the speed it was played at. */
  protected advance(dt: number): number {
    if (!this.counting) this.slowest = Math.min(this.slowest, this.speed);
    return this.shift(this.position, dt);
  }

  /** Jump to `beat`; events from there on are pending again. */
  seek(beat: number): void {
    this.jumps++;
    const first = this.firstAt(beat);
    this.resetFrom(first);
    this.start = this.position = beat;
    this.combo = 0;
    this.full = first === 0 && !this.loop;
    if (this.full) this.slowest = Infinity;
  }

  restart(): void {
    this.jumps++;
    this.resetFrom(0);
    this.combo = 0;
    this.bestCombo = 0;
    this.slowest = Infinity;
    this.full = !this.loop;
    this.start = this.loop?.a ?? 0;
    this.position = this.start - this.countIn;
  }

  /** Going on after a pause (or after the mic was cut). */
  resume(): void {}

  /** Loop over [a, b) (snapped to bars by the caller) or clear it with null. */
  setLoop(loop: Loop | null): void {
    this.loop = loop && loop.b > loop.a ? loop : null;
    if (this.loop) this.full = false;
  }

  protected firstAt(beat: number): number {
    const i = this.song.events.findIndex((e) => e.beat >= beat - 1e-6);
    return i < 0 ? this.song.events.length : i;
  }

  /** Muted strings have no pitch to check. */
  protected judged(index: number): boolean {
    return !this.song.events[index]?.dead;
  }

  protected resetFrom(index: number, until = this.song.events.length): void {
    for (let k = index; k < until; k++) this.status[k] = 'pending';
  }

  protected judge(index: number, ok: boolean): void {
    this.status[index] = ok ? 'hit' : 'miss';
    this.combo = ok ? this.combo + 1 : 0;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
  }

  /** Called by tick(): at the loop end, go back to A with a count-in and replay the region. */
  protected wrapLoop(): boolean {
    const l = this.loop;
    if (!l || this.position < l.b) return false;
    const turn = this.status.slice(this.firstAt(l.a), this.firstAt(l.b)).filter((x) => x !== 'pending');
    this.lapAccuracy = turn.length ? turn.filter((x) => x === 'hit').length / turn.length : 0;
    this.resetFrom(this.firstAt(l.a), this.firstAt(l.b));
    const over = this.position - l.b; // keep the time already past B
    this.start = l.a;
    this.position = l.a - this.countIn + over;
    this.laps++;
    return true;
  }
}
