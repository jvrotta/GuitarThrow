/**
 * Maps the analyzer clock (seconds of mic audio received) to performance.now() seconds. Frames arrive
 * with a variable delay; the smallest delay seen is the best estimate, allowed to creep up slowly so a
 * drift between the audio and the page clocks is followed.
 */
export class ClockMap {
  private offset = Number.POSITIVE_INFINITY;

  observe(audioTime: number, now = performance.now() / 1000): void {
    const d = now - audioTime;
    this.offset = d < this.offset ? d : this.offset + 2e-5;
  }

  /** Page time (s) of an analyzer time, minus the calibrated latency. */
  toPage(audioTime: number, latencyMs = 0): number {
    return audioTime + this.offset - latencyMs / 1000;
  }
}

/** Seconds between reading the audio clock and the earliest sound: room for a strum to start on time. */
export const LEAD = 0.05;

/**
 * The audio clock without its steps: some devices update currentTime every 10–20 ms, which would make the
 * tab jerk. It advances with the frames and leans towards the audio clock, so sounds scheduled from `time` stay exact.
 */
export class SmoothClock {
  time = Number.NaN;

  /** Brings `time` to now when stopped or left behind (a hidden page). Call before scheduling. */
  sync(audioTime: number): void {
    if (!(Math.abs(audioTime + LEAD - this.time) < 0.1)) this.time = audioTime + LEAD;
  }

  /** Goes on by a frame of `dt` seconds; returns how much it really advanced. */
  step(audioTime: number, dt: number): number {
    const d = Math.max(0, dt + (audioTime + LEAD - this.time) * 0.1);
    this.time += d;
    return d;
  }

  reset(): void {
    this.time = Number.NaN;
  }
}
