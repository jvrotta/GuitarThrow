/**
 * audio — everything that touches the microphone.
 * startPitchSession: mic (AudioWorklet, echo/noise/gain processing off) → sliding 2048-sample
 * window → MPM pitch (pitchy) → PitchFrame {freq|null, clarity, db} ~90×/s; can record WAV samples.
 * Opener (opener.ts): one session at a time; leaving while it opens closes it.
 * FrameAnalyzer is pure (no Web Audio) and is what tests exercise. NoteDetector (onset.ts): frames → NotePlayed,
 * one per attack (repeated notes need a new attack) or per clear legato pitch change.
 * WaitJudge (judge.ts): knows the expected note(s) → hit / wrong / heard from the spectrum of the sound that is
 * new since each attack (fft.ts + harmonic.ts: prominent aligned partials, steady pitch), so ringing strings,
 * claps, knocks and speech do not count. Chords (chord.ts): every chord note must show partials of its own.
 * setTargets() takes several candidate events at once (Play-along). The same notes struck again (restrike.ts) are
 * told from noise by the phase of their partials (repeat.ts): a new stroke breaks it, a clap does not.
 * guitar.ts: Guitar — the app's own guitar sound (Ouvir), synthesized (pluck.ts: Karplus–Strong), one voice per string.
 * output.ts: openOutput / closeOutput — sound without the microphone.
 */
export { startPitchSession, type PitchSession } from './session';
export { Opener } from './opener';
export { deniedHelp, MicError, type MicInfo, type MicErrorKind } from './mic';
export { FrameAnalyzer, MedianSmoother, DEFAULT_ANALYZER, rms, type PitchFrame, type AnalyzerOptions } from './analyzer';
export { Guitar, type Strike } from './guitar';
export { closeOutput, openOutput } from './output';
export { renderPluck } from './pluck';
export { encodeWav, decodeWav } from './wav';
export { NoteDetector, DEFAULT_ONSET, type NotePlayed, type OnsetOptions } from './onset';
export { WaitJudge, type Judgement, type TargetGroups } from './judge';
export { DEFAULT_JUDGE, JUDGE_ONSET, type JudgeOptions } from './options';
export { ChordTracker, type ChordAttempt } from './chord';
export { PowerSpectrum } from './fft';
export { HarmonicScorer, type NoteEvidence, type ScoreOptions } from './harmonic';
