import { describe, expect, it } from 'vitest';
import { chordShapes, type Song } from '../src/music';
import { LEAD, SmoothClock } from '../src/ui/practice/clock';
import { FrameWatch } from '../src/ui/tab/changed';
import { tabGeometry } from '../src/ui/tab/geometry';
import { prepareTab } from '../src/ui/tab/score';

const songs = Object.values(import.meta.glob<Song>('../content/build/*.json', { eager: true, import: 'default' }));
/** Tab areas of a small phone, a phone standing and lying down, and a computer. */
const SIZES = [[280, 212], [335, 480], [600, 245], [980, 480]] as const;

describe.each(songs)('layout of $id', (song) => {
  it.each(SIZES.flatMap(([w, h]) => [[w, h, false], [w, h, true]] as const))('%i × %i, big letters %s: notes do not run into each other, the lane fits', (w, h, big) => {
    const score = prepareTab(song, big);
    const g = tabGeometry(w, h, score);
    expect(score.finest * g.ppb).toBeGreaterThanOrEqual(2 * g.r);
    expect(g.y(6) + g.r).toBeLessThanOrEqual(g.arrowY - g.arrow * 1.25 + 1);
    expect(g.arrowY + g.arrow * 1.25).toBeLessThanOrEqual(g.countY - 7);
  });
});

it('a strum equal to the one before is drawn plain, except the first of a bar', () => {
  const song = songs.find((s) => s.id === 'batida-popular')!;
  const { repeats } = prepareTab(song);
  const firsts = song.events.filter((_, i) => !repeats[i]).map((e) => e.beat);
  expect(firsts).toEqual(song.bars);
});

it('the written strum keeps its arrows', () => {
  const { rhythm } = prepareTab(songs.find((s) => s.id === 'batida-popular')!);
  expect(rhythm.strokes.slice(0, 6).map((s) => (s === 'down' ? '↓' : '↑')).join('')).toBe('↓↓↑↑↓↑');
});

it('draws only when something changed: still tab, no work; waiting bounces unless calm or covered', () => {
  const w = new FrameWatch();
  const f = { pos: 1, status: ['pending' as const], still: false };
  expect([w.changed(f, false, 0), w.changed(f, false, 16)]).toEqual([true, false]);
  expect(w.changed({ ...f, status: ['hit'] }, false, 32)).toBe(true);
  const wait = { ...f, waiting: true };
  w.changed(wait, false, 48);
  expect(w.changed(wait, false, 64)).toBe(true);
  w.changed({ ...wait, still: true }, false, 80);
  expect(w.changed({ ...wait, still: true }, false, 96)).toBe(false);
  w.changed(wait, true, 112);
  expect(w.changed(wait, true, 128)).toBe(false);
  w.reset();
  expect(w.changed(wait, true, 144)).toBe(true);
});

it('a chord picked string by string is drawn whole, from its first note', () => {
  const shapes = chordShapes(songs.find((s) => s.id === 'metal-balada-limpa')!);
  expect(shapes.map((c) => c.name)).toEqual(['Em', 'C', 'D', 'Em', 'Am', 'C', 'B7', 'Em']);
  expect(shapes[1]!.frets).toEqual([null, 3, 2, 0, 1, 0]);
  expect(shapes[1]!.from).toBe(8);
});

it('fingerpicked pieces show the right hand, strummed ones the arrows', () => {
  const of = (id: string) => prepareTab(songs.find((s) => s.id === id)!).hands;
  expect(of('metal-balada-limpa').slice(0, 8)).toEqual(['p', 'p', 'i', 'm', 'a', 'm', 'i', 'p']);
  expect(of('batida-popular').every((h) => h === '')).toBe(true);
});

it('the smooth clock follows a stepped audio clock without jerks or drift', () => {
  const c = new SmoothClock();
  c.sync(0);
  let worst = 0;
  let uneven = 0;
  for (let k = 1; k <= 600; k++) {
    const real = (k / 60) * 1.001; // the audio runs a little faster than the page
    const audio = Math.floor(real / 0.02) * 0.02; // and only tells the time every 20 ms
    c.sync(audio);
    uneven = Math.max(uneven, Math.abs(c.step(audio, 1 / 60) - 1 / 60));
    worst = Math.max(worst, Math.abs(c.time - LEAD - real));
  }
  expect(worst).toBeLessThan(0.025);
  expect(uneven).toBeLessThan(0.004);
});
