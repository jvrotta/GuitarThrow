import { expect, it } from 'vitest';
import { playableSuite, shelves } from './playable';

playableSuite(0, 6);

it.each(['rock', 'metal', 'tradicional'])('has %s pieces at every level band', (genre) => {
  const levels = shelves.filter((s) => s.genre === genre).map((s) => s.level);
  expect(levels.some((l) => l <= 2) && levels.some((l) => l === 3) && levels.some((l) => l >= 4)).toBe(true);
});
