import type { NoteRef, Song, SongEvent } from './song';

/** Plucking fingers of the right hand: polegar, indicador, médio, anelar. */
export type RightHand = 'p' | 'i' | 'm' | 'a';

/** The usual place of each finger: the thumb on the three basses, then one finger per string. Index = string. */
const HOME: RightHand[] = ['p', 'a', 'm', 'i', 'p', 'p', 'p'];

/** Fills the right hand of a fingerpicked piece where the source does not say it. Full chords are strummed. */
export function assignRightHand(events: SongEvent[]): void {
  for (const e of events) if (e.notes.length <= 4 && !e.dead) for (const n of e.notes) n.rh ??= HOME[n.string]!;
}

/** "p", "pa": the fingers of an event from the lowest string up; empty when it is not fingerpicked. */
export const rightHandOf = (e: SongEvent): string => {
  const order = (a: NoteRef, b: NoteRef) => b.string - a.string;
  return [...new Set([...e.notes].sort(order).map((n) => n.rh ?? ''))].join('');
};

/**
 * Beat until which each event sounds when the app plays it. Notes marked to ring last until the chord changes
 * (without chord names, until the bar ends); a strum lasts until the next event, over the rest in between;
 * the others last what is written.
 */
export function soundUntil(song: Song): number[] {
  const ev = song.events;
  const changes: number[] = [];
  let name: string | undefined;
  for (const e of ev) {
    if (e.chord && e.chord !== name) changes.push(e.beat);
    name = e.chord ?? name;
  }
  const marks = name === undefined ? song.bars : changes;
  return ev.map((e, i) => {
    const written = e.beat + e.dur;
    if (e.palm || e.dead) return written;
    if (e.ring) return Math.max(written, marks.find((b) => b > e.beat + 1e-6) ?? song.length);
    return e.notes.length > 2 ? Math.max(written, ev[i + 1]?.beat ?? song.length) : written;
  });
}
