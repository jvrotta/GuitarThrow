import { describe, expect, it } from 'vitest';
import { FrameAnalyzer, renderPluck, type Strike } from '../src/audio';
import { ListenSession } from '../src/engine';
import { midiToFreq, soundUntil, type Song } from '../src/music';
import { Playback } from '../src/ui/practice/playback';

describe('the synthesized string', () => {
  it.each([40, 45, 50, 55, 59, 64, 69, 76, 84])('midi %i is in tune (± 6 cents) and does not clip', (midi) => {
    const x = renderPluck(midi, 48000);
    expect(x.reduce((a, v) => Math.max(a, Math.abs(v)), 0)).toBeLessThanOrEqual(1);
    const a = new FrameAnalyzer(48000);
    const cents: number[] = [];
    for (let i = 0; i + 512 <= 48000; i += 512) {
      const f = a.push(x.subarray(i, i + 512).map((v) => v * 0.3));
      if (f?.freq && i > 9600) cents.push(1200 * Math.log2(f.freq / midiToFreq(midi)));
    }
    cents.sort((p, q) => p - q);
    expect(cents.length).toBeGreaterThan(20);
    expect(Math.abs(cents[cents.length >> 1]!)).toBeLessThan(6);
  });

  it('a palm mute dies fast and a dead hit at once', () => {
    const rms = (x: Float32Array, t: number) => Math.sqrt(x.subarray(t * 48000, t * 48000 + 960).reduce((a, v) => a + v * v, 0) / 960);
    const [open, palm] = [renderPluck(40, 48000), renderPluck(40, 48000, 'palm')];
    expect(rms(palm, 0.3) / rms(palm, 0)).toBeLessThan(0.1 * (rms(open, 0.3) / rms(open, 0)));
    expect(renderPluck(40, 48000, 'dead').length).toBeLessThan(0.1 * 48000);
  });
});

describe('how long a note sounds', () => {
  const note = (string: number) => ({ string, fret: 0, midi: 50 });
  const base: Song = { id: 't', title: 'T', kind: 'song', level: 1, source: 't', tempo: 60, timeSig: [4, 4], tuning: [40, 45, 50, 55, 59, 64], bars: [0, 4], length: 8, events: [] };

  it('a fingerpicked note rings until the chord changes; without names, until the bar ends', () => {
    const events = [0, 1, 4, 5].map((beat) => ({ beat, dur: 1, ring: true, notes: [note(3)] }));
    expect(soundUntil({ ...base, events })).toEqual([4, 4, 8, 8]);
    const named = events.map((e, i) => (i === 0 ? { ...e, chord: 'Em' } : i === 3 ? { ...e, chord: 'Am' } : e));
    expect(soundUntil({ ...base, events: named })).toEqual([5, 5, 5, 8]);
  });

  it('a strum goes on over the rest; a melody, a palm mute and a dead hit do not', () => {
    const full = [note(1), note(2), note(3)];
    const events = [{ beat: 0, dur: 1, notes: full }, { beat: 2, dur: 1, notes: [note(1)] }, { beat: 4, dur: 1, palm: true, notes: full }, { beat: 6, dur: 1, dead: true, notes: full }];
    expect(soundUntil({ ...base, events })).toEqual([2, 3, 5, 7]);
  });
});

it('a nylon string: round, the highs die first and the basses ring longer', () => {
  const level = (x: Float32Array, f: number, t: number) => {
    let re = 0, im = 0;
    for (let i = 0; i < 9600; i++) (re += x[t * 48000 + i]! * Math.cos((2 * Math.PI * f * i) / 48000)), (im += x[t * 48000 + i]! * Math.sin((2 * Math.PI * f * i) / 48000));
    return Math.hypot(re, im);
  };
  const [e, hi] = [renderPluck(40, 48000), renderPluck(64, 48000)];
  const f = midiToFreq(40);
  expect(level(e, 10 * f, 0)).toBeLessThan(0.1 * level(e, f, 0));
  expect(level(e, 6 * f, 1) / level(e, 6 * f, 0)).toBeLessThan(level(e, f, 1) / level(e, f, 0));
  expect(level(e, f, 1) / level(e, f, 0)).toBeGreaterThan(level(hi, midiToFreq(64), 1) / level(hi, midiToFreq(64), 0));
  expect(Math.abs(e[e.length - 1]!)).toBeLessThan(1e-3); // no click at the end
});

describe('Playback', () => {
  const song: Song = {
    id: 't', title: 'T', kind: 'exercise', level: 1, source: 't', tempo: 120, timeSig: [4, 4], tuning: [40, 45, 50, 55, 59, 64],
    bars: [0, 4], length: 8, events: Array.from({ length: 16 }, (_, i) => ({ beat: i / 2, dur: 0.5, notes: [{ string: 1, fret: 0, midi: 64 }] })),
  };
  /** Runs the clock at ~60 fps with uneven frames; returns when each event was struck. */
  const run = (s: ListenSession, seconds: number, each?: (now: number) => void) => {
    const hits: { at: number; strike: Strike }[] = [];
    let silenced = 0;
    const p = new Playback(song, { prepare: () => {}, strike: (at, strike) => hits.push({ at, strike }), silence: () => silenced++ });
    let now = 0;
    for (let k = 0; now < seconds; k++) {
      p.schedule(s, now);
      const dt = k % 7 === 0 ? 0.041 : 0.016;
      now += dt;
      s.tick(dt);
      each?.(now);
    }
    return { hits, silenced: () => silenced };
  };

  it('strikes every event exactly on time, down on the beat and up between', () => {
    const { hits } = run(new ListenSession(song), 5);
    expect(hits.length).toBe(16);
    hits.forEach((h, i) => expect(h.at).toBeCloseTo(i * 0.25, 6));
    expect(hits.slice(0, 4).map((h) => h.strike.stroke)).toEqual(['down', 'up', 'down', 'up']);
    expect(hits[0]!.strike.hold).toBeCloseTo(0.25);
  });

  it('keeps the beat when a loop turns', () => {
    const s = new ListenSession(song);
    s.setLoop({ a: 4, b: 8 });
    s.restart();
    const { hits } = run(s, 7);
    expect(hits.length).toBeGreaterThanOrEqual(28);
    hits.forEach((h, i) => expect(h.at).toBeCloseTo(i * 0.25, 6));
  });

  it('a jump silences what was scheduled and goes on from there', () => {
    const s = new ListenSession(song);
    let jumped = 0;
    const r = run(s, 2, (now) => {
      if (!jumped && now > 1) (jumped = now), s.seek(4);
    });
    expect(r.silenced()).toBe(1);
    expect(r.hits.filter((h) => h.at >= jumped)[0]!.at).toBeCloseTo(jumped, 6);
  });
});
