import type { PitchFrame } from './analyzer';
import { NoteDetector } from './onset';
import { JUDGE_ONSET } from './options';
import { REPEAT_DELAY, REPEAT_MIN_GAP, RepeatCheck, type Partial as Ring } from './repeat';

/** Seconds within which two detections are the same attack. */
const SAME_ATTACK = 0.09;

/** Seconds a played note is taken to ring on. */
const RING_TIME = 1.6;

const same = (a: number, b: number) => Math.abs(a - b) < SAME_ATTACK;

/**
 * Follows the notes of the last hit while they are expected again (strumming one chord, a repeated bass
 * note): every attack, even a soft one, is checked with RepeatCheck, which answers ~0.1 s later.
 */
export class Restrikes {
  /** Lower thresholds than the judge's: a suspicion is enough, the phase check sorts out noises. */
  private readonly soft = new NoteDetector(() => {}, { ...JUDGE_ONSET, riseDb: 3, hfRiseDb: 3, refractory: 4 });
  private readonly check: RepeatCheck;
  private ringing: { key: string; notes: readonly number[]; time: number } | null = null;
  private probes: { time: number; frames: number; before: Ring[] }[] = [];
  /** Attack that left the ringing notes as they were: it cannot be their repeat. */
  private untouched = -1;

  constructor(sampleRate: number) {
    this.check = new RepeatCheck(sampleRate);
  }

  /** These notes were just played, and ring from now on. */
  rings(notes: readonly number[], time: number): void {
    this.ringing = { key: notes.join(), notes, time };
    this.probes = [];
  }

  /** Something else was played. */
  forget(): void {
    this.ringing = null;
    this.probes = [];
  }

  /** Every frame; `attack` and `attackTime` are the judge's own. Returns the group struck again, and when. */
  push(f: PitchFrame, attack: boolean, attackTime: number, groups: readonly number[][]): { group: number; time: number } | null {
    const soft = this.soft.push(f);
    for (const p of this.probes) p.frames++;
    const group = this.again(groups);
    if (group < 0) {
      this.probes = [];
      return null;
    }
    while (this.probes.length && this.probes[0]!.frames >= REPEAT_DELAY) {
      const p = this.probes.shift()!;
      const verdict = this.check.verdict(groups[group]!, p.before, f.samples);
      if (verdict === 'struck') return { group, time: p.time };
      if (verdict === 'ringing' && same(attackTime, p.time)) this.untouched = p.time;
      if (verdict === 'other' && !this.probes.length) {
        this.ringing = null;
        return null;
      }
    }
    const gap = f.time - this.ringing!.time;
    // Right after a loud attack (a knock still sounding, a wide strum) a faint one means nothing.
    const suspect = attack || (soft && f.time - attackTime >= REPEAT_MIN_GAP);
    if (suspect && gap >= REPEAT_MIN_GAP) {
      this.probes.push({ time: f.time, frames: 0, before: this.check.before(groups[group]!, f.samples, gap) });
    }
    return null;
  }

  /** Notes of the last hit that may still ring at `time`. */
  still(time: number): readonly number[] {
    return this.ringing && time - this.ringing.time < RING_TIME ? this.ringing.notes : [];
  }

  /** A noise: the attack at `time` left the ringing notes alone. */
  isNoise(time: number): boolean {
    return same(time, this.untouched);
  }

  /** May the judge not take the attack at `time` for `group`? (No answer yet, or the answer was no.) */
  vetoes(group: number, groups: readonly number[][], time: number): boolean {
    return group === this.again(groups) && (this.isNoise(time) || this.probes.some((p) => same(time, p.time)));
  }

  /** Index of the expected group that is the notes still ringing, or -1. */
  private again(groups: readonly number[][]): number {
    return this.ringing ? groups.findIndex((g) => g.join() === this.ringing!.key) : -1;
  }
}
