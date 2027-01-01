import { describe, expect, it } from 'vitest';
import type { Song } from '../src/music';

const songs = Object.values(import.meta.glob<Song>('../content/build/*.json', { eager: true, import: 'default' }));

/** What one hand can hold: at most four frets apart, one finger per fret (a finger may lie across strings). */
describe.each(songs)('$id fits the left hand', (song) => {
  it('every attack, with the bass that is still held', () => {
    let bass: { string: number; fret: number; finger?: number } | null = null;
    let chord: string | undefined;
    for (const [i, e] of song.events.entries()) {
      if (song.bars.includes(e.beat) || (e.chord && e.chord !== chord)) bass = null;
      chord = e.chord ?? chord;
      const low = e.notes.find((n) => n.string >= 4);
      if (low) bass = low;
      const held = e.ring && bass && !e.notes.some((n) => n.string === bass!.string) ? [...e.notes, bass] : e.notes;
      const fretted = held.filter((n) => n.fret > 0);
      const frets = fretted.map((n) => n.fret);
      const where = `event ${i}, beat ${e.beat}: ${held.map((n) => `${n.fret}.${n.string}(${n.finger})`).join(' ')}`;
      expect(fretted.length ? Math.max(...frets) - Math.min(...frets) : 0, where).toBeLessThanOrEqual(4);
      for (const a of fretted) for (const b of fretted) if (a.finger === b.finger) expect(a.fret, where).toBe(b.fret);
      expect(e.notes.filter((n) => n.string === e.notes[0]!.string).length, where).toBe(1);
    }
  });
});
