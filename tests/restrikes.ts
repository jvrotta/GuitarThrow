import { describe, expect, it } from 'vitest';
import { FrameAnalyzer, WaitJudge } from '../src/audio';
import { CHORDS, clap, click, knock, phoneMic, roomClap, roomNoise, silence, SR, strumming, type StringModel } from './synth';

/** Attack times of the hits when the same notes are expected over and over. */
export function hits(signal: Float32Array, target: readonly number[]): number[] {
  const out: number[] = [];
  const judge = new WaitJudge(SR, (j) => j.kind === 'hit' && out.push(j.time));
  const a = new FrameAnalyzer(SR);
  for (let i = 0; i + 512 <= signal.length; i += 512) {
    const f = a.push(signal.subarray(i, i + 512));
    if (!f) continue;
    judge.setTarget(out.length, target);
    judge.push(f);
  }
  return out;
}
export const take = (seconds: number, fn: (x: Float32Array) => void) => {
  const x = silence(seconds);
  fn(x);
  roomNoise(x);
  return phoneMic(x);
};
export const NOTES: Record<string, number[]> = { ...CHORDS, E5: [40, 47], A5: [45, 52], 'Mi grave': [40], 'Lá grave': [45], Ré: [50], Si: [59] };
/** `n` eighths at `bpm`, the first at 0.4 s. */
export const eighths = (bpm: number, n: number) => Array.from({ length: n }, (_, i) => 0.4 + (i * 30) / bpm);

/** Repeated strokes are heard. Slow: each string model and tempo has its own test file, so they run side by side. */
export function strokesSuite(string: StringModel, bpms: number[]) {
  describe('same notes struck again', { timeout: 30_000 }, () => {
    it.each(bpms)('eighths at %i bpm, down and up: at least 95 percent heard, on time, none twice', (bpm) => {
      const times = eighths(bpm, 12);
      let heard = 0;
      let all = 0;
      for (const midis of Object.values(NOTES))
        for (const seed of [1, 2, 3]) {
          const got = hits(take(times[11]! + 0.6, (x) => strumming(x, midis, times, string, seed)), midis);
          expect(got.length).toBeLessThanOrEqual(12);
          heard += times.filter((t) => got.some((g) => Math.abs(g - t) < 0.06)).length;
          all += 12;
        }
      expect(heard / all).toBeGreaterThanOrEqual(0.95);
    });
  });

}

/** Noises over the ringing notes are not heard as strokes. */
export function noisesSuite(string: StringModel) {
  describe('noises over ringing notes that are expected again', { timeout: 30_000 }, () => {
    // The ringing notes are the same under every noise: synthesized once.
    const ringing = new Map<string, Float32Array>();
    const ring = (midis: readonly number[]) => {
      const key = midis.join();
      if (!ringing.has(key)) {
        const x = silence(3.7);
        midis.forEach((m, k) => string(x, m, 0.4 + k * 0.012, { gain: midis.length > 1 ? 0.12 : 0.25 }));
        ringing.set(key, x);
      }
      return ringing.get(key)!;
    };

    it.each([
      ['palma', (x: Float32Array, t: number) => clap(x, t)],
      ['palma com eco', roomClap],
      ['batida no corpo', (x: Float32Array, t: number) => knock(x, t, 0.3, 90 + ((t * 1000) % 200))],
      ['clique do metrônomo', (x: Float32Array, t: number) => click(x, t)],
      ['clique forte', (x: Float32Array, t: number) => click(x, t, 1.2, 3400)],
    ])('%s never counts as a strum', (_noise, fn) => {
      const bad: string[] = [];
      for (const [name, midis] of Object.entries(NOTES))
        for (const bpm of [60, 90, 120]) {
          const times = eighths(bpm, 6).slice(1);
          const got = hits(
            take(times[4]! + 0.8, (x) => {
              x.set(ring(midis).subarray(0, x.length));
              times.forEach((t) => fn(x, t));
            }),
            midis,
          );
          if (got.length !== 1) bad.push(`${name} a ${bpm}: ${got.map((g) => g.toFixed(2))}`);
        }
      expect(bad).toEqual([]);
    });
  });
}
