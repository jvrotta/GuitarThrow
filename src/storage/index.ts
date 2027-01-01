/**
 * storage — on-device persistence (IndexedDB via kv.ts, memory fallback). No accounts, no server.
 * settings.ts: latency calibration, metronome, count-in. progress.ts: best result per song and mode,
 * last played song. songs.ts: imported songs. guides.ts: trail guides already read.
 * history.ts: practice time per day and streak. backup.ts: everything to a file and back.
 */
export { loadSettings, saveSettings, DEFAULT_SETTINGS, type Settings } from './settings';
export {
  recordRun,
  touchSong,
  lastPlayed,
  allProgress,
  clearProgress,
  type Best,
  type SongProgress,
  type LastPlayed,
  type RunResult,
  type PracticeMode,
} from './progress';
export { addPractice, dayKey, practiceDays, streak, type Day } from './history';
export { exportBackup, importBackup } from './backup';
export { guidesRead, markGuideRead } from './guides';
export { saveImported, loadImported, listImported, deleteImported } from './songs';
