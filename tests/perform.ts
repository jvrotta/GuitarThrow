import { FrameAnalyzer, WaitJudge } from '../src/audio';
import { PlayAlongSession } from '../src/engine';
import { rhythmOf, type Song } from '../src/music';
import { phoneMic, pluck, rng, roomNoise, silence, SR } from './synth';

/**
 * A clean performance of a song as a phone mic would hear it: every event on time after a 1-bar
 * count-in, a string re-plucked cuts its previous note. Chords go the way the arrows say: down low to high;
 * up high to low, softer and, as a hand does, only over the four highest strings. Like a hand, it is a few ms
 * off the grid (`seed` picks how): a sequencer repeats the very same wave in the very same phase.
 */
export function perform(song: Song, seed = 1): Float32Array {
  const spb = 60 / song.tempo;
  const count = ((song.timeSig[0] * 4) / song.timeSig[1]) * spb; // 1-bar count-in, as the session does
  const x = silence(count + song.length * spb + 1.5);
  const r = rng(seed);
  const human = song.events.map(() => 0.006 * r());
  const at = (i: number) => count + song.events[i]!.beat * spb + human[i]!;
  const { strokes } = rhythmOf(song);
  const struck = song.events.map((e, i) => {
    const low = [...e.notes].sort((a, b) => b.string - a.string);
    return low.length > 2 && strokes[i] === 'up' ? low.reverse().slice(0, 4) : low;
  });
  const next = (i: number, string: number) => {
    const j = struck.findIndex((notes, k) => k > i && notes.some((n) => n.string === string));
    return j < 0 ? Infinity : at(j);
  };
  song.events.forEach((_, i) => {
    const notes = struck[i]!;
    const up = notes.length > 2 && strokes[i] === 'up';
    notes.forEach((n, k) => pluck(x, n.midi, at(i) + k * 0.012, { gain: notes.length > 1 ? (up ? 0.085 : 0.12) : 0.25, end: next(i, n.string) }));
  });
  phoneMic(x);
  roomNoise(x);
  return x;
}

function frames(x: Float32Array, each: (f: NonNullable<ReturnType<FrameAnalyzer['push']>>, t: number) => void) {
  const a = new FrameAnalyzer(SR);
  for (let i = 0; i + 512 <= x.length; i += 512) {
    const f = a.push(x.subarray(i, i + 512));
    if (f) each(f, (i + 512) / SR);
  }
}

/** Play-along as the screen runs it (see useJudge): candidates → judge, attack time → beat. */
export function playAlong(song: Song, x: Float32Array): PlayAlongSession {
  const s = new PlayAlongSession(song);
  let cands: number[] = [];
  let now = 0;
  const judge = new WaitJudge(SR, (j) => {
    const index = j.kind === 'hit' ? cands[j.group] : undefined;
    if (j.kind === 'hit' && index !== undefined) s.hit(index, s.position - (now - j.time) / s.spb);
  });
  let last = 0;
  frames(x, (f, t) => {
    s.tick(t - last);
    last = t;
    now = t;
    cands = s.candidates();
    const key = cands.length ? -1 - (cands.reduce((h, k) => (h * 31 + k + 1) | 0, 7) & 0x3fffffff) : null;
    judge.setTargets(key, cands.map((k) => song.events[k]!.notes.map((n) => n.midi)));
    judge.push(f);
  });
  return s;
}
