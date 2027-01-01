import { rhythmOf, rightHandOf, sameNotes, type Rhythm, type Song } from '../../music';
import type { TabNeeds } from './geometry';

/** A song ready to draw: what does not change from frame to frame. */
export interface TabScore extends TabNeeds {
  song: Song;
  rhythm: Rhythm;
  /** Strums equal to the one before, drawn as plain blocks. The first of each bar shows its frets again. */
  repeats: boolean[];
  /** Right-hand letters per event ("p", "pa"); empty = show the arrow. */
  hands: string[];
}

export function prepareTab(song: Song, big = false): TabScore {
  const rhythm = rhythmOf(song);
  let bar = -1;
  const repeats = song.events.map((e, i) => {
    const k = bar;
    while (bar + 1 < song.bars.length && song.bars[bar + 1]! <= e.beat + 1e-6) bar++;
    return k === bar && sameNotes(song.events[i - 1], e);
  });
  const strum = song.events.filter((e) => e.notes.length > 2).length > song.events.length / 2;
  return { song, rhythm, repeats, hands: song.events.map(rightHandOf), strum, big, finest: rhythm.finest, palm: song.events.some((e) => e.palm) };
}
