import { useEffect, useState } from 'preact/hooks';
import type { Mode } from '../engine';
import { catalog } from '../music';
import { allProgress, dayKey, lastPlayed, practiceDays, streak, type Day, type LastPlayed, type SongProgress } from '../storage';
import { Button, FretGlyph, MetronomeGlyph, PathGlyph, PlayGlyph, SpeakerGlyph, Stars, Tag, TunerGlyph } from './kit';
import { Cover } from './menu/Cover';
import { HeroArt } from './menu/HeroArt';
import { Brand } from './menu/Nav';
import { SHELVES } from './menu/shelves';
import { nearestSpeed } from './speeds';
import { spent } from './tools/ProgressPage';
import { useTrail } from './trail/useTrail';

interface Props {
  /** Same mode and speed as last time. */
  onContinue: (id: string, mode: Mode, speed: number) => void;
  /** Open Músicas, optionally on one shelf. */
  onLibrary: (shelf?: string) => void;
  onTrail: () => void;
  onStage: (key: string) => void;
  /** The app plays a song. */
  onListen: (id: string) => void;
  onTuner: () => void;
  onMetronome: () => void;
  onChords: () => void;
  onProgress: () => void;
}

const MODE_NAME: Record<Mode, string> = { wait: 'Espera', play: 'Play-along' };

/** Início: hero with "Continuar" (or the three first steps), quick actions, place on the trail, shelves carousel. */
export function Home({ onContinue, onLibrary, onTrail, onStage, onListen, onTuner, onMetronome, onChords, onProgress }: Props) {
  const [last, setLast] = useState<LastPlayed | null>(null);
  const [progress, setProgress] = useState<Record<string, SongProgress>>({});
  const [days, setDays] = useState<Record<string, Day>>({});
  useEffect(() => {
    void lastPlayed().then((l) => setLast(l ?? null));
    void allProgress().then(setProgress);
    void practiceDays().then(setDays);
  }, []);

  const entry = last ? catalog.find((e) => e.id === last.id) : undefined;
  const shelf = entry ? SHELVES.find((s) => s.has(entry)) : undefined;
  const trail = useTrail();
  const now = trail?.stages[trail.current];
  const row = streak(days);
  const speed = nearestSpeed(last?.speed ?? 1);
  const best = last ? progress[last.id]?.[last.mode] : undefined;

  return (
    <main class="screen home">
      <section class="hero">
        <HeroArt />
        <Brand />
        {last ? (
          <div class="hero-text">
            <span class="eyebrow">Continuar · {shelf?.title ?? 'Importada'}</span>
            <h1>{last.title}</h1>
            <p>
              {MODE_NAME[last.mode]} a {Math.round(speed * 100)}% · {best ? `melhor ${Math.round(best.accuracy * 100)}% a ${Math.round(best.speed * 100)}%` : 'ainda sem resultado'}
            </p>
            <div class="hero-actions">
              <Button primary onClick={() => onContinue(last.id, last.mode, speed)}>
                <PlayGlyph />
                Continuar
              </Button>
              <div class="tags">
                {best && <Tag><Stars n={best.stars} /></Tag>}
                {entry && <Tag>Nível {entry.level}</Tag>}
              </div>
            </div>
          </div>
        ) : (
          <div class="hero-text">
            <span class="eyebrow">Prática com o microfone</span>
            <h1>Toque junto com a tab</h1>
            <p>O app escuta o violão e só avança quando você acerta. Comece por aqui:</p>
            <ol class="first-steps">
              <li><Button onClick={onTuner}><TunerGlyph />1. Afinar</Button></li>
              <li><Button onClick={() => onListen('brilha-brilha-estrelinha')}><SpeakerGlyph />2. Ouvir um exemplo</Button></li>
              <li><Button primary onClick={() => onStage('tab')}><PlayGlyph />3. Tocar a primeira peça</Button></li>
            </ol>
          </div>
        )}
      </section>

      <div class="quick">
        <button onClick={onTuner}>
          <TunerGlyph />
          Afinar
        </button>
        <button onClick={onMetronome}>
          <MetronomeGlyph />
          Metrônomo
        </button>
        <button onClick={onChords}>
          <FretGlyph />
          Acordes
        </button>
        <button onClick={onTrail}>
          <PathGlyph />
          Trilha
        </button>
      </div>

      {now && trail && (
        <button class="card trail-card" onClick={() => onStage(now.stage.key)}>
          <span class="eyebrow">Sua trilha · etapa {trail.current + 1} de {trail.stages.length}</span>
          <strong>{now.stage.title}</strong>
          <span>{now.stage.goal}</span>
          <span class="bar" aria-hidden="true">
            {trail.stages.map((s, i) => <i key={s.stage.key} class={s.complete ? 'done' : i === trail.current ? 'now' : ''} />)}
          </span>
        </button>
      )}

      <button class="card day-card" onClick={onProgress}>
        <strong>Evolução</strong>
        <span>Hoje {spent(days[dayKey(new Date())]?.seconds ?? 0)}{row > 0 && ` · ${row === 1 ? '1 dia seguido' : `${row} dias seguidos`}`}</span>
      </button>

      <div class="shelves">
        <div class="section">
          <h2>Estantes</h2>
          <button class="link" onClick={() => onLibrary('all')}>Ver tudo</button>
        </div>
        <div class="shelf-row">
          {SHELVES.map((s) => {
            const n = catalog.filter(s.has).length;
            return n ? (
              <button key={s.key} class="shelf" onClick={() => onLibrary(s.key)}>
                <Cover look={s.look} word={s.word} label={`${n} ${n === 1 ? 'música' : 'músicas'}`} />
                <strong>{s.title}</strong>
                <span>{s.blurb}</span>
              </button>
            ) : null;
          })}
        </div>
      </div>
    </main>
  );
}
