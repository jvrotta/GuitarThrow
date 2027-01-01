import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { ListenSession, PlayAlongSession, starsFor, WaitSession, type Session, type View } from '../../engine';
import { describeEvent, firstEventAfter, type Song } from '../../music';
import { recordRun, touchSong, type Settings } from '../../storage';
import { openSong } from '../openSong';
import { TabCanvas } from '../tab/TabCanvas';
import type { TabFrame } from '../tab/geometry';
import type { PitchState } from '../usePitch';
import type { SoundState } from '../useSound';
import { ChordPanel } from './ChordPanel';
import { LEAD } from './clock';
import { Controls, Options } from './Controls';
import { Hud } from './Hud';
import { ListenEnd, MicOverlay, PausedOverlay, SoundOverlay, Summary } from './Overlays';
import { useClock } from './useClock';
import { useFeedback } from './useFeedback';
import { useJudge } from './useJudge';
import { useKeys } from './useKeys';
import { usePlayed } from './usePlayed';
import { useStuck } from './useStuck';
import { useTraining } from './useTraining';
import { useTransport } from './useTransport';

const FINGERS = ['indicador', 'médio', 'anelar', 'mínimo'];
const RIGHT: Record<string, string> = { p: 'toque com o polegar', i: 'toque com o indicador', m: 'toque com o médio', a: 'toque com o anelar' };

interface Props {
  id: string;
  mode: View;
  /** Starting speed (0.5..1), chosen on the song page. */
  speed: number;
  p: PitchState;
  sound: SoundState;
  settings: Settings;
  onSettings: (s: Settings) => void;
  onBack: () => void;
}

/**
 * Practice screen. Ouvir: the app plays, mic off. Espera: the tab holds on each note until the mic hears it right. Play-along: the tab
 * runs at tempo; each note is judged on time (Perfeito / Bom). Count-in and metronome clicks, speed,
 * A–B loop, chord names; the result of each run from start to end is saved (best per song and mode).
 */
export function Practice({ id, mode: initialMode, speed: initialSpeed, p, sound, settings, onSettings, onBack }: Props) {
  const [song, setSong] = useState<Song | null>(null);
  const [error, setError] = useState('');
  const [, setVersion] = useState(0);
  const [mode, setMode] = useState<View>(initialMode);
  const [paused, setPaused] = useState(false);
  const [options, setOptions] = useState(false);
  const [finished, setFinished] = useState(false);
  const [speed, setSpeed] = useState(initialSpeed);
  const [record, setRecord] = useState<{ improved: boolean; first: boolean } | null>(null);
  const session = useRef<Session | null>(null);
  const idle = useRef(false);
  /** Where the tab is being dragged to, while it is. */
  const scrub = useRef<number | null>(null);
  idle.current = paused || options || finished || scrub.current !== null;
  const tickAt = useRef(0);
  /** Bar the player was at before Ouvir. */
  const left = useRef(0);
  const refs = { session, idle, tickAt };
  const bump = () => setVersion((v) => v + 1);
  const onPlayed = usePlayed(id);
  const { toast, heard, popups, show, cheer } = useFeedback(song, bump);

  const make = (m: View, sg: Song) => {
    const x = m === 'listen' ? new ListenSession(sg) : m === 'wait' ? new WaitSession(sg, settings.countInBars) : new PlayAlongSession(sg, settings.countInBars);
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
        if (mode !== 'listen') void touchSong(id, sg.title, mode, speed);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, [id]);

  const hearing = mode === 'listen';
  const ready = hearing ? !!sound.ctx : p.status === 'running';
  const live = useRef(ready);
  live.current = ready;
  useClock(!!song, ready, hearing ? sound.ctx : p.ctx, refs, settings, hearing ? song : null, {
    onFinish: () => setFinished(true),
    onLap: () => {
      popups.current = [];
      training.lap();
    },
    onPlayed,
  });

  useJudge(song, p, refs, settings.latencyMs, show);

  // The mic is (back) on, e.g. after a phone call: Play-along counts in again.
  useEffect(() => {
    if (p.status === 'running') session.current?.resume();
  }, [p.status]);

  // A run from start to end: save it (best per song and mode), at the slowest speed it used.
  useEffect(() => {
    const s = session.current;
    if (!finished || !s || !song || !s.full || s.mode === 'listen') return;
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
  const { loopStep, seek, jumpBar, tapLoop, setRegion, bar } = useTransport(song, s, reset);
  const training = useTraining(session, speed, setSpeed, setRegion, cheer);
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
    if (song && mode !== 'listen') void touchSong(id, song.title, mode, v);
  };
  /** Called inside the tap: the mic and the sound can only start there. Going to Ouvir and back keeps the place. */
  const switchMode = (m: View) => {
    if (!song || !s || m === mode) return;
    const at = finished ? 0 : bar();
    if (m === 'listen') {
      left.current = at;
      p.stop();
      sound.start();
    } else if (hearing) {
      sound.stop();
      p.start();
    }
    const next = (session.current = make(m, song));
    const from = m === 'listen' ? at : hearing ? left.current : 0;
    if (from > 0 && !next.loop) next.seek(from);
    setMode(m);
    if (m !== 'listen') void touchSong(id, song.title, m, speed);
    setPaused(false);
    reset();
  };

  /** What the canvas and the chord panel show now; in Ouvir, what is coming out of the speaker. */
  const getFrame = useCallback((): TabFrame => {
    const x = session.current!;
    const status = x.status;
    const still = idle.current || !live.current;
    if (x instanceof ListenSession) {
      const out = sound.ctx as (AudioContext & { outputLatency?: number }) | null;
      const pos = scrub.current ?? Math.max(x.start, x.shift(x.position, -LEAD - (out?.outputLatency ?? 0)));
      const i = firstEventAfter(x.song.events, pos);
      return { pos, status, still, loop: x.loop, target: (x.song.events[i]?.beat ?? Infinity) <= pos ? i : undefined };
    }
    return {
      pos: scrub.current ?? x.position,
      target: x instanceof WaitSession ? x.target : (x as PlayAlongSession).candidates()[0],
      waiting: x instanceof WaitSession && x.waiting,
      status,
      still,
      countIn: scrub.current === null ? x.countNumber : undefined,
      popups: popups.current,
      loop: x.loop,
    };
  }, [sound.ctx]);

  const stuck = useStuck(session, ready && !paused && !options && !finished);
  const skip = () => {
    if (s instanceof WaitSession) s.skip();
    bump();
  };

  const target = s instanceof WaitSession ? s.targetEvent : undefined;
  const finger = target?.notes[0]?.finger;
  const hint = !target ? '' : target.chord ? `Acorde ${target.chord}` : target.notes.length === 1 && finger ? `Dedo ${finger} · ${FINGERS[finger - 1]}` : '';
  const hand = target && target.notes.length === 1 ? RIGHT[target.notes[0]!.rh ?? ''] : undefined;
  const tip = mode === 'play' && !settings.calibrated && s?.counting ? 'Dica: calibre o microfone em Ajustes' : '';
  const text = hearing ? song?.events.some((e) => e.notes[0]!.rh) ? 'p polegar · i indicador · m médio · a anelar' : '↓ a mão desce · ↑ a mão sobe' : stuck ? 'Confira a afinação ou pule esta nota' : [hint, hand].filter(Boolean).join(' · ') || tip;
  const line = toast && !hearing ? { text: toast.text, bad: !toast.good } : text ? { text } : null;

  useKeys(ready && !finished && !options, {
    onPause: () => (paused ? resume() : setPaused(true)),
    onBar: jumpBar,
    onLoop: tapLoop,
    onSkip: () => stuck && skip(),
    onMetronome: () => onSettings({ ...settings, metronome: !settings.metronome }),
  });

  return (
    <main class="practice">
      <Hud title={song?.title ?? 'Carregando…'} mode={mode} s={s} line={line} heard={heard} onMode={switchMode} onBack={onBack} />

      <div class="stage tab-area">
        {error && <p class="error">{error}</p>}
        {song && s && (
          <>
            <ChordPanel song={song} getFrame={getFrame} />
            <TabCanvas
              song={song}
              big={settings.bigText}
              label={`Tab de ${song.title}, ${song.bars.length} compassos.${target ? ` Agora, ${describeEvent(song, target)}.` : ''}`}
              getFrame={getFrame}
              onScrub={(beat, phase) => {
                scrub.current = phase === 'move' ? beat : null;
                idle.current = true; // until the next render, which the seek below causes
                if (phase === 'end') seek(beat);
              }}
            />
          </>
        )}
        {!hearing && !ready && <MicOverlay p={p} text="O app escuta o violão: no modo Espera só avança quando você acerta; no Play-along, toque no tempo." />}
        {hearing && !ready && <SoundOverlay onStart={sound.start} />}
        {hearing && ready && finished && <ListenEnd onAgain={restart} onPractice={() => switchMode('wait')} />}
        {!hearing && ready && paused && !finished && <PausedOverlay onResume={resume} onRestart={restart} />}
        {!hearing && finished && s && (
          <Summary session={s} speed={speed} record={record} onRepeat={restart} onTrain={training.train} onSpeed={(v) => { changeSpeed(v); restart(); }} onBack={onBack} />
        )}
      </div>

      {song && s && (
        <Controls
          song={song} s={s} paused={paused} speed={speed} loopStep={loopStep} onSkip={stuck ? skip : undefined}
          onPause={() => (paused ? resume() : setPaused(true))} onSeek={seek} onSpeed={changeSpeed} onLoop={tapLoop} onOptions={() => setOptions(true)}
        />
      )}
      {options && <Options training={training.on} onTraining={training.set} speed={speed} onSpeed={changeSpeed} settings={settings} onSettings={onSettings} onRestart={restart} onClose={resume} />}
    </main>
  );
}
