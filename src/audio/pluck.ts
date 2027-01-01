import { midiToFreq } from '../music';

export type PluckKind = 'open' | 'palm' | 'dead';

/** Longest sound (s), and how much faster and darker than an open string, per way of playing. */
const KIND: Record<PluckKind, { length: number; decay: number; bright: number }> = {
  open: { length: 4, decay: 1, bright: 1 },
  palm: { length: 0.5, decay: 0.09, bright: 0.45 },
  dead: { length: 0.09, decay: 0.012, bright: 0.6 },
};

/** Where the finger plucks, as a part of the string: harmonics with a node there are missing. */
const PLUCK_AT = 0.19;
/** A string swings in two planes, a hair apart in pitch; the second lasts longer. It gives the note its slow life. */
const DETUNE = 0.00022;

/**
 * One nylon string, built harmonic by harmonic: round (few highs, a soft fingertip), the highs dying first, and
 * the low strings ringing for longer. Same input, same samples. Peak is at most 1.
 */
export function renderPluck(midi: number, sampleRate: number, kind: PluckKind = 'open'): Float32Array<ArrayBuffer> {
  const k = KIND[kind];
  const freq = midiToFreq(midi);
  /** Seconds the fundamental takes to fade 60 dB: about 6 on the low E, 3 on the high one. */
  const t60 = 6.2 * 2 ** (-(midi - 40) / 20) * k.decay;
  const out = new Float32Array(Math.round(Math.min(k.length, t60 * 0.8 + 0.05) * sampleRate));
  const tip = (midi < 55 ? 1500 : 2300) * k.bright;
  for (let h = 1; h * freq < Math.min(7000, sampleRate * 0.45); h++) {
    const f = h * freq;
    const level = (Math.abs(Math.sin(Math.PI * h * PLUCK_AT)) / h) * Math.exp(-0.6 * (f / tip) ** 1.3) + (h < 3 ? 0.02 : 0);
    if (level < 1e-4) continue;
    const fade = t60 / (1 + 0.1 * (h - 1) + (f / 2600) ** 2);
    partial(out, f / sampleRate, 0.72 * level, fade * sampleRate);
    partial(out, (f * (1 + DETUNE)) / sampleRate, 0.28 * level, fade * 1.5 * sampleRate);
  }
  if (kind !== 'palm') knock(out, midi, sampleRate);
  let peak = 1;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  const end = Math.min(out.length, Math.round(0.03 * sampleRate));
  const last = out.length - end;
  for (let i = 0; i < out.length; i++) out[i]! *= (i < last ? 1 : (out.length - 1 - i) / end) / peak;
  return out;
}

/** Adds a sine that fades 60 dB in `t60` samples (a two-term recurrence: no sin() per sample). */
function partial(out: Float32Array, cyclesPerSample: number, level: number, t60: number): void {
  const w = 2 * Math.PI * cyclesPerSample;
  const r = 10 ** (-3 / t60);
  const c = 2 * r * Math.cos(w);
  const end = Math.min(out.length, Math.round(t60 * 1.1));
  let y1 = 0;
  let y2 = (-level * Math.sin(w)) / r;
  for (let i = 0; i < end; i++) {
    out[i]! += y1;
    const y = c * y1 - r * r * y2;
    y2 = y1;
    y1 = y;
  }
}

/** The soft thump of the finger leaving the string: 12 ms of dull noise. */
function knock(out: Float32Array, midi: number, sampleRate: number): void {
  const n = Math.min(out.length, Math.round(0.012 * sampleRate));
  let seed = midi * 7919 + 17;
  let low = 0;
  for (let i = 0; i < n; i++) {
    seed = (seed * 16807) % 2147483647;
    low += 0.12 * ((seed / 2147483647) * 2 - 1 - low);
    out[i]! += low * 0.16 * Math.sin((Math.PI * i) / n);
  }
}
