import { meterAt } from './tempo';
import type { Song, SongEvent, Stroke } from './song';

/** How a time signature is felt and counted, in quarter-note beats. */
export interface Meter {
  /** Length of a full bar. */
  bar: number;
  /** What is counted aloud: 1 2 3 4; in 6/8 the eighths, 1 2 3 4 5 6. */
  unit: number;
  /** What the foot taps: the unit, or in 6/8, 9/8, 12/8 a group of three eighths. */
  pulse: number;
  compound: boolean;
}

export function meterOf([n, d]: [number, number]): Meter {
  const compound = d >= 8 && n > 3 && n % 3 === 0;
  const unit = 4 / d;
  return { bar: n * unit, unit, pulse: compound ? unit * 3 : unit, compound };
}

/** Clicks per pulse: the beat alone, eighths, triplets. 6/8 already divides by three. */
export type Subdivision = 1 | 2 | 3;

export const clickStep = (m: Meter, div: Subdivision) => (m.compound ? (div > 1 ? m.unit : m.pulse) : m.unit / div);

/** One mark of the count under the tab: "1 e 2 e"; dots for sixteenths and triplets. */
export interface CountMark {
  beat: number;
  text: string;
  /** 0 = first of the bar, 1 = pulse, 2 = in between. */
  level: 0 | 1 | 2;
}

export interface Rhythm {
  /** Hand direction per event (same index as song.events): written, or deduced from where it falls. */
  strokes: Stroke[];
  marks: CountMark[];
  /** Usual shortest time between two events, in beats (a rare ornament does not count). */
  finest: number;
}

const near = (x: number) => Math.abs(x - Math.round(x)) < 0.02;
const frac = (x: number) => x - Math.floor(x + 1e-3);

/**
 * Everything the rhythm lane shows. The strumming hand keeps moving: on the beat it goes down, between
 * beats up (with sixteenths in the bar: down-up-down-up inside each beat; with triplets down-up-down).
 */
export function rhythmOf(song: Song): Rhythm {
  const strokes: Stroke[] = song.events.map((e) => e.stroke ?? 'down');
  const marks: CountMark[] = [];
  const bars = song.bars.length ? song.bars : [0];
  const eighths = song.events.some((e) => !near(e.beat - barAt(bars, e.beat)) && near((e.beat - barAt(bars, e.beat)) * 2));
  let i = 0;
  bars.forEach((start, k) => {
    const end = bars[k + 1] ?? song.length;
    const m = meterOf(meterAt(song, start));
    // A short first bar is a pickup: it is the end of a bar.
    const lead = k === 0 && end - start < m.bar - 1e-3 ? m.bar - (end - start) : 0;
    const hand = Math.max(m.pulse, 1); // in 7/8 the hand alternates by eighths
    const first = i;
    while (i < song.events.length && song.events[i]!.beat < end - 1e-6) i++;
    const inBar = song.events.slice(first, i).map((e) => e.beat - start + lead);
    const ternary = (at: number) => !m.compound && !near((at / hand) * 4) && near((at / hand) * 3);
    const parts = m.compound ? (inBar.some((at) => !near(at / m.unit)) ? 6 : 3) : inBar.some((at) => !ternary(at) && !near((at / hand) * 2)) ? 4 : 2;
    inBar.forEach((at, j) => {
      if (song.events[first + j]!.stroke) return;
      const slot = Math.round(frac(at / hand) * (ternary(at) ? 3 : parts));
      strokes[first + j] = slot % 2 ? 'up' : 'down';
    });

    for (let u = 0; u * m.unit < m.bar - 1e-3; u++) {
      const at = u * m.unit;
      const put = (offset: number, text: string, level: CountMark['level']) => {
        const beat = start + at + offset - lead;
        if (beat >= start - 1e-6 && beat < end - 1e-6) marks.push({ beat, text, level });
      };
      put(0, String(u + 1), u === 0 ? 0 : near(at / m.pulse) ? 1 : 2);
      if (m.unit < 1) continue;
      const inside = inBar.map((x) => (x - at) / m.unit).filter((x) => x > 0.02 && x < 0.98);
      if (inside.some((x) => near(x * 3))) [1, 2].forEach((t) => put((t * m.unit) / 3, '·', 2));
      else if (inside.some((x) => near(x * 4) && !near(x * 2))) ['·', 'e', '·'].forEach((t, q) => put(((q + 1) * m.unit) / 4, t, 2));
      else if (eighths) put(m.unit / 2, 'e', 2);
    }
  });
  const gaps = song.events.slice(1).map((e, k) => e.beat - song.events[k]!.beat).sort((a, b) => a - b);
  return { strokes, marks, finest: gaps[Math.floor(gaps.length * 0.05)] ?? 1 };
}

function barAt(bars: readonly number[], beat: number): number {
  let b = 0;
  for (const x of bars) if (x <= beat + 1e-6) b = x;
  return b;
}

/** Same notes struck again: drawn as a plain block, without repeating the numbers. */
export function sameNotes(a: SongEvent | undefined, b: SongEvent | undefined): boolean {
  return !!a && !!b && a.notes.length > 1 && a.notes.length === b.notes.length && !a.dead === !b.dead && a.notes.every((n, i) => n.string === b.notes[i]!.string && n.fret === b.notes[i]!.fret);
}

/** A chord to draw on the neck: index 0 = string 6 (low E) … 5 = string 1. */
export interface ChordShape {
  name: string;
  /** null = not played. */
  frets: (number | null)[];
  fingers: number[];
  /** Event where the shape starts. */
  from: number;
}

/** A chord played string by string: the hand holds everything that is picked until the next chord name. */
function pickedShape(song: Song, from: number, name: string): ChordShape {
  const shape: ChordShape = { name, frets: Array(6).fill(null), fingers: Array(6).fill(0), from };
  for (let i = from; i < song.events.length; i++) {
    const e = song.events[i]!;
    if (!e.ring || (e.chord && e.chord !== name)) break;
    for (const n of e.notes) {
      if (shape.frets[6 - n.string] !== null) continue; // a melody note on the same string: the shape came first
      shape.frets[6 - n.string] = n.fret;
      shape.fingers[6 - n.string] = n.finger ?? 0;
    }
  }
  return shape;
}

/** The chord shapes of a song, one per change; a single note between two chords does not end the shape. */
export function chordShapes(song: Song): ChordShape[] {
  const out: ChordShape[] = [];
  let name = '';
  let picked = '';
  song.events.forEach((e, from) => {
    if (e.chord) name = e.chord;
    if (e.ring && e.chord) {
      if (e.chord !== picked) out.push(pickedShape(song, from, (picked = e.chord)));
      return;
    }
    if (e.ring && picked) return; // inside a picked chord
    if (e.dead || e.notes.length < (e.chord ? 2 : 3)) return;
    const frets: (number | null)[] = Array(6).fill(null);
    const fingers: number[] = Array(6).fill(0);
    for (const n of e.notes) {
      frets[6 - n.string] = n.fret;
      fingers[6 - n.string] = n.finger ?? 0;
    }
    const last = out[out.length - 1];
    // Fewer strings of the same shape (a light up-stroke) are still that chord.
    if (last && (!name || last.name === name) && frets.every((f, s) => f === null || f === last.frets[s])) return;
    out.push({ name, frets, fingers, from });
    name = ''; // another shape without a name of its own is not this chord
  });
  return out;
}
