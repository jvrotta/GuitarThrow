import type { Session, View } from '../../engine';
import { BackGlyph, IconButton, Segmented } from '../kit';

const MODES = [
  { value: 'listen', text: 'Ouvir' },
  { value: 'wait', text: 'Espera' },
  { value: 'play', text: 'Play-along' },
] as const;

interface Props {
  title: string;
  mode: View;
  s: Session | null;
  /** One line under (or inside) the header: never over the tab. */
  line: { text: string; bad?: boolean; id?: number } | null;
  heard: { name: string; id: number } | null;
  onMode: (m: View) => void;
  onBack: () => void;
}

/** Top of the practice: back, title (where it fits), mode, streak and precision, and the message line. */
export function Hud({ title, mode, s, line, heard, onMode, onBack }: Props) {
  return (
    <header class="hud">
      <IconButton label="Voltar" onClick={onBack}>
        <BackGlyph />
      </IconButton>
      <h1>{title}</h1>
      <Segmented compact label="Modo" value={mode} options={MODES} onChange={onMode} />
      {mode !== 'listen' && (
        <>
          <span class="stat combo"><b>{s?.combo ?? 0}</b> seguidas</span>
          <span class="stat"><b>{s ? Math.round(s.accuracy * 100) : 100}%</b> precisão</span>
        </>
      )}
      <div class="hud-line" aria-live="polite">
        {line ? <span key={line.id} class={line.bad ? 'far' : ''}>{line.text}</span> : <span class="turn">Deite o celular para ver mais compassos</span>}
        {heard && <span key={heard.id} class="heard" aria-hidden="true">♪ {heard.name}</span>}
      </div>
    </header>
  );
}
