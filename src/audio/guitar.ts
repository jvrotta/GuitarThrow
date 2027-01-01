import { renderPluck, type PluckKind } from './pluck';

/** One movement of the hand: a note or a strum. */
export interface Strike {
  notes: readonly { string: number; midi: number }[];
  /** Seconds the notes are held. */
  hold: number;
  stroke: 'down' | 'up';
  accent?: boolean;
  palm?: boolean;
  dead?: boolean;
}

/** Seconds between neighbouring strings in a strum. */
const SPREAD = 0.011;

/** The guitar of Ouvir. Every string is one voice: striking it again cuts what it was playing. */
export class Guitar {
  private readonly out: AudioNode;
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly voices = new Map<number, { src: AudioBufferSourceNode; gain: GainNode }>();

  constructor(private readonly ctx: AudioContext) {
    // Body of the instrument: two broad resonances and less treble; the compressor keeps full chords from clipping.
    const filter = (type: BiquadFilterType, freq: number, gain = 0, q = 0.8) => {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.gain.value = gain;
      f.Q.value = q;
      return f;
    };
    const first = filter('peaking', 115, 4);
    first.connect(filter('peaking', 230, 3)).connect(filter('lowpass', 5200)).connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    // connect() returns its argument, so the chain above is complete; notes enter at the first filter.
    this.out = first;
  }

  private buffer(midi: number, kind: PluckKind): AudioBuffer {
    const key = `${midi}${kind}`;
    let b = this.buffers.get(key);
    if (!b) {
      const data = renderPluck(midi, this.ctx.sampleRate, kind);
      b = this.ctx.createBuffer(1, data.length, this.ctx.sampleRate);
      b.copyToChannel(data, 0);
      this.buffers.set(key, b);
    }
    return b;
  }

  /** Renders the sounds ahead of time, so the first strum is not late. */
  prepare(strikes: Iterable<Pick<Strike, 'notes' | 'palm' | 'dead'>>): void {
    for (const s of strikes) for (const n of s.notes) this.buffer(n.midi, s.dead ? 'dead' : s.palm ? 'palm' : 'open');
  }

  /** Plays at `at` (AudioContext seconds). Down goes from the low E to the high one; up is lighter. */
  strike(at: number, s: Strike): void {
    const notes = [...s.notes].sort((a, b) => (s.stroke === 'down' ? b.string - a.string : a.string - b.string));
    const level = (notes.length > 1 ? 0.3 : 0.5) * (s.accent ? 1.45 : 1) * (s.stroke === 'up' ? 0.8 : 1);
    notes.forEach((n, i) => {
      const t = Math.max(this.ctx.currentTime, at + i * SPREAD);
      this.cut(n.string, t);
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffer(n.midi, s.dead ? 'dead' : s.palm ? 'palm' : 'open');
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(level, t);
      gain.gain.setTargetAtTime(0, t + s.hold, 0.07);
      src.connect(gain).connect(this.out);
      src.start(t);
      src.stop(t + s.hold + 0.5);
      this.voices.set(n.string, { src, gain });
    });
  }

  private cut(string: number, t: number): void {
    const v = this.voices.get(string);
    if (!v) return;
    this.voices.delete(string);
    v.gain.gain.cancelScheduledValues(t);
    v.gain.gain.setTargetAtTime(0, t, 0.006);
    v.src.stop(t + 0.05);
  }

  /** Stops everything, also what is scheduled. */
  silence(): void {
    for (const v of this.voices.values()) {
      v.gain.gain.cancelScheduledValues(0);
      v.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.01);
      v.src.stop(this.ctx.currentTime + 0.06);
    }
    this.voices.clear();
  }
}
