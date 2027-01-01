import { useEffect, useRef, useState } from 'preact/hooks';
import { Guitar } from '../../audio';
import { ChordDiagram, spoken } from '../ChordDiagram';
import { Button, Segmented, SpeakerGlyph } from '../kit';
import { Metronome } from '../practice/metronome';
import type { PitchState } from '../usePitch';
import { STEP, strikesOf, TAKE_STEPS, TAKES } from './takes';

const COUNT = 4;
type Phase = 'idle' | 'listen' | 'count' | 'record';

/** Shares the file (phone) or downloads it. */
async function save(file: File) {
  if (navigator.canShare?.({ files: [file] })) return void (await navigator.share({ files: [file] }).catch(() => {}));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Guided recording: hear the example, then play along with the marks after a count of four. */
export function Takes({ p }: { p: PitchState }) {
  const [id, setId] = useState(TAKES[0]!.id);
  const [phase, setPhase] = useState<Phase>('idle');
  /** Mark being played, or the number of the count. */
  const [at, setAt] = useState(-1);
  const [files, setFiles] = useState<Record<string, File>>({});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const guitar = useRef<Guitar | null>(null);
  const take = TAKES.find((t) => t.id === id)!;

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    guitar.current?.silence();
    setPhase('idle');
    setAt(-1);
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (p.status !== 'running') stop();
  }, [p.status]);
  const later = (s: number, fn: () => void) => void timers.current.push(setTimeout(fn, s * 1000));
  const marks = (from: number) => {
    for (let k = 0; k < TAKE_STEPS; k++) later(from + k * STEP, () => setAt(k));
  };

  const listen = () => {
    if (!p.ctx) return;
    stop();
    setPhase('listen');
    const g = (guitar.current = new Guitar(p.ctx));
    const strikes = strikesOf(take);
    g.prepare(strikes.map((s) => s.strike));
    const t0 = p.ctx.currentTime + 0.15;
    for (const s of strikes) later(s.at, () => p.ctx && g.strike(t0 + s.at, s.strike));
    marks(0.15);
    later(0.15 + TAKE_STEPS * STEP + 0.4, stop);
  };

  /** The app stays silent while recording: only the marks move. */
  const record = () => {
    if (!p.ctx) return;
    stop();
    setPhase('count');
    const metro = new Metronome(p.ctx);
    const t0 = p.ctx.currentTime + 0.1;
    for (let k = 0; k < COUNT; k++) {
      metro.click(t0 + k * 2 * STEP, k === 0 ? 0 : 1, 0.7);
      later(0.1 + k * 2 * STEP, () => setAt(k));
    }
    later(0.1 + COUNT * 2 * STEP, () => {
      setPhase('record');
      marks(0);
      p.record(TAKE_STEPS * STEP)
        .then((wav) => setFiles((f) => ({ ...f, [take.id]: new File([wav], `${take.id}.wav`, { type: 'audio/wav' }) })))
        .catch(() => {})
        .finally(stop);
    });
  };

  const busy = phase !== 'idle';
  const file = files[take.id];
  return (
    <div class="takes">
      <p class="note">Gravar é opcional e ajuda a ajustar o app ao seu violão. Ouça o exemplo e toque junto com as marcas.</p>
      <Segmented label="Gravação" value={id} options={TAKES.map((t, i) => ({ value: t.id, text: `${i + 1}${files[t.id] ? ' ✓' : ''}` }))} onChange={(v) => { stop(); setId(v); }} />
      <div class="take-what">
        <div class="chord-card" role="img" aria-label={`Da corda mais grave à mais aguda: ${spoken(take)}`}><ChordDiagram shape={take} /></div>
        <div>
          <strong>{take.title}</strong>
          <p>{take.how}</p>
        </div>
      </div>
      <div class="take-marks" aria-hidden="true">
        {Array.from({ length: TAKE_STEPS }, (_, k) => (
          <i key={k} class={`${k % 2 ? '' : 'beat'} ${k === at && phase !== 'count' ? 'on' : ''}`}>{take.steps[k % take.steps.length]!.mark}</i>
        ))}
      </div>
      <p class="take-status" role="status">
        {phase === 'listen' ? 'Ouvindo o exemplo' : phase === 'count' ? `Prepare: ${at + 1}` : phase === 'record' ? 'Gravando: toque agora' : file ? 'Gravação pronta' : ''}
      </p>
      <div class="actions">
        <Button onClick={phase === 'listen' ? stop : listen} disabled={p.status !== 'running' || phase === 'count' || phase === 'record'}>
          <SpeakerGlyph />
          {phase === 'listen' ? 'Parar' : 'Ouvir o exemplo'}
        </Button>
        <Button primary onClick={record} disabled={p.status !== 'running' || busy}>{file ? 'Gravar de novo' : 'Gravar 5 s'}</Button>
        {file && !busy && <Button onClick={() => void save(file)}>Salvar gravação</Button>}
      </div>
    </div>
  );
}
