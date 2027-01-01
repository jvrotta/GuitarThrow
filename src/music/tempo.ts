import type { Song } from './song';

type Timed = Pick<Song, 'tempo' | 'tempos'>;

/** Beats ↔ seconds at the written tempo, following the song's tempo changes. Beats before 0 use the first tempo. */
export class TempoMap {
  /** Start of each stretch of constant tempo. */
  private readonly parts: { beat: number; sec: number; bpm: number }[];

  constructor(song: Timed) {
    this.parts = [{ beat: 0, sec: 0, bpm: song.tempo }];
    for (const t of song.tempos ?? []) {
      const p = this.parts[this.parts.length - 1]!;
      this.parts.push({ beat: t.beat, sec: p.sec + ((t.beat - p.beat) * 60) / p.bpm, bpm: t.bpm });
    }
  }

  private part(key: 'beat' | 'sec', v: number) {
    let i = this.parts.length - 1;
    while (i > 0 && this.parts[i]![key] > v) i--;
    return this.parts[i]!;
  }

  bpmAt(beat: number): number {
    return this.part('beat', beat).bpm;
  }

  seconds(beat: number): number {
    const p = this.part('beat', beat);
    return p.sec + ((beat - p.beat) * 60) / p.bpm;
  }

  beat(seconds: number): number {
    const p = this.part('sec', seconds);
    return p.beat + ((seconds - p.sec) * p.bpm) / 60;
  }
}

/** Time signature in force at `beat`. */
export function meterAt(song: Pick<Song, 'timeSig' | 'meters'>, beat: number): [number, number] {
  let m = song.timeSig;
  for (const c of song.meters ?? []) if (c.beat <= beat + 1e-6) m = c.timeSig;
  return m;
}

/** The song starting at `bpm`; its tempo changes keep their proportion. */
export function withTempo(song: Song, bpm: number): Song {
  const k = bpm / song.tempo;
  return { ...song, tempo: bpm, ...(song.tempos ? { tempos: song.tempos.map((t) => ({ ...t, bpm: t.bpm * k })) } : {}) };
}

/** "95 bpm", or "60–120 bpm" when it changes. */
export function tempoLabel(song: Timed): string {
  const all = [song.tempo, ...(song.tempos ?? []).map((t) => t.bpm)].map(Math.round);
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  return lo === hi ? `${lo} bpm` : `${lo}–${hi} bpm`;
}
