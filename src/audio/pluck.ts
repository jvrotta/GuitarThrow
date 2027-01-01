import { midiToFreq } from '../music';

export type PluckKind = 'open' | 'palm' | 'dead';

/** Seconds rendered and seconds to fade 60 dB, per way of playing. */
const KIND: Record<PluckKind, { length: number; t60: number; bright: number }> = {
  open: { length: 2.4, t60: 3.2, bright: 0.55 },
  palm: { length: 0.5, t60: 0.35, bright: 0.25 },
  dead: { length: 0.09, t60: 0.05, bright: 0.35 },
};

/**
 * One plucked string (Karplus–Strong): a burst of noise goes round a delay line as long as one period,
 * losing a little treble every turn. Same input, same samples. Peak is about 1.
 */
export function renderPluck(midi: number, sampleRate: number, kind: PluckKind = 'open'): Float32Array<ArrayBuffer> {
  const { length, t60, bright } = KIND[kind];
  const freq = midiToFreq(midi);
  const out = new Float32Array(Math.round(length * sampleRate));
  // The averaging filter delays half a sample; an allpass adds the fraction left, or high notes go out of tune.
  const period = sampleRate / freq - 0.5;
  const n = Math.floor(period - 0.1);
  const tune = (1 - (period - n)) / (1 + (period - n));
  const keep = 10 ** (-3 / (freq * t60));

  // Excitation: smoothed noise, minus itself at the picking point (1/6 of the string) for a guitar-like tone.
  const line = new Float32Array(n);
  let seed = midi * 7919 + 17;
  let smooth = 0;
  for (let i = 0; i < n; i++) {
    seed = (seed * 16807) % 2147483647;
    smooth += bright * ((seed / 2147483647) * 2 - 1 - smooth);
    line[i] = smooth;
  }
  const pick = Math.max(1, Math.round(n / 6));
  for (let i = n - 1; i >= pick; i--) line[i]! -= line[i - pick]!;
  const mean = line.reduce((a, b) => a + b, 0) / n;
  let peak = 1e-9;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs((line[i]! -= mean)));

  let last = 0;
  let x1 = 0;
  let y1 = 0;
  for (let i = 0, k = 0; i < out.length; i++) {
    const v = line[k]!;
    out[i] = v / peak;
    const avg = keep * 0.5 * (v + last);
    last = v;
    y1 = tune * avg + x1 - tune * y1;
    x1 = avg;
    line[k] = y1;
    k = k + 1 === n ? 0 : k + 1;
  }
  const fade = Math.min(out.length, Math.round(0.02 * sampleRate));
  for (let i = 0; i < fade; i++) out[out.length - 1 - i]! *= i / fade;
  return out;
}
