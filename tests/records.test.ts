import { describe, expect, it } from 'vitest';
import { PlayAlongSession, WaitSession } from '../src/engine';
import type { Song } from '../src/music';
import { lastPlayed, recordRun, touchSong } from '../src/storage';

const note = (midi: number) => ({ string: 1, fret: 0, midi, finger: 0 });
/** 8 quarter notes, 60 bpm, 4/4. */
const song: Song = {
  id: 't', title: 'T', kind: 'exercise', level: 1, source: 't', tempo: 60,
  timeSig: [4, 4], tuning: [40, 45, 50, 55, 59, 64], bars: [0, 4], length: 8,
  events: Array.from({ length: 8 }, (_, beat) => ({ beat, dur: 1, notes: [note(60 + beat)] })),
};
const playWait = (s: WaitSession) => {
  while (!s.done) s.hit();
  s.tick(100);
};

describe('what counts as a record', () => {
  it('a run from the first to the last note does', () => {
    const s = new WaitSession(song);
    s.tick(4);
    playWait(s);
    expect(s.finished).toBe(true);
    expect(s.full).toBe(true);
  });

  it('jumping to the last note does not, in either mode', () => {
    const w = new WaitSession(song);
    w.seek(7);
    playWait(w);
    expect(w.finished && !w.full).toBe(true);
    const p = new PlayAlongSession(song);
    p.seek(7);
    p.tick(4);
    p.hit(7, 7);
    p.tick(20);
    expect(p.finished && !p.full).toBe(true);
    expect(p.accuracy).toBe(1); // the skipped notes are not misses either
  });

  it('a loop is not a full run; restarting without it is', () => {
    const s = new WaitSession(song);
    s.setLoop({ a: 0, b: 4 });
    expect(s.full).toBe(false);
    s.setLoop(null);
    expect(s.full).toBe(false);
    s.restart();
    expect(s.full).toBe(true);
  });

  it('seeking back to the very start is a new full run', () => {
    const s = new WaitSession(song);
    s.seek(5);
    s.seek(0);
    expect(s.full).toBe(true);
  });

  it('counts at the slowest speed used', () => {
    const s = new WaitSession(song);
    s.speed = 0.5;
    s.tick(8);
    s.hit();
    s.tick(1);
    s.speed = 1;
    playWait(s);
    expect(s.runSpeed).toBe(0.5);
    s.restart();
    s.tick(4.5);
    expect(s.runSpeed).toBe(1);
  });
});

describe('recounting in Play-along', () => {
  it('after a seek, counts in before the chosen beat and judges from there', () => {
    const s = new PlayAlongSession(song);
    s.seek(4);
    expect(s.position).toBe(0);
    expect(s.counting).toBe(true);
    expect(s.candidates()).toEqual([]);
    s.tick(4);
    expect(s.counting).toBe(false);
    expect(s.status.slice(0, 4)).toEqual(['pending', 'pending', 'pending', 'pending']);
  });

  it('after a pause, counts in to the beat where it stopped, keeping the results', () => {
    const s = new PlayAlongSession(song);
    s.tick(4);
    s.hit(0, 0);
    s.tick(1.05);
    s.hit(1, 1);
    s.tick(1.6);
    s.resume(); // stopped at 2.65: note 2 was past its window, note 3 is next
    expect(s.status.slice(0, 4)).toEqual(['hit', 'hit', 'miss', 'pending']);
    expect(s.position).toBe(2 - 4);
    s.tick(4);
    expect(s.counting).toBe(false);
    expect(s.full).toBe(true);
  });

  it('a note still waiting for its verdict gets a new chance', () => {
    const s = new PlayAlongSession(song);
    s.tick(4);
    s.hit(0, 0);
    s.tick(2.2); // note 1 is a miss by now; note 2 (beat 2) still pending
    s.resume();
    expect(s.start).toBe(2);
    s.tick(4);
    expect(s.hit(2, 2)).toMatchObject({ kind: 'hit', index: 2 });
  });

  it('Espera goes on where it was', () => {
    const s = new WaitSession(song);
    s.tick(4);
    s.hit();
    s.tick(0.5);
    s.resume();
    expect(s.position).toBe(0.5);
  });
});

describe('tempo and meter changes', () => {
  /** 2 bars of 4/4 at 60, then 3/4 at 120. */
  const mixed: Song = {
    ...song, length: 14, bars: [0, 4, 8, 11],
    events: [0, 4, 8, 11].map((beat) => ({ beat, dur: 1, notes: [note(60)] })),
    tempos: [{ beat: 8, bpm: 120 }],
    meters: [{ beat: 8, timeSig: [3, 4] }],
  };

  it('the clock changes speed at the marked beat, even inside one tick', () => {
    const s = new PlayAlongSession(mixed);
    s.tick(4 + 7);
    expect(s.position).toBeCloseTo(7);
    s.tick(2); // 1 s to beat 8, then 1 s at 120 = 2 beats
    expect(s.position).toBeCloseTo(10);
  });

  it('the count-in uses the tempo and meter of the place it leads to', () => {
    const s = new PlayAlongSession(mixed);
    s.seek(8);
    expect(s.position).toBe(5);
    s.tick(1.5);
    expect(s.position).toBeCloseTo(8);
    expect([5, 6, 7, 8, 9, 11].map((b) => (s.seek(8), s.beatInBar(b)))).toEqual([0, 1, 2, 0, 1, 0]);
  });

  it('clicks count every eighth of 7/8, in bars of 3.5 beats', () => {
    const odd = new PlayAlongSession({ ...song, timeSig: [7, 8], bars: [0, 3.5], length: 7 });
    const clicks: number[] = [];
    for (let b = odd.nextClick(-3.5); b < 7; b = odd.nextClick(b + 1e-3)) clicks.push(Math.round(b * 10) / 10);
    expect(clicks).toEqual(Array.from({ length: 21 }, (_, i) => i / 2 - 3.5)); // one per eighth, 7 per bar
    expect(odd.until(0)).toBeCloseTo(3.5);
  });

  it('timing is still measured in seconds', () => {
    const s = new PlayAlongSession(mixed);
    s.seek(8);
    s.tick(1.5);
    expect(s.hit(2, 8.2)).toMatchObject({ kind: 'hit', offsetMs: 100 });
  });
});

it('remembers the speed of the last song, for Continuar', async () => {
  await touchSong('a', 'A', 'play', 0.75);
  await recordRun({ id: 'a', title: 'A', mode: 'play', accuracy: 1, stars: 3, speed: 0.5 });
  expect(await lastPlayed()).toMatchObject({ id: 'a', mode: 'play', speed: 0.75 });
});
