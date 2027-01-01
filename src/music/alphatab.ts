// Converts an alphaTab Score into our Song. Used at build time (scripts/build-content.mjs, via Node's
// type stripping — so runtime imports need the .ts extension) and at runtime for imported Guitar Pro /
// MusicXML files (import.ts loads alphaTab lazily). Minimal structural types keep alphaTab out of the bundle.
import { assignFingers } from './fingering.ts';
import { placeNote } from './notes.ts';
import { playOrder, type RepeatSigns } from './repeats.ts';
import type { NoteRef, Song, SongEvent, SongMeta } from './song';

const TICKS_PER_BEAT = 960;
/** alphaTab Fingers → right hand. */
const RIGHT = ['p', 'i', 'm', 'a'] as const;

interface AtNote {
  string: number; // alphaTab: 1 = LOWEST string
  fret: number;
  realValue: number;
  isTieDestination: boolean;
  /** alphaTab Fingers: -2 unknown, -1 none, 0 thumb, 1 index … 4 little. alphaTex {lf 2} = index. */
  leftHandFinger: number;
  /** Same numbers. */
  rightHandFinger?: number;
  isLetRing?: boolean;
  isDead?: boolean;
  isPalmMute?: boolean;
  /** 1 = accent, 2 = heavy accent, 3 = tenuto. */
  accentuated?: number;
}
interface AtBeat {
  playbackStart: number;
  playbackDuration: number;
  notes: AtNote[];
  chord?: { name: string } | null;
  /** 1 = up, 2 = down. */
  pickStroke?: number;
  /** 1 = up, 2 = down; 3 and 4 are slow arpeggios, up and down. */
  brushType?: number;
}
interface AtStaff {
  tuning: number[];
  isPercussion?: boolean;
  bars: { voices: { beats: AtBeat[] }[] }[];
}
interface AtMasterBar extends RepeatSigns {
  start: number;
  timeSignatureNumerator: number;
  timeSignatureDenominator: number;
  /** Tempo changes inside the bar; ratioPosition 0..1 of its full meter. */
  tempoAutomations?: { value: number; ratioPosition: number }[];
}
interface AtScore {
  title: string;
  tempo: number;
  masterBars: AtMasterBar[];
  tracks: { name?: string; staves: AtStaff[] }[];
}

/** Meta fields not present in the score come from the caller (file header or import dialog). */
export function scoreToSong(score: AtScore, meta: Omit<SongMeta, 'tempo' | 'title'> & Partial<SongMeta>): Song {
  // First guitar-like staff (6 strings, not drums); files often start with a vocal or piano track.
  const staves = score.tracks.flatMap((t) => t.staves).filter((st) => !st.isPercussion);
  const staff = staves.find((st) => st.tuning.length === 6) ?? staves[0];
  if (!staff) throw new Error('Partitura sem faixa/pauta.');
  const strings = staff.tuning.length;
  const tuning = strings === 6 ? [...staff.tuning].reverse() : [40, 45, 50, 55, 59, 64];
  const events: SongEvent[] = [];
  const time = timeline(score);

  for (const { index, beat: barBeat } of time.played) {
    // beat.playbackStart is relative to its bar.
    for (const b of staff.bars[index]?.voices[0]?.beats ?? []) {
      const beat = barBeat + b.playbackStart / TICKS_PER_BEAT;
      const dur = b.playbackDuration / TICKS_PER_BEAT;
      // Tied notes continue a previous note: nothing new to play, the note just lasts longer.
      const played = b.notes.filter((n) => !n.isTieDestination);
      if (played.length === 0) {
        const held = events[events.length - 1];
        if (b.notes.length && held && Math.abs(held.beat + held.dur - beat) < 1e-3) held.dur += dur;
        continue;
      }
      // In a chord, a dead string is just not heard; an event of dead strings only is a percussive hit.
      const dead = played.every((n) => n.isDead);
      const sounding = dead ? played : played.filter((n) => !n.isDead);
      const notes: NoteRef[] = sounding
        .map((n) => {
          // Scores without tablature (MusicXML from notation apps) have no string/fret: place the note.
          const pos = strings === 6 && n.string >= 1 && n.fret >= 0 ? { string: strings - n.string + 1, fret: n.fret } : placeNote(n.realValue, tuning);
          return { ...pos, midi: n.realValue, ...(n.leftHandFinger >= 1 ? { finger: n.leftHandFinger } : {}), ...(RIGHT[n.rightHandFinger ?? -1] ? { rh: RIGHT[n.rightHandFinger!] } : {}) };
        })
        .filter((n) => n.fret >= 0)
        .sort((a, c) => a.string - c.string);
      if (notes.length === 0) continue;
      const chord = b.chord?.name;
      const way = b.pickStroke || b.brushType;
      events.push({
        beat,
        dur,
        notes,
        ...(chord ? { chord } : {}),
        ...(way ? { stroke: way % 2 ? 'up' : 'down' } : {}),
        ...(sounding.some((n) => n.accentuated === 1 || n.accentuated === 2) ? { accent: true } : {}),
        ...(!dead && sounding.every((n) => n.isPalmMute) ? { palm: true } : {}),
        ...(dead ? { dead: true } : {}),
        ...(!dead && sounding.some((n) => n.isLetRing) ? { ring: true } : {}),
      });
    }
  }
  events.sort((a, b) => a.beat - b.beat);
  const bars = time.played.map((p) => p.beat);
  assignFingers(events, bars);

  return {
    ...meta,
    title: meta.title ?? score.title,
    tempo: meta.tempo ?? time.tempo,
    timeSig: time.timeSig,
    tuning,
    bars,
    ...(time.tempos.length ? { tempos: time.tempos } : {}),
    ...(time.meters.length ? { meters: time.meters } : {}),
    length: time.length,
    events,
  };
}

/** The bars as played (repeats written out), with where each starts and the tempo/meter changes on the way. */
function timeline(score: AtScore) {
  const mb = score.masterBars;
  const meter = (m: AtMasterBar | undefined): [number, number] => [m?.timeSignatureNumerator ?? 4, m?.timeSignatureDenominator ?? 4];
  const full = (m: AtMasterBar) => (m.timeSignatureNumerator * 4) / m.timeSignatureDenominator;
  const next = (i: number) => mb[i + 1];
  // A pickup bar is shorter than its meter, so lengths come from the written starts.
  const length = (i: number) => (next(i) ? (next(i)!.start - mb[i]!.start) / TICKS_PER_BEAT : full(mb[i]!));

  // Tempo each written bar starts with, and its changes (beats from the bar start).
  let bpm = score.tempo;
  const written = mb.map((m) => {
    const marks = (m.tempoAutomations ?? [])
      .filter((a) => a.value > 0)
      .map((a) => ({ at: a.ratioPosition * full(m), bpm: a.value }))
      .sort((a, b) => a.at - b.at);
    const list = marks[0]?.at === 0 ? marks : [{ at: 0, bpm }, ...marks];
    bpm = list[list.length - 1]!.bpm;
    return list;
  });

  const tempo = written[0]?.[0]!.bpm ?? score.tempo;
  const timeSig = meter(mb[0]);
  const tempos: { beat: number; bpm: number }[] = [];
  const meters: { beat: number; timeSig: [number, number] }[] = [];
  const played: { index: number; beat: number }[] = [];
  let beat = 0;
  let curBpm = tempo;
  let curSig = timeSig;
  for (const index of playOrder(mb)) {
    played.push({ index, beat });
    const sig = meter(mb[index]);
    if (sig.join() !== curSig.join()) meters.push({ beat, timeSig: (curSig = sig) });
    for (const t of written[index]!) if (t.bpm !== curBpm) tempos.push({ beat: beat + t.at, bpm: (curBpm = t.bpm) });
    beat += length(index);
  }
  return { played, tempo, timeSig, tempos, meters, length: beat };
}
