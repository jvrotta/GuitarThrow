import { describe, expect, it } from 'vitest';
import { strikesOf, STEP, TAKE_STEPS, TAKES } from '../src/ui/tuner/takes';

describe('guided recordings', () => {
  it('last five seconds and only strike strings that are in the shape', () => {
    expect(TAKE_STEPS * STEP).toBeCloseTo(5);
    for (const t of TAKES) {
      for (const s of t.steps) for (const n of s.strings) expect(t.frets[6 - n], `${t.id} ${n}`).not.toBeNull();
      const all = strikesOf(t);
      expect(all).toHaveLength(TAKE_STEPS);
      for (const { strike } of all) for (const n of strike.notes) expect(n.midi).toBeGreaterThanOrEqual(40);
    }
  });
});
