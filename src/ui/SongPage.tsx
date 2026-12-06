import { useEffect, useState } from 'preact/hooks';
import type { Mode } from '../engine';
import { catalog, type Song } from '../music';
import { allProgress, deleteImported, lastPlayed, type SongProgress } from '../storage';
import { Cover, initials } from './menu/Cover';
import { BackGlyph, CheckGlyph, PlayGlyph, TrashGlyph, WaitGlyph, WaveGlyph } from './menu/glyphs';
import { bandOf, lookOf } from './menu/shelves';
import { RoundBtn, Stars } from './menu/TabBar';
import { openSong } from './openSong';

interface Props {
  id: string;
  onBack: () => void;
  onPlay: (id: string, mode: Mode, speed: number) => void;
}

const SPEEDS = [0.5, 0.75, 1];
const MODES: { mode: Mode; name: string; help: string; Icon: () => preact.JSX.Element }[] = [
  { mode: 'wait', name: 'Espera', help: 'Só avança quando você acerta', Icon: WaitGlyph },
  { mode: 'play', name: 'Play-along', help: 'No andamento, com metrônomo', Icon: WaveGlyph },
];

/** A song before practice: cover, facts, best result, mode and speed, Tocar. Imported songs can be deleted here. */
export function SongPage({ id, onBack, onPlay }: Props) {
  const [song, setSong] = useState<Song | null>(null);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<SongProgress>({});
  const [mode, setMode] = useState<Mode>('wait');
  const [speed, setSpeed] = useState(1);
  useEffect(() => {
    openSong(id)
      .then(setSong)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
    // Start on the mode last used for this song (else the one with a result).
    void Promise.all([allProgress(), lastPlayed()]).then(([all, last]) => {
      const p = all[id] ?? {};
      setProgress(p);
      if (last?.id === id) setMode(last.mode);
      else if (p.play && !p.wait) setMode('play');
    });
  }, [id]);

  const entry = catalog.find((e) => e.id === id);
  const best = progress[mode];
  const imported = id.startsWith('imp-');

  const remove = async () => {
    if (!song || !confirm(`Apagar “${song.title}” deste aparelho?`)) return;
    await deleteImported(id);
    onBack();
  };

  if (!song)
    return (
      <main class="song-page">
        <div class="d-top">
          <RoundBtn label="Voltar" onClick={onBack}>
            <BackGlyph />
          </RoundBtn>
        </div>
        <p class="empty">{error || 'Carregando…'}</p>
      </main>
    );

  return (
    <main class="song-page">
      <section class="d-hero">
        <Cover look={lookOf(song)} word={initials(song.title)} />
        <div class="d-top">
          <RoundBtn label="Voltar" onClick={onBack}>
            <BackGlyph />
          </RoundBtn>
          {imported && (
            <RoundBtn label="Apagar do aparelho" onClick={() => void remove()}>
              <TrashGlyph />
            </RoundBtn>
          )}
        </div>
        <div class="d-title">
          <span class="pill sm on">{entry ? `Nível ${entry.level} · ${bandOf(entry.level)}` : 'Importada'}</span>
          <h1>{song.title}</h1>
          <p>{song.source}</p>
        </div>
      </section>

      <div class="facts">
        <span class="pill sm">{song.tempo} bpm</span>
        <span class="pill sm">{song.timeSig.join('/')}</span>
        <span class="pill sm">{song.bars.length} compassos</span>
        <span class="pill sm">{song.events.length} notas</span>
        {song.events.some((e) => e.chord) && <span class="pill sm">Com cifra</span>}
      </div>

      <section class="glass card">
        <h3 class="card-title">Escolha o modo</h3>
        <div class="modes" role="radiogroup" aria-label="Modo">
          {MODES.map(({ mode: m, name, help, Icon }) => (
            <button key={m} class={`mode ${mode === m ? 'on' : ''}`} role="radio" aria-checked={mode === m} onClick={() => setMode(m)}>
              <span class="ico"><Icon /></span>
              {mode === m && <span class="check"><CheckGlyph /></span>}
              <b>{name}</b>
              <small>{help}</small>
            </button>
          ))}
        </div>
        <div class="speeds" role="group" aria-label="Velocidade">
          {SPEEDS.map((v) => (
            <button key={v} class={`pill ${speed === v ? 'on' : ''}`} onClick={() => setSpeed(v)}>
              {Math.round(v * 100)}%
            </button>
          ))}
        </div>
        <div class="d-foot">
          <div>
            <div class="lbl">MELHOR</div>
            <div class="val">
              {best ? `${Math.round(best.accuracy * 100)}%` : '—'}
              {best && <Stars n={best.stars} />}
            </div>
          </div>
          <button class="cta" onClick={() => onPlay(id, mode, speed)}>
            <PlayGlyph />
            Tocar
          </button>
        </div>
      </section>
      <p class="fine">
        {mode === 'wait'
          ? 'O microfone escuta o violão. Afine antes de começar; a tab espera cada nota.'
          : 'O microfone escuta o violão. Calibre em Ajustes para o tempo ser julgado com precisão.'}
      </p>
    </main>
  );
}
