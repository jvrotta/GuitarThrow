import type { Song } from '../music';
import type { Day } from './history';
import { get, keys, set } from './kv';
import { better, type SongProgress } from './progress';
import { loadSettings, saveSettings, type Settings } from './settings';

/** What goes to the file. Everything else in the store is derived or belongs to the device. */
const PREFIXES = ['progress:', 'song:', 'day:'];
const APP = 'guitarthrow';

interface Backup {
  app: typeof APP;
  version: 1;
  at: number;
  data: Record<string, unknown>;
}

export async function exportBackup(): Promise<string> {
  const data: Record<string, unknown> = { settings: await loadSettings(), guides: (await get('guides')) ?? [] };
  for (const p of PREFIXES) for (const k of await keys(p)) data[k] = await get(k);
  return JSON.stringify({ app: APP, version: 1, at: Date.now(), data } satisfies Backup);
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

const isSong = (x: unknown): x is Song =>
  isObj(x) && typeof x.id === 'string' && typeof x.title === 'string' && num(x.length) && num(x.tempo) && Array.isArray(x.bars) && Array.isArray(x.tuning) &&
  Array.isArray(x.events) && x.events.every((e) => isObj(e) && num(e.beat) && num(e.dur) && Array.isArray(e.notes) && e.notes.length > 0 && e.notes.every((n) => isObj(n) && num(n.string) && num(n.fret) && num(n.midi)));
const isBest = (x: unknown) => isObj(x) && num(x.accuracy) && num(x.stars) && num(x.speed) && num(x.plays) && num(x.at);
const isProgress = (x: unknown): x is SongProgress => isObj(x) && Object.entries(x).every(([k, v]) => (k === 'wait' || k === 'play') && isBest(v));
const isDay = (x: unknown): x is Day => isObj(x) && num(x.seconds) && Array.isArray(x.songs) && x.songs.every((s) => typeof s === 'string');

/**
 * Joins a backup with what is on this device: the best result of each song stays, days keep the longer practice,
 * imported songs are added. The measured mic delay is of the device, so it is never restored. Throws on a file
 * that is not a backup; entries that make no sense are left out.
 */
export async function importBackup(text: string): Promise<{ songs: number; results: number }> {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    file = null;
  }
  if (!isObj(file) || file.app !== APP || file.version !== 1 || !isObj(file.data)) throw new Error('Este arquivo não é uma cópia de segurança do GuitarThrow.');
  const count = { songs: 0, results: 0 };
  for (const [k, v] of Object.entries(file.data)) {
    if (k.startsWith('song:') && isSong(v) && k === `song:${v.id}`) {
      await set(k, v);
      count.songs++;
    } else if (k.startsWith('progress:') && isProgress(v)) {
      const mine = (await get<SongProgress>(k)) ?? {};
      for (const m of ['wait', 'play'] as const) {
        const [a, b] = [mine[m], v[m]];
        if (b) mine[m] = !a || better(b, a) ? b : a;
      }
      await set(k, mine);
      count.results++;
    } else if (/^day:\d{4}-\d{2}-\d{2}$/.test(k) && isDay(v)) {
      const mine = await get<Day>(k);
      if (!mine || v.seconds > mine.seconds) await set(k, v);
    }
  }
  const { guides, settings } = file.data;
  if (Array.isArray(guides)) await set('guides', [...new Set([...((await get<string[]>('guides')) ?? []), ...guides.filter((g) => typeof g === 'string')])]);
  if (isObj(settings)) {
    const mine = await loadSettings();
    const same = Object.entries(settings).filter(([k, v]) => k in mine && typeof v === typeof mine[k as keyof Settings]);
    await saveSettings({ ...mine, ...Object.fromEntries(same), latencyMs: mine.latencyMs, calibrated: mine.calibrated });
  }
  return count;
}
