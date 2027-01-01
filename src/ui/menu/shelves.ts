import type { CatalogEntry, Song } from '../../music';
import type { SongProgress } from '../../storage';

/**
 * Library shelves (style genres first, then kinds) and level bands, shared by Início and Músicas.
 * `look` picks the typographic cover (covers.css .cv-*).
 */
export type Look = 'picking' | 'classico' | 'brasil' | 'rock' | 'metal' | 'tradicional' | 'exercise' | 'chords' | 'imported';

export interface Shelf {
  key: string;
  title: string;
  /** One line under the shelf card on Início. */
  blurb: string;
  /** Word set big on the shelf cover. */
  word: string;
  look: Look;
  has: (e: CatalogEntry) => boolean;
}

export const SHELVES: Shelf[] = [
  { key: 'dedilhado', title: 'Dedilhado', blurb: 'Corda por corda', word: 'pima', look: 'picking', has: (e) => e.skill === 'fingerpicking' },
  { key: 'brasil', title: 'Cantigas', blurb: 'Roda e quintal', word: 'Roda', look: 'brasil', has: (e) => e.genre === 'brasil' },
  { key: 'classico', title: 'Clássicas', blurb: 'Carcassi, Carulli, Giuliani', word: 'Op.', look: 'classico', has: (e) => e.genre === 'classico' },
  { key: 'rock', title: 'Rock', blurb: 'Riffs e power chords', word: 'ROCK', look: 'rock', has: (e) => e.genre === 'rock' },
  { key: 'tradicional', title: 'Tradicionais', blurb: 'Canções completas', word: 'Trad.', look: 'tradicional', has: (e) => e.genre === 'tradicional' },
  { key: 'metal', title: 'Metal', blurb: 'Galope, trítono, solo', word: 'METAL', look: 'metal', has: (e) => e.genre === 'metal' },
  { key: 'exercise', title: 'Exercícios', blurb: 'Dedos e escalas', word: '1234', look: 'exercise', has: (e) => !e.genre && e.kind === 'exercise' },
  { key: 'chords', title: 'Acordes', blurb: 'Trocas e ritmo', word: 'Am', look: 'chords', has: (e) => !e.genre && e.kind === 'chords' },
  { key: 'song', title: 'Outras', blurb: 'Músicas', word: '♪', look: 'tradicional', has: (e) => !e.genre && e.kind === 'song' },
];

export const BANDS: { title: string; has: (level: number) => boolean }[] = [
  { title: 'Iniciante', has: (l) => l <= 2 },
  { title: 'Médio', has: (l) => l === 3 },
  { title: 'Avançado', has: (l) => l >= 4 },
];

export const bandOf = (level: number) => BANDS.find((b) => b.has(level))?.title ?? '';

export function lookOf(e: CatalogEntry | Song): Look {
  if (e.kind === 'imported' || e.id.startsWith('imp-')) return 'imported';
  const style = SHELVES.find((s) => s.key === e.genre && s.key !== 'dedilhado');
  return (style ?? SHELVES.find((s) => s.has(e as CatalogEntry)))?.look ?? 'tradicional';
}

/** Best stars across both modes (null = never finished). */
export function bestStars(p: SongProgress | undefined): number | null {
  const all = [p?.wait?.stars, p?.play?.stars].filter((x): x is number => x !== undefined);
  return all.length ? Math.max(...all) : null;
}

/** Lowercase without accents, for search. */
export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
