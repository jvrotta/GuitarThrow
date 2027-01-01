import { get, set } from './kv';

export interface Settings {
  /** Measured by the calibration screen: how late the app hears a note played together with a click (ms). */
  latencyMs: number;
  /** Was latencyMs measured (vs. the default)? */
  calibrated: boolean;
  /** Keep clicking after the count-in in Play-along. */
  metronome: boolean;
  /** Clicks per beat: the beat alone, eighths or triplets. */
  subdivision: 1 | 2 | 3;
  /** 0..1 */
  clickVolume: number;
  /** 0..1: the app's guitar, in Ouvir. */
  guitarVolume: number;
  /** Bigger notes, numbers and letters on the tab. */
  bigText: boolean;
  /** Standalone metronome: beats per minute and per bar. */
  toolBpm: number;
  toolBeats: number;
  /** Count-in length before the song (and each loop pass). */
  countInBars: 1 | 2;
}

export const DEFAULT_SETTINGS: Settings = { latencyMs: 0, calibrated: false, metronome: true, subdivision: 1, clickVolume: 0.6, guitarVolume: 0.8, bigText: false, countInBars: 1, toolBpm: 80, toolBeats: 4 };

export async function loadSettings(): Promise<Settings> {
  return { ...DEFAULT_SETTINGS, ...((await get<Partial<Settings>>('settings')) ?? {}) };
}

export async function saveSettings(s: Settings): Promise<void> {
  await set('settings', s);
}
