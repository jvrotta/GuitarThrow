import { describe, expect, it } from 'vitest';
import { catalog } from '../src/music';
import { STAGES, trailState } from '../src/ui/trail/stages';

const star = (stars: number) => ({ wait: { accuracy: 0.9, stars, speed: 1, plays: 1, at: 0 } });

describe('the trail', () => {
  it('every piece exists, appears once and follows the study order of Músicas', () => {
    const ids = STAGES.flatMap((s) => s.songs);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(catalog.some((e) => e.id === id), id).toBe(true);
    for (const s of STAGES) {
      const at = s.songs.map((id) => catalog.findIndex((e) => e.id === id));
      expect(at, s.key).toEqual([...at].sort((a, b) => a - b));
    }
  });

  it('guides are short: three to five sentences', () => {
    for (const c of STAGES.flatMap((s) => s.cards)) {
      const n = c.text.split(/[.!?](?= |$)/).filter((t) => t.trim()).length;
      expect(n, c.title).toBeGreaterThanOrEqual(3);
      expect(n, c.title).toBeLessThanOrEqual(5);
    }
  });

  it('starts at the beginning, moves on with a star per piece, and reading closes the first stage', () => {
    expect(trailState({}, []).current).toBe(0);
    expect(trailState({}, ['start']).current).toBe(1);
    expect(trailState({ 'cordas-soltas': star(0) }, ['start']).current).toBe(1);
    expect(trailState({ 'cordas-soltas': star(1) }, ['start']).current).toBe(2);
  });

  it('someone who skipped ahead goes on from there; at the end it stays on the last stage', () => {
    expect(STAGES[trailState({ 'dedilhado-mi-menor': star(3) }, []).current]!.key).toBe('swaps');
    const all = Object.fromEntries(STAGES.flatMap((s) => s.songs).map((id) => [id, star(1)]));
    expect(trailState(all, []).current).toBe(STAGES.length - 1);
  });
});
