import { hardBars, PlayAlongSession, starsFor, type HardBar, type Session, type View } from '../../engine';
import { Button, MicGlyph, Overlay, Pill, PlayGlyph, Stars } from '../kit';
import { stepSpeed } from '../speeds';
import type { PitchState } from '../usePitch';

/** Mic not listening: start it from this tap (iOS needs a gesture), or show the error. */
export function MicOverlay({ p, text }: { p: PitchState; text: string }) {
  if (p.status === 'starting')
    return (
      <Overlay>
        <p>Abrindo o microfone…</p>
      </Overlay>
    );
  return (
    <Overlay label="Microfone">
      <strong>{p.status === 'error' ? 'Sem microfone' : 'Microfone desligado'}</strong>
      <p class={p.status === 'error' ? 'error' : 'muted'}>{p.status === 'error' ? p.error : text}</p>
      <div class="actions">
        <Button primary onClick={() => p.start()}>
          <MicGlyph />
          Ligar microfone
        </Button>
      </div>
    </Overlay>
  );
}

/** Ouvir with the sound closed: after a reload, a call, or the app in the background. */
export function SoundOverlay({ onStart }: { onStart: () => void }) {
  return (
    <Overlay label="Ouvir">
      <strong>Ouvir a música</strong>
      <p class="muted">O app toca e mostra as batidas. O microfone fica desligado.</p>
      <div class="actions">
        <Button primary onClick={onStart}>
          <PlayGlyph />
          Tocar o som
        </Button>
      </div>
    </Overlay>
  );
}

/** The app finished playing: now it is the player's turn. */
export function ListenEnd({ onAgain, onPractice }: { onAgain: () => void; onPractice: () => void }) {
  return (
    <Overlay label="Fim da música">
      <strong>Agora é a sua vez</strong>
      <div class="actions">
        <Button primary onClick={onPractice}>
          <MicGlyph />
          Praticar no Espera
        </Button>
        <Button onClick={onAgain}>Ouvir de novo</Button>
      </div>
    </Overlay>
  );
}

export function PausedOverlay({ onResume, onRestart }: { onResume: () => void; onRestart: () => void }) {
  return (
    <Overlay label="Pausado" onClose={onResume}>
      <strong>Pausado</strong>
      <div class="actions">
        <Button primary onClick={onResume}>Continuar</Button>
        <Button onClick={onRestart}>Recomeçar</Button>
      </div>
    </Overlay>
  );
}

interface SummaryProps {
  session: Session;
  speed: number;
  /** Saved best: null while saving, or when the run was not a full one; `improved` = this run is the new best. */
  record: { improved: boolean; first: boolean } | null;
  onRepeat: () => void;
  /** Practice one bar alone. */
  onTrain: (b: HardBar) => void;
  onSpeed: (v: number) => void;
  onBack: () => void;
}

const MODE_NAME: Record<View, string> = { listen: 'Ouvir', wait: 'Espera', play: 'Play-along' };

/** End of song: precision, stars, best streak (Play-along: Perfeito/Bom/errou); repeat, change speed or leave. */
export function Summary({ session, speed, record, onRepeat, onTrain, onSpeed, onBack }: SummaryProps) {
  const acc = session.accuracy;
  const slower = stepSpeed(speed, -1);
  const faster = stepSpeed(speed, 1);
  const t = session instanceof PlayAlongSession ? session.timing : null;
  const count = (k: string) => t?.filter((x) => x === k).length ?? 0;
  const hard = hardBars(session);
  const misses = session.status.filter((x) => x === 'miss').length;
  return (
    <Overlay label="Resumo">
      <Stars n={starsFor(acc)} big />
      <strong class="sum-acc">{Math.round(acc * 100)}%</strong>
      {record?.improved && <span class="ok">{record.first ? 'Primeiro resultado salvo' : 'Novo recorde!'}</span>}
      {!session.full && <span class="muted">Você tocou um trecho. Para valer recorde, toque do começo ao fim.</span>}
      <span class="muted">
        {t ? `${count('perfect')} perfeitas · ${count('good')} boas · ${misses} erradas` : `precisão · melhor sequência ${session.bestCombo}`}
        {' · '}
        {MODE_NAME[session.mode]} a {Math.round(session.runSpeed * 100)}%
      </span>
      {hard.length > 0 && (
        <div class="hard">
          <span class="eyebrow">Treinar o mais difícil</span>
          <div class="actions">
            {hard.map((b) => <Pill key={b.number} label={`Repetir o compasso ${b.number}, devagar`} onClick={() => onTrain(b)}>Compasso {b.number}</Pill>)}
          </div>
        </div>
      )}
      <div class="actions">
        <Button primary onClick={onRepeat}>Repetir</Button>
        {slower !== null && <Button onClick={() => onSpeed(slower)}>Mais lento</Button>}
        {faster !== null && <Button onClick={() => onSpeed(faster)}>Mais rápido</Button>}
        <Button onClick={onBack}>Voltar</Button>
      </div>
    </Overlay>
  );
}
