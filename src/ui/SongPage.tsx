import { useEffect, useState } from 'preact/hooks';
import type { Mode, View } from '../engine';
import { catalog, tempoLabel, type Song } from '../music';
import { allProgress, deleteImported, lastPlayed, type SongProgress } from '../storage';
import { BackGlyph, Button, Card, CheckGlyph, IconButton, PlayGlyph, Screen, Segmented, SpeakerGlyph, Stars, Tag, TrashGlyph, WaitGlyph, WaveGlyph } from './kit';
import { Cover, initials } from './menu/Cover';
import { bandOf, lookOf } from './menu/shelves';
import { openSong } from './openSong';
import { nearestSpeed, SPEEDS } from './speeds';

interface Props {
  id: string;
  onBack: () => void;
  onPlay: (id: string, mode: View, speed: number) => void;
}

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
    // Start on the mode and speed last used for this song (else the mode with a result).
    void Promise.all([allProgress(), lastPlayed()]).then(([all, last]) => {
      const p = all[id] ?? {};
      setProgress(p);
      if (last?.id === id) {
        setMode(last.mode);
        setSpeed(nearestSpeed(last.speed ?? 1));
      } else if (p.play && !p.wait) setMode('play');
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
      <Screen title="Música" onBack={onBack}>
        <p class="note">{error || 'Carregando…'}</p>
      </Screen>
    );

  return (
    <main class="screen pushed song-page">
      <section class="d-hero">
        <Cover look={lookOf(song)} word={initials(song.title)} skill={song.skill} />
        <div class="d-top">
          <IconButton label="Voltar" onClick={onBack}>
            <BackGlyph />
          </IconButton>
          {imported && (
            <IconButton label="Apagar do aparelho" onClick={() => void remove()}>
              <TrashGlyph />
            </IconButton>
          )}
        </div>
        <div class="d-title">
          <span class="eyebrow">{entry ? `Nível ${entry.level} · ${bandOf(entry.level)}` : 'Importada'}</span>
          <h1>{song.title}</h1>
          <p>{song.source}</p>
        </div>
      </section>

      <div class="d-body">
        {song.trains && (
          <div class="trains">
            <span class="eyebrow">O que você treina aqui</span>
            <p>{song.trains}</p>
          </div>
        )}
        <div class="tags">
          <Tag>{tempoLabel(song)}</Tag>
          <Tag>{song.timeSig.join('/')}</Tag>
          <Tag>{song.bars.length} compassos</Tag>
          <Tag>{song.events.length} notas</Tag>
          {song.events.some((e) => e.chord) && <Tag>Com cifra</Tag>}
        </div>

        <Card class="choices">
          <h2>Modo</h2>
          <div class="modes" role="group" aria-label="Modo">
            {MODES.map(({ mode: m, name, help, Icon }) => (
              <button key={m} class={`mode ${mode === m ? 'on' : ''}`} aria-pressed={mode === m} onClick={() => setMode(m)}>
                <span class="ico"><Icon /></span>
                {mode === m && <span class="check"><CheckGlyph /></span>}
                <b>{name}</b>
                <small>{help}</small>
              </button>
            ))}
          </div>
          <h2>Velocidade</h2>
          <Segmented dense label="Velocidade" value={speed} options={SPEEDS} onChange={setSpeed} />
        </Card>
        <p class="note">
          {mode === 'wait'
            ? 'O microfone escuta o violão. Afine antes de começar; a tab espera cada nota.'
            : 'O microfone escuta o violão. Calibre em Ajustes para o tempo ser julgado com precisão.'}
        </p>

        <div class="play-bar">
          <div>
            <span class="eyebrow">Melhor</span>
            <div class="val">
              {best ? `${Math.round(best.accuracy * 100)}%` : '—'}
              {best && <Stars n={best.stars} />}
            </div>
          </div>
          <div class="actions">
            <Button onClick={() => onPlay(id, 'listen', speed)}>
              <SpeakerGlyph />
              Ouvir
            </Button>
            <Button primary onClick={() => onPlay(id, mode, speed)}>
              <PlayGlyph />
              Tocar
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
