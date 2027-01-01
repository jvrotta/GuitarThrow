import { describe, expect, it } from 'vitest';
import { DEFAULT_JUDGE, JUDGE_ONSET } from '../src/audio';
import type { PitchFrame } from '../src/audio/analyzer';
import { ChordTracker } from '../src/audio/chord';
import type { NoteEvidence } from '../src/audio/harmonic';
import { NoteDetector } from '../src/audio/onset';

/** What real guitar (GuitarSet) showed that the synthetic one did not. */
describe('judge — lessons from real guitar', () => {
  const attacks = (hop: number, hf: number) => {
    const d = new NoteDetector(() => {}, JUDGE_ONSET);
    const frame = (i: number) => ({ time: i / 90, freq: null, db: -30, hopDb: i < 20 ? -30 : -30 + hop, hfDb: i < 20 ? -50 : -50 + hf }) as unknown as PitchFrame;
    return Array.from({ length: 40 }, (_, i) => d.push(frame(i))).filter(Boolean).length;
  };

  it('a soft pluck over ringing strings is an attack, a small swell is not', () => {
    expect(attacks(5.6, 0)).toBe(1);
    expect(attacks(0, 7.5)).toBe(1);
    expect(attacks(4.5, 6)).toBe(0);
  });

  /** Frames needed until the A major chord is heard, with its C# measured 40 cents off. */
  const hears = (mask: number) => {
    const chord = [57, 61, 64];
    const t = new ChordTracker();
    t.setGroups([chord]);
    const ev = Array.from({ length: 49 }, (_, i): NoteEvidence => ({
      midi: 40 + i, score: 1, partials: 6, needed: 3, harmonicity: 1, odd: true,
      mask: 40 + i === 61 ? mask : 0b1111111111,
      cents: 40 + i === 61 ? 40 : 0,
    }));
    let last = -1;
    for (let i = 0; i < DEFAULT_JUDGE.steady; i++) last = t.update(ev, 40, [chord], () => 1, DEFAULT_JUDGE);
    return last;
  };

  it('a chord note whose pitch is pulled by its neighbours counts when its whole series is there', () => {
    expect(hears(0b1111111111)).toBe(0);
    expect(hears(0b0000000011)).toBe(-1); // two partials could be anyone's
  });
});
