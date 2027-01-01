import { useState } from 'preact/hooks';
import { clearProgress, type Settings } from '../storage';
import { Button, Group, IconButton, MinusGlyph, PlusGlyph, Row, Screen, Segmented } from './kit';
import { Backup } from './tools/Backup';

interface Props {
  settings: Settings;
  onChange: (s: Settings) => void;
  onCalibrate: () => void;
  /** A backup changed what is stored. */
  onRestored: () => void;
}

const BARS = [
  { value: 1, text: '1 compasso' },
  { value: 2, text: '2 compassos' },
] as const;
export const CLICKS = [
  { value: 1, text: 'Tempo' },
  { value: 2, text: 'Colcheia' },
  { value: 3, text: 'Tercina' },
] as const;
const KEYS = [
  ['Espaço', 'pausar e continuar'],
  ['← →', 'compasso anterior e seguinte'],
  ['L', 'marcar o início e o fim do trecho A–B'],
  ['P', 'pular a nota, quando o Espera trava'],
  ['M', 'ligar e desligar o clique'],
];

/** Ajustes: mic latency (calibration or by hand), metronome, click volume, count-in, reset progress. */
export function SettingsPage({ settings: s, onChange, onCalibrate, onRestored }: Props) {
  const [cleared, setCleared] = useState(false);
  const set = (patch: Partial<Settings>) => onChange({ ...s, ...patch });
  const nudge = (ms: number) => set({ latencyMs: Math.max(-100, Math.min(400, s.latencyMs + ms)) });

  return (
    <Screen title="Ajustes">
      <Group title="Microfone">
        <Row title="Atraso do microfone" hint={`${s.calibrated ? 'Medido na calibração.' : 'Ainda não calibrado.'} Usado no Play-along para julgar o tempo.`}>
          <span class="stepper">
            <IconButton label="Diminuir 10 ms" onClick={() => nudge(-10)}><MinusGlyph /></IconButton>
            <b>{s.latencyMs} ms</b>
            <IconButton label="Aumentar 10 ms" onClick={() => nudge(10)}><PlusGlyph /></IconButton>
          </span>
        </Row>
        <Button primary wide onClick={onCalibrate}>Calibrar com o violão</Button>
      </Group>

      <Group title="Tela">
        <Row as="label" title="Letras grandes na tab" hint="Notas, números e contagem maiores; cabem menos compassos.">
          <input type="checkbox" class="switch" checked={s.bigText} onChange={(e) => set({ bigText: e.currentTarget.checked })} />
        </Row>
      </Group>

      <Group title="Som">
        <Row as="label" title="Clique durante a música" hint="No Ouvir e no Play-along. A contagem inicial sempre tem clique.">
          <input type="checkbox" class="switch" checked={s.metronome} onChange={(e) => set({ metronome: e.currentTarget.checked })} />
        </Row>
        <Row stack title="Divisão do clique" hint="Cliques mais fracos entre os tempos. Em 6/8, marca as seis colcheias.">
          <Segmented label="Divisão do clique" value={s.subdivision} options={CLICKS} onChange={(subdivision) => set({ subdivision })} />
        </Row>
        <Row as="label" title="Volume do clique" hint={s.clickVolume === 0 ? 'Mudo' : `${Math.round(s.clickVolume * 100)}%`}>
          <input type="range" min={0} max={1} step={0.1} value={s.clickVolume} onInput={(e) => set({ clickVolume: Number(e.currentTarget.value) })} />
        </Row>
        <Row as="label" title="Volume do violão" hint={`No Ouvir. ${Math.round(s.guitarVolume * 100)}%`}>
          <input type="range" min={0} max={1} step={0.1} value={s.guitarVolume} onInput={(e) => set({ guitarVolume: Number(e.currentTarget.value) })} />
        </Row>
        <Row stack title="Contagem antes de começar" hint="Também ao pular, depois de uma pausa e a cada volta do trecho A–B no Play-along.">
          <Segmented label="Contagem" value={s.countInBars} options={BARS} onChange={(countInBars) => set({ countInBars })} />
        </Row>
      </Group>

      <Backup onRestored={onRestored} />

      <Group title="Progresso">
        <Button
          wide
          disabled={cleared}
          onClick={() => {
            if (!confirm('Apagar as estrelas, os recordes e o histórico de prática? Não dá para desfazer.')) return;
            void clearProgress().then(() => setCleared(true));
          }}
        >
          {cleared ? 'Progresso apagado' : 'Apagar progresso'}
        </Button>
      </Group>

      <div class="keys">
        <Group title="Teclado, durante a prática">
          <dl class="card">
            {KEYS.map(([k, what]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </Group>
      </div>

      <p class="note center">Tudo fica só neste aparelho. Versão {__BUILD_ID__}</p>
    </Screen>
  );
}
