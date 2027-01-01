import { useEffect, useRef, useState } from 'preact/hooks';
import type { Settings } from '../../storage';
import { Button, Card, IconButton, MinusGlyph, PauseGlyph, PlayGlyph, PlusGlyph, Row, Screen, Segmented } from '../kit';
import { Metronome } from '../practice/metronome';
import { CLICKS } from '../SettingsPage';
import type { SoundState } from '../useSound';
import { tapTempo, Ticker } from './ticker';

const BEATS = [2, 3, 4, 6].map((value) => ({ value, text: String(value) }));
const MIN = 30;
const MAX = 220;

interface Props {
  sound: SoundState;
  settings: Settings;
  onSettings: (s: Settings) => void;
  onBack: () => void;
}

/** A metronome by itself: tempo by slider, buttons or taps, beats per bar and subdivision. */
export function MetronomePage({ sound, settings: s, onSettings, onBack }: Props) {
  const [on, setOn] = useState(false);
  const [beat, setBeat] = useState(-1);
  const taps = useRef<number[]>([]);
  const ticker = useRef<Ticker | null>(null);
  const live = useRef(s);
  live.current = s;
  const setBpm = (v: number) => onSettings({ ...s, toolBpm: Math.max(MIN, Math.min(MAX, Math.round(v))) });
  const { ctx } = sound;

  useEffect(() => {
    if (!on || !ctx) return;
    const metro = new Metronome(ctx);
    const shown: { at: number; beat: number }[] = [];
    const t = (ticker.current = new Ticker((at, level, b) => {
      metro.click(at, level, live.current.clickVolume || 0.6);
      if (level < 2) shown.push({ at, beat: b });
    }));
    const run = () => {
      t.bpm = live.current.toolBpm;
      t.beats = live.current.toolBeats;
      t.div = live.current.subdivision;
      t.run(ctx.currentTime);
      while (shown.length && shown[0]!.at <= ctx.currentTime) setBeat(shown.shift()!.beat);
    };
    run();
    const timer = setInterval(run, 25);
    return () => {
      clearInterval(timer);
      setBeat(-1);
    };
  }, [on, ctx]);

  // The system took the sound (a call, the app in the background).
  const had = useRef(false);
  useEffect(() => {
    if (had.current && !ctx) setOn(false);
    had.current = !!ctx;
  }, [ctx]);

  const toggle = () => {
    if (on) sound.stop();
    else sound.start();
    setOn(!on);
  };
  const tap = () => {
    taps.current = [...taps.current.slice(-7), performance.now()];
    const bpm = tapTempo(taps.current);
    if (bpm) setBpm(bpm);
  };

  return (
    <Screen title="Metrônomo" onBack={onBack}>
      <Card class="metro">
        <div class="metro-beats" aria-hidden="true">
          {Array.from({ length: s.toolBeats }, (_, i) => <i key={i} class={`${i === beat ? 'on' : ''} ${i === 0 ? 'first' : ''}`} />)}
        </div>
        <div class="metro-bpm">
          <IconButton label="Um a menos" onClick={() => setBpm(s.toolBpm - 1)}><MinusGlyph /></IconButton>
          <span><strong>{s.toolBpm}</strong><small>batidas por minuto</small></span>
          <IconButton label="Um a mais" onClick={() => setBpm(s.toolBpm + 1)}><PlusGlyph /></IconButton>
        </div>
        <input type="range" aria-label="Andamento" min={MIN} max={MAX} value={s.toolBpm} onInput={(e) => setBpm(Number(e.currentTarget.value))} />
        <div class="metro-actions">
          <Button primary wide onClick={toggle}>
            {on ? <PauseGlyph /> : <PlayGlyph />}
            {on ? 'Parar' : 'Começar'}
          </Button>
          <Button wide onClick={tap}>Bater o tempo</Button>
        </div>
      </Card>
      <Row stack title="Tempos por compasso">
        <Segmented label="Tempos por compasso" value={s.toolBeats} options={BEATS} onChange={(toolBeats) => onSettings({ ...s, toolBeats })} />
      </Row>
      <Row stack title="Divisão do clique">
        <Segmented label="Divisão do clique" value={s.subdivision} options={CLICKS} onChange={(subdivision) => onSettings({ ...s, subdivision })} />
      </Row>
      <p class="note">"Bater o tempo": toque no botão no ritmo da música e o andamento aparece.</p>
    </Screen>
  );
}
