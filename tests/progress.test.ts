import { beforeEach, describe, expect, it } from 'vitest';
import { hardBars, PlayAlongSession, Trainer, WaitSession } from '../src/engine';
import { catalog, CHORD_BOOK, loadSong, STANDARD_TUNING, type Song } from '../src/music';
import { addPractice, allProgress, clearProgress, dayKey, DEFAULT_SETTINGS, exportBackup, importBackup, listImported, loadSettings, practiceDays, recordRun, saveImported, saveSettings, streak } from '../src/storage';
import { tapTempo, Ticker } from '../src/ui/tools/ticker';

const song = (await loadSong('chuva-fina')) as Song;

describe('hardest bars and progressive training', () => {
  it('lists the bars with most misses, worst first, and none after a clean run', () => {
    const s = new PlayAlongSession(song);
    expect(hardBars(s)).toEqual([]);
    const miss = (bar: number, n: number) => song.events.map((e, i) => [e, i] as const).filter(([e]) => e.beat >= song.bars[bar]!).slice(0, n).forEach(([, i]) => (s.status[i] = 'miss'));
    miss(2, 1);
    miss(5, 3);
    expect(hardBars(s).map((b) => [b.number, b.misses])).toEqual([[6, 3], [3, 1]]);
    expect(hardBars(s)[0]).toMatchObject({ a: song.bars[5], b: song.bars[6] });
  });

  it('a 3/8 bar is trained together with the next one', async () => {
    const waltz = (await loadSong('carulli-valsa-1')) as Song;
    const s = new PlayAlongSession(waltz);
    s.status[0] = 'miss';
    expect(hardBars(s)[0]).toMatchObject({ a: 0, b: 3 });
  });

  it('two clean turns ask for more speed, two poor ones for less, and the count starts over', () => {
    const t = new Trainer();
    expect([1, 0.95, 1, 0.8, 1, 1].map((a) => t.lap(a))).toEqual([0, 1, 0, 0, 0, 1]);
    expect([0.5, 0.5, 0.5, 0.7, 0.5].map((a) => t.lap(a))).toEqual([0, -1, 0, 0, 0]);
  });

  it('the session reports the accuracy of each turn of the loop', () => {
    const s = new WaitSession(song);
    s.setLoop({ a: 0, b: song.bars[1]! });
    s.restart();
    const n = song.events.filter((e) => e.beat < song.bars[1]!).length;
    for (let turn = 0; turn < 2; turn++) {
      const laps = s.laps;
      for (let k = 0; s.laps === laps && k < 5000; k++) {
        if (s.waiting) {
          if (turn === 1 && s.target === 0 && s.tries[0] === 0) s.wrong();
          s.hit();
        }
        s.tick(0.05);
      }
      expect(s.lapAccuracy).toBeCloseTo(turn === 0 ? 1 : (n - 1) / n);
    }
  });

  it('time with nobody playing is not practice', () => {
    const s = new WaitSession(song);
    for (let i = 0; i < 100; i++) s.tick(0.1);
    expect(s.away).toBe(false);
    for (let i = 0; i < 300; i++) s.tick(0.1);
    expect(s.away).toBe(true);
  });
});

describe('history and backup', () => {
  beforeEach(async () => {
    await clearProgress();
    await saveSettings(DEFAULT_SETTINGS);
  });

  it('adds up the day without losing calls made together', async () => {
    await Promise.all([addPractice(40, 'a'), addPractice(30, 'b'), addPractice(20, 'a'), addPractice(0.2, 'c')]);
    expect((await practiceDays())[dayKey(new Date())]).toEqual({ seconds: 90, songs: ['a', 'b'] });
  });

  it('streak: in a row up to today or yesterday; short days do not count; crosses months', () => {
    const day = (seconds: number) => ({ seconds, songs: [] });
    const today = new Date(2027, 2, 2);
    expect(streak({}, today)).toBe(0);
    expect(streak({ '2027-03-01': day(300), '2027-02-28': day(300), '2027-02-26': day(300) }, today)).toBe(2);
    expect(streak({ '2027-03-02': day(300), '2027-03-01': day(300) }, today)).toBe(2);
    expect(streak({ '2027-03-02': day(20), '2027-02-28': day(300) }, today)).toBe(0);
  });

  it('goes to a file and back, keeping the best of both sides and the mic delay of the device', async () => {
    const run = { id: 'chuva-fina', title: 'Chuva Fina', mode: 'wait' as const, speed: 1 };
    await recordRun({ ...run, accuracy: 0.97, stars: 3 });
    await saveImported({ ...song, id: 'imp-1', kind: 'imported' });
    await saveSettings({ ...DEFAULT_SETTINGS, bigText: true, latencyMs: 200, calibrated: true });
    await addPractice(600, 'chuva-fina');
    const file = await exportBackup();

    await clearProgress();
    await recordRun({ ...run, accuracy: 0.6, stars: 1 });
    await recordRun({ ...run, id: 'outra', accuracy: 0.8, stars: 2 });
    await saveSettings({ ...DEFAULT_SETTINGS, latencyMs: 50 });
    expect(await importBackup(file)).toEqual({ songs: 1, results: 1 });
    const p = await allProgress();
    expect(p['chuva-fina']?.wait?.stars).toBe(3);
    expect(p['outra']?.wait?.stars).toBe(2);
    expect((await listImported()).map((s) => s.id)).toContain('imp-1');
    expect((await practiceDays())[dayKey(new Date())]?.seconds).toBe(600);
    expect(await loadSettings()).toMatchObject({ bigText: true, latencyMs: 50, calibrated: false });
    await importBackup(file);
    expect((await practiceDays())[dayKey(new Date())]?.seconds).toBe(600); // twice does not double
  });

  it('refuses other files and leaves out entries that make no sense', async () => {
    await expect(importBackup('oi')).rejects.toThrow('não é uma cópia');
    await expect(importBackup('{"app":"x"}')).rejects.toThrow('não é uma cópia');
    const bad = { 'song:x': { id: 'x', title: 'X', events: [{}] }, 'progress:y': { wait: { stars: 'muitas' } }, 'day:hoje': { seconds: 1, songs: [] }, other: 1 };
    expect(await importBackup(JSON.stringify({ app: 'guitarthrow', version: 1, at: 0, data: bad }))).toEqual({ songs: 0, results: 0 });
    expect(await allProgress()).toEqual({});
  });
});

describe('tools', () => {
  it('every chord of the book has the notes of its name', () => {
    const ROOT: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const KIND: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], '7M': [0, 4, 7, 11] };
    for (const c of CHORD_BOOK) {
      const want = KIND[c.name.slice(1)]!.map((x) => (x + ROOT[c.name[0]!]!) % 12).sort();
      const got = [...new Set(c.frets.flatMap((f, i) => (f === null ? [] : [(STANDARD_TUNING[i]! + f) % 12])))].sort();
      // C7 and the like may leave the fifth out.
      expect(want.filter((x) => !got.includes(x) && x !== (ROOT[c.name[0]!]! + 7) % 12), c.name).toEqual([]);
      expect(got.filter((x) => !want.includes(x)), c.name).toEqual([]);
      c.frets.forEach((f, i) => expect(!!f, c.name).toBe(c.fingers[i]! > 0));
    }
  });

  it('the book covers the chords of the fingerpicked and chord pieces', () => {
    const names = new Set(catalog.filter((e) => e.skill === 'fingerpicking' || e.kind === 'chords').flatMap((e) => e.chords ?? []));
    expect([...names].filter((n) => !CHORD_BOOK.some((c) => c.name === n))).toEqual([]);
  });

  it('metronome: even clicks, strong on the first beat, and no rush after the page slept', () => {
    const out: { at: number; level: number; beat: number }[] = [];
    const t = new Ticker((at, level, beat) => out.push({ at, level, beat }));
    Object.assign(t, { bpm: 120, beats: 3, div: 2 });
    for (let now = 0; now < 3; now += 0.025) t.run(now);
    expect(out.slice(0, 7).map((c) => c.level)).toEqual([0, 2, 1, 2, 1, 2, 0]);
    for (let i = 1; i < out.length; i++) expect(out[i]!.at - out[i - 1]!.at).toBeCloseTo(0.25);
    const n = out.length;
    t.run(60);
    expect(out.length - n).toBe(1);
    expect(out[n]).toMatchObject({ level: 0, beat: 0 });
  });

  it('tap tempo: the average of the last taps, starting over after a pause', () => {
    expect(tapTempo([0])).toBeNull();
    expect(tapTempo([0, 500, 1000, 1500])).toBe(120);
    expect(tapTempo([0, 500, 9000, 10000])).toBe(60);
  });
});
