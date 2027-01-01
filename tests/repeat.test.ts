import { describe, expect, it } from 'vitest';
import { hits, take } from './restrikes';
import { CHORDS, pluck, speech, strum } from './synth';

describe('what is not the same chord again', () => {
  it('one long strum counts once; so does a slow one', () => {
    for (const spread of [0.012, 0.03]) expect(hits(take(2, (x) => strum(x, CHORDS.G!, 0.4, { spread })), CHORDS.G!).length).toBe(1);
  });

  it.each([['C', 'Am'], ['Am', 'C'], ['G', 'Em'], ['Em', 'G'], ['D', 'G'], ['Em', 'Am']])('%s then %s is not the first one twice', (a, b) => {
    const got = hits(
      take(2.4, (x) => {
        CHORDS[a]!.forEach((m, k) => pluck(x, m, 0.4 + k * 0.012, { gain: 0.12, end: 1 }));
        strum(x, CHORDS[b]!, 1);
      }),
      CHORDS[a]!,
    );
    expect(got.length).toBe(1);
  });

  it.each([[45, 40], [45, 52], [40, 47], [50, 57], [45, 47]])('note %i then %i is not the first one twice', (a, b) => {
    expect(hits(take(2, (x) => (pluck(x, a, 0.4, { end: 1 }), pluck(x, b, 1))), [a]).length).toBe(1);
    expect(hits(take(2, (x) => (pluck(x, a, 0.4), pluck(x, b, 1))), [a]).length).toBe(1); // the first still rings
  });

  it('muting the strings is not a strum', () => {
    for (const midis of [CHORDS.Em!, [45]]) expect(hits(take(2, (x) => midis.forEach((m) => pluck(x, m, 0.4, { gain: 0.15, end: 1 }))), midis).length).toBe(1);
  });

  it('talking over a ringing chord is not a strum', () => {
    for (const f0 of [110, 150, 210]) expect(hits(take(3, (x) => (strum(x, CHORDS.Em!, 0.4, { t60: 6 }), speech(x, 0.9, 1.8, 0.08, f0))), CHORDS.Em!).length).toBe(1);
  });
});
