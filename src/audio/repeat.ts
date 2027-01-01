import { midiToFreq } from '../music';

/** What an attack did to notes that were already ringing. `ringing`: nothing, a noise; `other`: new notes
 * sound instead; `unclear`: too little of them left to tell. */
export type RepeatVerdict = 'struck' | 'ringing' | 'other' | 'unclear';

const N = 4096; // ~85 ms: short enough to fit between two strokes
const HOP = 512;
/** Hops after the attack frame when the answer is ready (~107 ms). */
export const REPEAT_DELAY = 10;
/** Shortest time between two strokes that can be told apart (seconds). */
export const REPEAT_MIN_GAP = 0.15;
const MIN_HZ = 100;
const MAX_HZ = 1800;
const MIN_PARTIALS = { few: 4, chord: 6 };
/** A partial that agrees this much with the foretold phase went on untouched (1 = exactly, ~0 = new start). */
const IN_PHASE = 0.7;
/**
 * Struck again when less than this share of the partials went on untouched and they agree, on average, less than
 * MEAN. An up-stroke leaves the low strings of a chord alone, so chords allow more of them.
 */
const UNTOUCHED = { few: 0.5, chord: 0.6 };
const MEAN = 0.5;
/** With this few untouched, no need to ask for the mean. */
const CLEARLY = 0.3;
/** A partial this much weaker than before is lost. */
const LOST = 0.25;
/** Share of the notes' own lines sounding now, less the share of partials lost: below this, other notes were played. */
const SAME_NOTES = 0.5;
const SILENT = 0.3; // magnitude of a partial at about −70 dBFS
/** Fainter than this before the attack, any noise turns its phase. */
const RINGS = 0.8;

export interface Partial {
  /** Frequency measured just before the attack (Hz). */
  f: number;
  rang: boolean;
  /** Just before: magnitude, phase; drift of the phase (rad/sample) and decay (per sample) around f. */
  mag: number;
  phase: number;
  drift: number;
  decay: number;
}

const win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
const wrap = (p: number) => p - 2 * Math.PI * Math.round(p / (2 * Math.PI));

/**
 * Were these ringing notes struck again? A string left alone goes on with its phase, which can be foretold
 * from just before the attack; plucking it starts a new vibration at another phase. So a clap, a knock or
 * the metronome leave the phases where they should be, however loud, and a soft up-stroke does not —
 * unlike the level, which a soft stroke may even lower.
 */
export class RepeatCheck {
  private nominal: number[] = [];
  /** Lines of each note, not beating with another note's. */
  private own: number[][] = [];
  private key = '';

  constructor(private readonly sampleRate: number) {}

  /** The notes just before an attack. Call on its frame; `samples` = the last 8192. `gap` = seconds since the previous stroke. */
  before(midis: readonly number[], samples: Float32Array, gap: number): Partial[] {
    const key = midis.join();
    if (key !== this.key) {
      this.key = key;
      this.own = midis.map((m) => lines(m, midis, 8));
      this.nominal = checkable(midis);
    }
    const end = samples.length - 2 * HOP; // the attack may have begun one hop earlier
    const long = (gap > 0.24 ? 5 : 2) * HOP;
    const sr = this.sampleRate;
    return this.nominal.map((f0) => {
      let f = f0;
      let mag = 0;
      let phase = 0;
      for (const cents of [-25, -12, 0, 12, 25]) {
        const g = f0 * 2 ** (cents / 1200);
        const x = this.dft(samples, end, g);
        if (x.mag > mag) ({ mag, phase } = ((f = g), x));
      }
      if (mag < RINGS || mag < 6 * this.around(samples, end, f)) return { f, rang: false, mag, phase, drift: 0, decay: 1 };
      // Real frequency from how the phase moves: one hop says which turn it is, the longer step is precise.
      const turn = (2 * Math.PI * f) / sr;
      const one = wrap(phase - this.dft(samples, end - HOP, f).phase - turn * HOP) / HOP;
      const past = this.dft(samples, end - long, f);
      const part = wrap(phase - past.phase - turn * long);
      const drift = (part + 2 * Math.PI * Math.round((one * long - part) / (2 * Math.PI))) / long;
      return { f, rang: true, mag, phase, drift, decay: Math.min(1, mag / (past.mag || 1)) ** (1 / long) };
    });
  }

  /** What the attack did to them. Call REPEAT_DELAY frames after before(). */
  verdict(midis: readonly number[], before: readonly Partial[], samples: Float32Array): RepeatVerdict {
    const t = (REPEAT_DELAY + 2) * HOP;
    const votes: { agree: number; weight: number }[] = [];
    let fresh = 0;
    let rang = 0;
    let lost = 0;
    for (const p of before) {
      const now = this.dft(samples, samples.length, p.f);
      const noise = this.around(samples, samples.length, p.f);
      if (p.rang) {
        rang++;
        if (now.mag < LOST * p.mag || this.skirt(samples, p.f, 9, 1.3 * now.mag)) lost++;
      }
      if (now.mag > 8 * noise && now.mag > 2 * SILENT && now.mag > 2 * p.mag) {
        fresh++; // a new clean line: only a string makes one
        votes.push({ agree: 0, weight: Math.sqrt(now.mag) });
      } else if (p.rang && now.mag > 3 * noise && now.mag > SILENT) {
        const left = p.mag * Math.max(0.4, p.decay ** t);
        const off = now.phase - (p.phase + ((2 * Math.PI * p.f) / this.sampleRate + p.drift) * t);
        votes.push({ agree: (2 * now.mag * left * Math.cos(off)) / (now.mag ** 2 + left ** 2), weight: Math.sqrt(p.mag) });
      }
    }
    if (this.present(samples) - lost / (rang || 1) < SAME_NOTES) return fresh ? 'other' : 'ringing';
    const size = midis.length > 2 ? 'chord' : 'few';
    if (votes.length < MIN_PARTIALS[size]) return fresh ? 'unclear' : 'ringing';
    // Counted one by one and by strength: a voice turns a few strong partials, noise turns the many faint ones.
    const broke = (weight: (v: { weight: number }) => number) => {
      const all = votes.reduce((s, v) => s + weight(v), 0);
      const untouched = votes.reduce((s, v) => s + (v.agree > IN_PHASE ? weight(v) : 0), 0) / all;
      const mean = votes.reduce((s, v) => s + v.agree * weight(v), 0) / all;
      return untouched < CLEARLY || (untouched < UNTOUCHED[size] && mean < MEAN);
    };
    return broke(() => 1) && broke((v) => v.weight) ? 'struck' : 'ringing';
  }

  /** Share of the notes' own lines that sound now, averaged over the notes. */
  private present(x: Float32Array): number {
    const notes = this.own.filter((fs) => fs.length);
    const heard = (f: number) => {
      const { mag } = this.dft(x, x.length, f);
      return mag > SILENT && mag > 3 * this.around(x, x.length, f) && !this.skirt(x, f, 10, mag);
    };
    return notes.reduce((sum, fs) => sum + fs.filter(heard).length / fs.length, 0) / (notes.length || 1);
  }

  /** Is what sounds at f only the side of a stronger line close by? */
  private skirt(x: Float32Array, f: number, off: number, mag: number): boolean {
    return this.dft(x, x.length, f - off).mag > mag || this.dft(x, x.length, f + off).mag > mag;
  }

  /** Level between the partials, on the quieter side. */
  private around(x: Float32Array, end: number, f: number): number {
    return Math.min(this.dft(x, end, f - 32).mag, this.dft(x, end, f + 32).mag);
  }

  /** One frequency of the N samples of `x` up to `end`. */
  private dft(x: Float32Array, end: number, f: number): { mag: number; phase: number } {
    const w = (2 * Math.PI * f) / this.sampleRate;
    const c = Math.cos(w);
    const s = Math.sin(w);
    let a = 1;
    let b = 0;
    let re = 0;
    let im = 0;
    for (let i = 0, o = end - N; i < N; i++, o++) {
      const v = win[i]! * x[o]!;
      re += v * a;
      im -= v * b;
      const next = a * c - b * s;
      b = b * c + a * s;
      a = next;
    }
    return { mag: Math.hypot(re, im), phase: Math.atan2(im, re) };
  }
}

/** The first `count` partials of `m` in range that do not beat against a partial of another of the notes close by. */
function lines(m: number, midis: readonly number[], count: number): number[] {
  const all = Array.from({ length: count }, (_, k) => (k + 1) * midiToFreq(m));
  return all.filter((f) => {
    if (f < MIN_HZ || f > MAX_HZ) return false;
    return !midis.some((n) => {
      const g = Math.max(1, Math.round(f / midiToFreq(n))) * midiToFreq(n);
      return n !== m && Math.abs(g - f) < 30 && Math.abs(1200 * Math.log2(g / f)) > 6;
    });
  });
}

/** Partials whose phase means something, each once. */
function checkable(midis: readonly number[]): number[] {
  const out: number[] = [];
  for (const m of midis) for (const f of lines(m, midis, midis.length > 1 ? 6 : 10)) if (!out.some((g) => Math.abs(g - f) < 3)) out.push(f);
  return out;
}
