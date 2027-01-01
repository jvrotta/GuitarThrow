import { Takes } from './tuner/GuidedTakes';
import type { PitchState } from './usePitch';

/** Guided recordings and live analysis values, so field problems can be described with numbers. */
export function DebugPanel({ p }: { p: PitchState }) {
  const f = p.frame;
  const i = p.info;
  const flag = (v?: boolean) => (v === undefined ? '?' : v ? 'LIGADO' : 'desligado');

  return (
    <aside class="debug">
      <Takes p={p} />
      <dl>
        <dt>Hz bruto</dt>
        <dd>{f ? f.rawFreq.toFixed(1) : '–'}</dd>
        <dt>Clareza</dt>
        <dd>{f ? f.clarity.toFixed(2) : '–'}</dd>
        <dt>Volume</dt>
        <dd>{f ? `${f.db.toFixed(0)} dB` : '–'}</dd>
        <dt>Aceito</dt>
        <dd>{f ? (f.freq !== null ? 'sim' : 'não') : '–'}</dd>
        <dt>Frames/s</dt>
        <dd>{p.fps}</dd>
        <dt>Taxa</dt>
        <dd>{i ? `${i.sampleRate} Hz` : '–'}</dd>
        <dt>Latência base</dt>
        <dd>{i ? `${(i.baseLatency * 1000).toFixed(0)} ms` : '–'}</dd>
        <dt>Eco / ruído / ganho</dt>
        <dd>{i ? `${flag(i.echoCancellation)} / ${flag(i.noiseSuppression)} / ${flag(i.autoGainControl)}` : '–'}</dd>
      </dl>
    </aside>
  );
}
