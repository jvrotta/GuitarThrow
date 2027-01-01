import { describe, expect, it } from 'vitest';
import * as alphaTab from '@coderline/alphatab';
import { tempoLabel, withTempo } from '../src/music';
import { scoreToSong } from '../src/music/alphatab';
import { playOrder } from '../src/music/repeats';

alphaTab.Logger.logLevel = alphaTab.LogLevel.None;
const read = (tex: string) =>
  scoreToSong(alphaTab.importer.ScoreLoader.loadAlphaTex(`\\title "x"\n\\tempo 100\n\\ts 4 4\n${tex}`) as never, { id: 'a', kind: 'imported', level: 1, source: '' });
const beats = (tex: string) => read(tex).events.map((e) => [e.beat, e.dur]);

describe('tied notes', () => {
  it('add their duration to the note they continue, across bars', () => {
    expect(beats('3.3.2 -.3.2 | -.3.1 | 0.3.1')).toEqual([[0, 8], [8, 4]]);
  });

  it('a chord held whole grows; one held under new notes does not overlap them', () => {
    expect(beats('(0.1 1.2).2 (-.1 -.2).2')).toEqual([[0, 4]]);
    expect(beats('(0.1 1.2).2 (-.1 3.2).2')).toEqual([[0, 2], [2, 2]]);
  });
});

describe('repeats', () => {
  const bar = (o: { start?: boolean; end?: number; alt?: number } = {}) => ({ isRepeatStart: !!o.start, repeatCount: o.end ?? 0, alternateEndings: o.alt ?? 0 });

  it('are written out', () => {
    const s = read('\\ro 0.3.1 | \\rc 2 0.2.1 | 0.1.1');
    expect(s.events.map((e) => e.notes[0]!.midi)).toEqual([55, 59, 55, 59, 64]);
    expect(s.events.map((e) => e.beat)).toEqual([0, 4, 8, 12, 16]);
    expect(s.bars).toEqual([0, 4, 8, 12, 16]);
    expect(s.length).toBe(20);
  });

  it('follow first and second endings, marked on every bar or only on the first', () => {
    // A |1 B :|2 C | D
    expect(playOrder([bar({ start: true }), bar({ alt: 1, end: 2 }), bar({ alt: 2 }), bar()])).toEqual([0, 1, 0, 2, 3]);
    // A |1 B B' :|2 C
    expect(playOrder([bar({ start: true }), bar({ alt: 1 }), bar({ end: 2 }), bar({ alt: 2 })])).toEqual([0, 1, 2, 0, 3]);
  });

  it('a second section repeats on its own; without an opening sign, from the last one closed', () => {
    expect(playOrder([bar({ end: 2 }), bar(), bar({ end: 3 })])).toEqual([0, 0, 1, 2, 1, 2, 1, 2]);
    expect(playOrder([bar(), bar({ start: true, end: 2 }), bar()])).toEqual([0, 1, 1, 2]);
  });
});

describe('tempo and meter changes', () => {
  it('are kept, and a repeat goes back to the tempo of its bars', () => {
    const s = read('\\ro 0.3.1 | \\tempo 60 \\rc 2 0.2.1 | \\ts 3 4 0.2.2{d}');
    expect(s.tempo).toBe(100);
    expect(s.tempos).toEqual([{ beat: 4, bpm: 60 }, { beat: 8, bpm: 100 }, { beat: 12, bpm: 60 }]);
    expect(s.meters).toEqual([{ beat: 16, timeSig: [3, 4] }]);
    expect(s.length).toBe(19);
  });

  it('a song without changes has no extra fields', () => {
    const s = read('0.3.1 | 0.3.1');
    expect('tempos' in s || 'meters' in s).toBe(false);
  });

  it('choosing another tempo keeps the proportion', () => {
    const s = withTempo(read('0.3.1 | \\tempo 50 0.2.1'), 80);
    expect(s.tempos).toEqual([{ beat: 4, bpm: 40 }]);
    expect(tempoLabel(s)).toBe('40–80 bpm');
  });
});
