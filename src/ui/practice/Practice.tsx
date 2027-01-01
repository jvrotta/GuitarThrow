import { useEffect, useRef, useState } from 'preact/hooks';
import { PlayAlongSession, starsFor, WaitSession, type Mode, type Session } from '../../engine';
import type { Song } from '../../music';
import { recordRun, touchSong, type Settings } from '../../storage';
import { openSong } from '../openSong';
import { TabCanvas } from '../tab/TabCanvas';
import type { PitchState } from '../usePitch';
import { Controls, Options, type LoopStep } from './Controls';
import { Hud } from './Hud';
import { MicOverlay, PausedOverlay, Summary } from './Overlays';
import { useClock } from './useClock';
import { useFeedback } from './useFeedback';
import { useJudge } from './useJudge';
import { useKeys } from './useKeys';

const FINGERS = ['indicador', 'médio', 'anelar', 'mínimo'];

interface Props {
  id: string;
  mode: Mode;
  /** Starting speed (0.5..1), chosen on the song page. */
  speed: number;
  p: PitchState;
  settings: Settings;
  onSettings: (s: Settings) => void;
  onBack: () => void;
}

/**
 * Practice screen. Espera: the tab holds on each note until the mic hears it right. Play-along: the tab
 * runs at tempo; each note is judged on time (Perfeito / Bom). Count-in and metronome clicks, speed,
 * A–B loop, chord names; the result of each run from start to end is saved (best per song and mode).
 */
export function Practice({ id, mode: initialMode, speed: initialSpeed, p, settings, onSettings, onBack }: Props) {
  const [song, setSong] = useState<Song | null>(null);
  const [error, setError] = useState('');
  const [, setVersion] = useState(0);
  const [mode, setMode] = useState<Mode>(initialMode);
  const [paused, setPaused] = useState(false);
  const [options, setOptions] = useState(false);
  const [finished, setFinished] = useState(false);
  const [speed, setSpeed] = useState(initialSpeed);
  const [loopStep, setLoopStep] = useState<LoopStep>('off');
  const [record, setRecord] = useState<{ improved: boolean; first: boolean } | null>(null);
  const session = useRef<Session | null>(null);
  const idle = useRef(false);
  /** Where the tab is being dragged to, while it is. */
  const scrub = useRef<number | null>(null);
  idle.current = paused || options || finished || scrub.current !== null;
  const tickAt = useRef(0);
  const loopA = useRef(0);
  const refs = { session, idle, tickAt };
  const bump = () => setVersion((v) => v + 1);
  const { toast, heard, popups, show } = useFeedback(song, bump);

  const make = (m: Mode, sg: Song) => {
    const x = m === 'wait' ? new WaitSession(sg, settings.countInBars) : new PlayAlongSession(sg, settings.countInBars);
    x.speed = speed;
    x.setLoop(session.current?.loop ?? null);
    if (x.loop) x.restart();
    return x;
  };

  useEffect(() => {
    openSong(id)
      .then((sg) => {
        session.current = make(mode, sg);
        setSong(sg);
        void touchSong(id, sg.title, mode, speed);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, [id]);

  useClock(!!song, p.status === 'running', p.ctx, refs, settings, {
    onFinish: () => setFinished(true),
    onLap: () => (popups.current = []),
  });

  useJudge(song, p, refs, settings.latencyMs, show);

  // The mic is (back) on, e.g. after a phone call: Play-along counts in again.
  useEffect(() => {
    if (p.status === 'running') session.current?.resume();
  }, [p.status]);

  // A run from start to end: save it (best per song and mode), at the slowest speed it used.
  useEffect(() => {
    const s = session.current;
    if (!finished || !s || !song || !s.full) return;
    const accuracy = s.accuracy;
    void recordRun({ id, title: song.title, mode: s.mode, accuracy, stars: starsFor(accuracy), speed: s.runSpeed }).then((r) =>
      setRecord({ improved: r.improved, first: r.best.plays === 1 }),
    );
  }, [finished]);

  const s = session.current;
  const reset = () => {
    popups.current = [];
    setFinished(false);
    setRecord(null);
    bump();
  };
  const barStart = (b: number) => song?.bars.filter((x) => x <= b + 1e-6).pop() ?? 0;
  const barEnd = (b: number) => song?.bars.find((x) => x > b + 1e-6) ?? song?.length ?? 0;
  /** Play-along counts in, so it always goes to the start of a bar. */
  const seek = (beat: number) => {
    s?.seek(mode === 'play' ? barStart(Math.min(beat, song!.length - 0.01)) : beat);
    reset();
  };
  const jumpBar = (dir: -1 | 1) => {
    if (!s || !song) return;
    const pos = Math.max(s.start, s.position);
    const here = barStart(pos);
    if (dir > 0) return void (barEnd(pos) < song.length && seek(barEnd(pos)));
    seek(pos - here > 1 ? here : barStart(Math.max(0, here - 0.01)));
  };
  const resume = () => {
    s?.resume();
    setPaused(false);
    setOptions(false);
  };
  const restart = () => {
    s?.restart();
    setPaused(false);
    setOptions(false);
    reset();
  };
  const changeSpeed = (v: number) => {
    if (s) s.speed = v;
    setSpeed(v);
    if (song) void touchSong(id, song.title, mode, v);
  };
  const switchMode = (m: Mode) => {
    if (!song || m === mode) return;
    session.current = make(m, song);
    setMode(m);
    void touchSong(id, song.title, m, speed);
    reset();
  };
  const tapLoop = () => {
    if (!s || !song) return;
    const pos = Math.max(s.start, s.position);
    if (loopStep === 'off') {
      loopA.current = barStart(pos);
      setLoopStep('a');
    } else if (loopStep === 'a') {
      s.setLoop({ a: loopA.current, b: Math.max(barEnd(pos), barEnd(loopA.current)) });
      s.restart();
      setLoopStep('on');
      reset();
    } else {
      s.setLoop(null);
      setLoopStep('off');
    }
    bump();
  };

  const target = s instanceof WaitSession ? s.targetEvent : undefined;
  const finger = target?.notes[0]?.finger;
  const hint = !target ? '' : target.chord ? `Acorde ${target.chord}` : target.notes.length === 1 && finger ? `Dedo ${finger} · ${FINGERS[finger - 1]}` : '';
  const tip = mode === 'play' && !settings.calibrated && s?.counting ? 'Dica: calibre o microfone em Ajustes' : '';
  const line = toast ? { ...toast, bad: true } : hint || tip ? { text: hint || tip } : null;
  const listening = p.status === 'running';

  useKeys(listening && !finished && !options, {
    onPause: () => (paused ? resume() : setPaused(true)),
    onBar: jumpBar,
    onLoop: tapLoop,
    onMetronome: () => onSettings({ ...settings, metronome: !settings.metronome }),
  });

  return (
    <main class="practice">
      <Hud title={song?.title ?? 'Carregando…'} mode={mode} s={s} line={line} heard={heard} onMode={switchMode} onBack={onBack} />

      <div class="stage tab-area">
        {error && <p class="error">{error}</p>}
        {song && s && (
          <TabCanvas
            song={song}
            getFrame={() => ({
              pos: scrub.current ?? s.position,
              target: s instanceof WaitSession ? s.target : (s as PlayAlongSession).candidates()[0],
              waiting: s instanceof WaitSession && s.waiting,
              status: s.status,
              countIn: s.counting && scrub.current === null ? Math.floor(s.beatInBar(s.position)) + 1 : undefined,
              popups: popups.current,
              loop: s.loop,
            })}
            onScrub={(beat, phase) => {
              scrub.current = phase === 'move' ? beat : null;
              idle.current = true; // until the next render, which the seek below causes
              if (phase === 'end') seek(beat);
            }}
          />
        )}
        {!listening && <MicOverlay p={p} text="O app escuta o violão: no modo Espera só avança quando você acerta; no Play-along, toque no tempo." />}
        {listening && paused && !finished && <PausedOverlay onResume={resume} onRestart={restart} />}
        {finished && s && (
          <Summary session={s} speed={speed} record={record} onRepeat={restart} onSpeed={(v) => { changeSpeed(v); restart(); }} onBack={onBack} />
        )}
      </div>

      {song && s && (
        <Controls
          song={song} s={s} paused={paused} speed={speed} loopStep={loopStep}
          onPause={() => (paused ? resume() : setPaused(true))} onSeek={seek} onSpeed={changeSpeed} onLoop={tapLoop} onOptions={() => setOptions(true)}
        />
      )}
      {options && <Options speed={speed} onSpeed={changeSpeed} settings={settings} onSettings={onSettings} onRestart={restart} onClose={resume} />}
    </main>
  );
}
