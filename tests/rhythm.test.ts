import { describe, expect, it } from 'vitest';
import * as alphaTab from '@coderline/alphatab';
import { ListenSession, PlayAlongSession, WaitSession } from '../src/engine';
import { chordShapes, rhythmOf, type Song } from '../src/music';
import { scoreToSong } from '../src/music/alphatab';

alphaTab.Logger.logLevel = alphaTab.LogLevel.None;
const read = (tex: string, ts = '4 4'): Song =>
  scoreToSong(alphaTab.importer.ScoreLoader.loadAlphaTex(`\\title "x"\n\\tempo 60\n\\ts ${ts}\n${tex}`) as never, { id: 'a', kind: 'imported', level: 1, source: '' });
const arrows = (tex: string, ts?: string) => rhythmOf(read(tex, ts)).strokes.map((s) => (s === 'down' ? 'D' : 'U')).join('');
const count = (tex: string, ts?: string) => rhythmOf(read(tex, ts)).marks.map((m) => m.text).join(' ');

describe('reading strokes', () => {
  it('keeps direction, accent, palm mute and dead hits from the file', () => {
    const e = read(':8 (0.1 1.2){su} (0.1{ac} 1.2){bd} 0.6{pm} (x.5 x.4) (0.1 x.2 0.3) 0.6{ten} r.4').events;
    expect(e.map((x) => x.stroke)).toEqual(['up', 'down', undefined, undefined, undefined, undefined]);
    expect(e.map((x) => !!x.accent)).toEqual([false, true, false, false, false, false]);
    expect(e.map((x) => !!x.palm)).toEqual([false, false, true, false, false, false]);
    expect(e.map((x) => !!x.dead)).toEqual([false, false, false, true, false, false]);
    expect(e[4]!.notes.map((n) => n.string)).toEqual([1, 3]); // the muted string of a chord is not asked for
  });

  it('deduces: on the beat down, between beats up', () => {
    expect(arrows('0.1.4 0.1.8 0.1.8 r.8 0.1.8 0.1.8 0.1.8')).toBe('DDUUDU');
    expect(arrows(':16 0.1 0.1 0.1 0.1 0.1.8 0.1.16 0.1.16 0.1.2')).toBe('DUDUDDUD');
  });

  it('triplets and 6/8 start every group down', () => {
    expect(arrows(':8 0.1{tu 3} 0.1{tu 3} 0.1{tu 3} 0.1{tu 3} 0.1{tu 3} 0.1{tu 3} 0.1.2')).toBe('DUDDUDD');
    expect(arrows(':8 0.1 0.1 0.1 0.1 0.1 0.1', '6 8')).toBe('DUDDUD');
  });

  it('a written direction wins over the deduced one', () => {
    expect(arrows(':4 0.1 0.1{su} 0.1 0.1')).toBe('DUDD');
  });
});

describe('the count', () => {
  it('says "e" only when the song has eighths, and dots for finer notes', () => {
    expect(count(':4 0.1 0.1 0.1 0.1')).toBe('1 2 3 4');
    expect(count('0.1.4 0.1.8 0.1.8 0.1.2')).toBe('1 e 2 e 3 e 4 e');
    expect(count('0.1.4 :16 0.1 0.1 0.1 0.1 0.1.2')).toBe('1 e 2 · e · 3 e 4 e');
  });

  it('counts six in 6/8, strong on 1 and 4', () => {
    const { marks } = rhythmOf(read(':8 0.1 0.1 0.1 0.1 0.1 0.1', '6 8'));
    expect(marks.map((m) => m.text).join('')).toBe('123456');
    expect(marks.map((m) => m.level)).toEqual([0, 2, 2, 1, 2, 2]);
  });
});

describe('metronome', () => {
  const clicks = (s: ListenSession | PlayAlongSession, from: number, to: number, div?: 1 | 2 | 3) => {
    const out: [number, number][] = [];
    for (let b = s.nextClick(from, div); b < to; b = s.nextClick(b + 1e-3, div)) out.push([Math.round(b * 100) / 100, s.clickLevel(b)]);
    return out;
  };

  it('6/8 pulses twice per bar; the count-in says all six', () => {
    const s = new PlayAlongSession(read(':8 0.1 0.1 0.1 0.1 0.1 0.1', '6 8'));
    expect(clicks(s, 0, 3)).toEqual([[0, 0], [1.5, 1]]);
    expect(clicks(s, 0, 3, 2)).toEqual([[0, 0], [0.5, 2], [1, 2], [1.5, 1], [2, 2], [2.5, 2]]);
    expect(clicks(s, -3, 0).map((c) => c[1])).toEqual([0, 2, 2, 1, 2, 2]);
    expect(s.countNumber).toBe(1);
    s.tick(2.6);
    expect(s.countNumber).toBe(6);
  });

  it('divides the beat in eighths and triplets', () => {
    const s = new ListenSession(read(':4 0.1 0.1 0.1 0.1'));
    expect(clicks(s, 0, 2, 2)).toEqual([[0, 0], [0.5, 2], [1, 1], [1.5, 2]]);
    expect(clicks(s, 0, 1, 3)).toEqual([[0, 0], [0.33, 2], [0.67, 2]]);
  });
});

describe('dead hits', () => {
  const song = read(':4 x.5 0.1 x.5 x.5');

  it('Espera does not stop on them, and the song ends', () => {
    const s = new WaitSession(song);
    s.tick(5.5);
    expect(s.target).toBe(1);
    expect(s.hit()).toMatchObject({ kind: 'hit', index: 1 });
    s.tick(5);
    expect(s.finished && s.accuracy === 1).toBe(true);
  });

  it('Play-along neither asks for them nor counts a miss', () => {
    const s = new PlayAlongSession(song);
    s.tick(4);
    expect(s.candidates()).toEqual([]);
    s.tick(1);
    s.hit(1, 1);
    s.tick(6);
    expect(s.finished && s.accuracy === 1).toBe(true);
  });
});

describe('Ouvir', () => {
  it('starts at once, loops, and judges nothing', () => {
    const s = new ListenSession(read(':4 0.1 0.1 0.1 0.1 | 0.1 0.1 0.1 0.1'));
    expect([s.position, s.counting]).toEqual([0, false]);
    s.speed = 0.5;
    s.tick(4);
    expect(s.position).toBeCloseTo(2);
    s.setLoop({ a: 4, b: 8 });
    s.restart();
    expect(s.position).toBe(4);
    s.tick(8.2);
    expect(s.laps).toBe(1);
    expect(s.position).toBeCloseTo(4.1); // no time is lost at the turn
    s.setLoop(null);
    s.tick(20);
    expect(s.finished).toBe(true);
    expect(s.status.every((x) => x === 'pending')).toBe(true);
  });
});

it('chord shapes: one per change, lighter up-strokes included', () => {
  const s = read(':8 (0.1 1.2 2.3 2.4 0.5){ch "Am"} (0.1 1.2 2.3) 0.5 (0.1 1.2 2.3 2.4 0.5) (0.1 1.2 0.3 2.4 3.5){ch "C"} 0.1 r.4');
  const c = chordShapes(s);
  expect(c.map((x) => [x.name, x.from])).toEqual([['Am', 0], ['C', 4]]);
  expect(c[0]!.frets).toEqual([null, 0, 2, 2, 1, 0]);
});
