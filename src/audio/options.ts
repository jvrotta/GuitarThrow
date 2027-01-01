import type { ScoreOptions } from './harmonic';
import { DEFAULT_ONSET, type OnsetOptions } from './onset';

/** Tuning of the judge (judge.ts). */
export interface JudgeOptions extends ScoreOptions {
  /** Frames after an attack that are examined (~320 ms; the 8192-sample window needs ~100 ms to fill). */
  window: number;
  /** Consecutive frames a note must hold its pitch (within `drift`) to count. */
  steady: number;
  /** Minimum harmonicity of a note (share of new energy on its partials). */
  harmonicity: number;
  /** The target must score at least this share of the best candidate (octave ties, chords). */
  rival: number;
  /** Steady frames a different note must win before an attack counts as a wrong note… */
  votes: number;
  /** …with its pitch varying at most this much (cents) over those frames. */
  voteSpread: number;
  /** Max pitch change between frames (cents): a string holds its pitch, a voice glides. */
  drift: number;
  /** Max distance from the nominal note (cents); beyond that, tune the guitar. */
  maxCents: number;
  /** Chords: share of the new energy their notes must explain together, above chance. */
  coverage: number;
}

export const DEFAULT_JUDGE: JudgeOptions = {
  window: 30,
  steady: 3,
  snr: 10,
  prominence: 4,
  octave: 0.12,
  harmonicity: 0.6,
  rival: 0.7,
  votes: 4,
  voteSpread: 10,
  drift: 5,
  maxCents: 25,
  coverage: 0.5,
};

/**
 * Plucks rise within a few ms: a short lookback ignores slow swells such as speech syllables. Thresholds chosen on real
 * guitar (GuitarSet); 5 dB already hears an echoed clap as a strum.
 */
export const JUDGE_ONSET: OnsetOptions = { ...DEFAULT_ONSET, lookback: 3, riseDb: 5.5, hfRiseDb: 7 };
