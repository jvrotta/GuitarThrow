import type { Guitar, Strike } from '../../audio';
import type { Session } from '../../engine';
import { rhythmOf, soundUntil, type Song } from '../../music';

/** Next event to play, and in which turn of the loop. */
interface Turn {
  lap: number;
  index: number;
}

/** Seconds scheduled ahead: survives a slow frame, short enough for a pause to feel immediate. */
const AHEAD = 0.15;

/**
 * Plays the events about to come on the guitar. Called every frame with `now` (AudioContext time) read
 * together with the clock. With a loop on, the next turn is scheduled before the clock gets there, so
 * the rhythm does not stumble at B.
 */
export class Playback {
  private next: Turn | null = null;
  private jumps = -1;
  private readonly strikes: Omit<Strike, 'hold'>[];
  private readonly until: number[];

  constructor(
    private readonly song: Song,
    private readonly guitar: Pick<Guitar, 'prepare' | 'strike' | 'silence'>,
  ) {
    const { strokes } = rhythmOf(song);
    this.strikes = song.events.map((e, i) => ({ notes: e.notes, stroke: strokes[i]!, accent: e.accent, palm: e.palm, dead: e.dead }));
    this.until = soundUntil(song);
    guitar.prepare(this.strikes);
  }

  private first(beat: number): number {
    const i = this.song.events.findIndex((e) => e.beat >= beat - 1e-3);
    return i < 0 ? this.song.events.length : i;
  }

  schedule(s: Session, now: number): void {
    if (s.jumps !== this.jumps || !this.next) {
      if (this.next) this.guitar.silence();
      this.jumps = s.jumps;
      this.next = { lap: s.laps, index: this.first(s.position) };
    }
    // At most one turn of the loop per pass: a loop without notes must not spin here.
    for (let turns = 0; turns < 2; ) {
      const at: Turn = this.next;
      const { lap, index } = at;
      const e = this.song.events[index];
      if (!e || (s.loop && e.beat >= s.loop.b - 1e-3)) {
        if (!s.loop || lap > s.laps) return;
        this.next = { lap: lap + 1, index: this.first(s.loop.a) };
        turns++;
        continue;
      }
      const wait = lap > s.laps && s.loop ? s.until(s.loop.b) + s.seconds(s.loop.a, e.beat) : s.until(e.beat);
      if (wait > AHEAD) return;
      const end = Math.min(this.until[index]!, s.loop?.b ?? Infinity);
      this.guitar.strike(now + wait, { ...this.strikes[index]!, hold: s.seconds(e.beat, end) });
      this.next = { lap, index: index + 1 };
    }
  }

  stop(): void {
    this.guitar.silence();
    this.next = null;
  }
}
