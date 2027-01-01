import { get, keys, set } from './kv';

/** Practice of one day. */
export interface Day {
  seconds: number;
  /** Songs practiced. */
  songs: string[];
}

/** Less than this is opening the app, not practicing. */
const MIN_SECONDS = 60;

/** Local calendar day, "2027-01-31". */
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

let queue: Promise<void> = Promise.resolve();
/** Adds practice time to today (one write at a time, so none is lost). */
export function addPractice(seconds: number, song: string): Promise<void> {
  if (!(seconds >= 1)) return queue;
  const key = `day:${dayKey(new Date())}`;
  queue = queue
    .then(async () => {
      const d = (await get<Day>(key)) ?? { seconds: 0, songs: [] };
      await set(key, { seconds: d.seconds + seconds, songs: d.songs.includes(song) ? d.songs : [...d.songs, song] } satisfies Day);
    })
    .catch(() => {});
  return queue;
}

/** Every day with practice, by dayKey. */
export async function practiceDays(): Promise<Record<string, Day>> {
  await queue;
  const out: Record<string, Day> = {};
  for (const k of await keys('day:')) out[k.slice(4)] = (await get<Day>(k))!;
  return out;
}

/** Days in a row with practice, up to today; today still counts as open until it ends. */
export function streak(days: Record<string, Day>, today = new Date()): number {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  const played = () => (days[dayKey(d)]?.seconds ?? 0) >= MIN_SECONDS;
  let n = played() ? 1 : 0;
  for (d.setDate(d.getDate() - 1); played(); d.setDate(d.getDate() - 1)) n++;
  return n;
}
