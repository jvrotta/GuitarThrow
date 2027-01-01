/**
 * engine — practice logic, independent of UI. Pure: time is pushed in with tick(dt).
 * Transport: musical clock in beats (play/pause/seek/speed, injectable time source).
 * session.ts: Session base — per-event status, combo, accuracy, tempo/meter changes, count-in, seek/restart/resume,
 *   A–B loop, `full` + `runSpeed` (what counts as a record), metronome clicks; starsFor.
 * practice.ts: WaitSession — clock holds on the target until the judge says hit (no note passes by itself); wrong never advances; `stuck` → skip().
 * playalong.ts: PlayAlongSession — clock runs; hits within ±80 ms (Perfeito) / ±160 ms (Bom) of the attack, else miss.
 * listen.ts: ListenSession — the app plays (Ouvir): the clock runs, nothing is judged.
 */
export { hardBars, Trainer, type HardBar } from './training';
export { Transport } from './transport';
export { Session, starsFor, type EventStatus, type Mode, type View, type Loop } from './session';
export { WaitSession, type PlayOutcome } from './practice';
export { ListenSession } from './listen';
export { PlayAlongSession, WINDOW, DECISION, type Timing, type TimedOutcome } from './playalong';
