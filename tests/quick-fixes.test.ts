import { describe, expect, it } from 'vitest';
import { deniedHelp } from '../src/audio';
import { WaitSession } from '../src/engine';
import { catalog, describeEvent, type Song } from '../src/music';
import { nearestSpeed, SPEEDS, stepSpeed } from '../src/ui/speeds';

const song: Song = {
  id: 't', title: 'T', kind: 'exercise', level: 1, source: 't', tempo: 60, timeSig: [4, 4], tuning: [40, 45, 50, 55, 59, 64], bars: [0, 4], length: 8,
  events: [
    { beat: 0, dur: 1, notes: [{ string: 3, fret: 2, midi: 57, finger: 2 }] },
    { beat: 1, dur: 1, notes: [{ string: 1, fret: 0, midi: 64 }] },
    { beat: 4, dur: 1, chord: 'Em', notes: [{ string: 1, fret: 0, midi: 64 }, { string: 2, fret: 0, midi: 59 }] },
  ],
};

describe('stuck in Espera', () => {
  it('offers to skip after three wrong tries', () => {
    const s = new WaitSession(song);
    s.tick(4);
    s.wrong();
    s.wrong();
    expect(s.stuck).toBe(false);
    s.wrong();
    expect(s.stuck).toBe(true);
  });

  it('offers to skip after eight seconds holding, not counting the count-in', () => {
    const s = new WaitSession(song);
    s.tick(4);
    for (let i = 0; i < 79; i++) s.tick(0.1);
    expect(s.stuck).toBe(false);
    s.tick(0.2);
    expect(s.stuck).toBe(true);
    s.hit();
    expect(s.stuck).toBe(false);
  });

  it('skipping is a miss, goes on with the song and can finish it', () => {
    const s = new WaitSession(song);
    s.tick(4);
    s.hit();
    s.skip();
    expect(s.status).toEqual(['hit', 'miss', 'pending']);
    expect([s.target, s.combo, s.position]).toEqual([2, 0, 1]);
    s.skip();
    s.skip();
    s.tick(20);
    expect(s.finished).toBe(true);
    expect(s.accuracy).toBeCloseTo(1 / 3);
  });
});

it('speeds go from 50% to 100% in tens, and old saved ones still match a button', () => {
  expect(SPEEDS.map((s) => s.text)).toEqual(['50%', '60%', '70%', '80%', '90%', '100%']);
  expect(nearestSpeed(0.75)).toBe(0.8);
  expect([stepSpeed(1, 1), stepSpeed(1, -1), stepSpeed(0.5, -1)]).toEqual([null, 0.9, null]);
});

it('a blocked mic explains where to allow it', () => {
  expect(deniedHelp('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', 5)).toContain('Safari › Microfone');
  expect(deniedHelp('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toContain('Safari › Microfone');
  expect(deniedHelp('Mozilla/5.0 (Windows NT 10.0)', 0)).toContain('endereço');
});

it('describes an event in words', () => {
  expect(describeEvent(song, song.events[0]!)).toBe('compasso 1: 3ª corda casa 2, dedo médio');
  expect(describeEvent(song, song.events[2]!)).toBe('compasso 2: acorde Em, 2ª corda solta; 1ª corda solta');
});

it('the catalog follows the study order, starting with the open strings', () => {
  expect(catalog[0]!.id).toBe('cordas-soltas');
  const at = (id: string) => catalog.findIndex((e) => e.id === id);
  expect(at('acordes-em-am')).toBeLessThan(at('batida-popular'));
});
