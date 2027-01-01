import type { Session } from '../../engine';
import type { Song } from '../../music';
import type { Settings } from '../../storage';
import { IconButton, OptionsGlyph, PauseGlyph, Pill, PlayGlyph, Row, Segmented, Sheet } from '../kit';
import { CLICKS } from '../SettingsPage';
import { SPEEDS } from '../speeds';
import { Minimap } from './Minimap';
import type { LoopStep } from './useTransport';

const FINGERS = ['Indicador', 'Médio', 'Anelar', 'Mínimo'];

interface Props {
  song: Song;
  s: Session;
  paused: boolean;
  speed: number;
  loopStep: LoopStep;
  /** Set while the player is stuck on a note: offers to skip it. */
  onSkip?: () => void;
  onPause: () => void;
  onSeek: (beat: number) => void;
  onSpeed: (v: number) => void;
  onLoop: () => void;
  onOptions: () => void;
}

const LOOP_LABEL: Record<LoopStep, string> = { off: 'Repetir A–B', a: 'Marcar fim B', on: 'Sair do A–B' };
const LOOP_HELP: Record<LoopStep, string> = {
  off: 'Repetir um trecho: marca o início no compasso atual',
  a: 'Marca o fim do trecho no compasso atual',
  on: 'Parar de repetir o trecho',
};

/** Bottom bar: pause, whole-song minimap, A–B loop, options; on a computer the speed is in the bar too. */
export function Controls({ song, s, paused, speed, loopStep, onSkip, onPause, onSeek, onSpeed, onLoop, onOptions }: Props) {
  return (
    <footer class="controls">
      <IconButton label={paused ? 'Continuar' : 'Pausar'} onClick={onPause}>
        {paused ? <PlayGlyph /> : <PauseGlyph />}
      </IconButton>
      <Minimap song={song} status={[...s.status]} getPos={() => Math.max(s.start, s.position)} loop={s.loop} onSeek={onSeek} />
      {onSkip && <Pill on label="Pular esta nota" onClick={onSkip}>Pular</Pill>}
      <Pill on={loopStep !== 'off'} label={LOOP_HELP[loopStep]} onClick={onLoop}>{LOOP_LABEL[loopStep]}</Pill>
      <span class="bar-speed">
        <Segmented compact dense label="Velocidade" value={speed} options={SPEEDS} onChange={onSpeed} />
      </span>
      <IconButton label="Opções" onClick={onOptions}>
        <OptionsGlyph />
      </IconButton>
    </footer>
  );
}

interface OptionsProps {
  /** Progressive training of the A–B loop. */
  training: boolean;
  onTraining: (on: boolean) => void;
  speed: number;
  onSpeed: (v: number) => void;
  settings: Settings;
  onSettings: (s: Settings) => void;
  onRestart: () => void;
  onClose: () => void;
}

/** What is set now and then, out of the way of the tab. */
export function Options({ training, onTraining, speed, onSpeed, settings, onSettings, onRestart, onClose }: OptionsProps) {
  return (
    <Sheet title="Opções" onClose={onClose}>
      <Row stack title="Velocidade">
        <Segmented dense label="Velocidade" value={speed} options={SPEEDS} onChange={onSpeed} />
      </Row>
      <Row as="label" title="Treino progressivo" hint="No trecho A–B: duas voltas limpas sobem a velocidade, duas ruins baixam.">
        <input type="checkbox" class="switch" checked={training} onChange={(e) => onTraining(e.currentTarget.checked)} />
      </Row>
      <Row as="label" title="Clique durante a música" hint="No Ouvir e no Play-along.">
        <input type="checkbox" class="switch" checked={settings.metronome} onChange={(e) => onSettings({ ...settings, metronome: e.currentTarget.checked })} />
      </Row>
      <Row stack title="Divisão do clique">
        <Segmented label="Divisão do clique" value={settings.subdivision} options={CLICKS} onChange={(subdivision) => onSettings({ ...settings, subdivision })} />
      </Row>
      <Row as="label" title="Volume do violão" hint="No Ouvir.">
        <input type="range" min={0} max={1} step={0.1} value={settings.guitarVolume} onInput={(e) => onSettings({ ...settings, guitarVolume: Number(e.currentTarget.value) })} />
      </Row>
      <Row as="label" title="Letras grandes">
        <input type="checkbox" class="switch" checked={settings.bigText} onChange={(e) => onSettings({ ...settings, bigText: e.currentTarget.checked })} />
      </Row>
      <Row stack title="Setas" hint="↓ batida para o chão, ↑ para cima; a maior é acentuada. O app mostra o sentido, mas não dá nota para ele." />
      <Row stack title="Mão direita" hint="Nas peças dedilhadas: p polegar, i indicador, m médio, a anelar." />
      <Row stack title="Cores dos dedos da mão esquerda">
        <span class="legend">
          {FINGERS.map((name, k) => (
            <span key={name}>
              <i style={{ background: `var(--finger-${k + 1})` }}>{k + 1}</i>
              {name}
            </span>
          ))}
        </span>
      </Row>
      <button class="btn wide" onClick={onRestart}>Recomeçar a música</button>
    </Sheet>
  );
}
