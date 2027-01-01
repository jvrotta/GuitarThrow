import { useEffect, useState } from 'preact/hooks';
import type { Mode } from '../engine';
import { catalog } from '../music';
import { allProgress, lastPlayed, type LastPlayed, type SongProgress } from '../storage';
import { Button, FretGlyph, ImportGlyph, MicGlyph, PlayGlyph, Stars, Tag, TunerGlyph } from './kit';
import { Cover } from './menu/Cover';
import { HeroArt } from './menu/HeroArt';
import { Brand } from './menu/Nav';
import { SHELVES } from './menu/shelves';
import { nearestSpeed } from './speeds';

interface Props {
  /** Same mode and speed as last time. */
  onContinue: (id: string, mode: Mode, speed: number) => void;
  /** Open Músicas, optionally on one shelf. */
  onLibrary: (shelf?: string) => void;
  onTuner: () => void;
  onCalibrate: () => void;
  onImport: () => void;
}

const MODE_NAME: Record<Mode, string> = { wait: 'Espera', play: 'Play-along' };

/** Início: hero with "Continuar" (or a first-time welcome), quick actions, shelves carousel. */
export function Home({ onContinue, onLibrary, onTuner, onCalibrate, onImport }: Props) {
  const [last, setLast] = useState<LastPlayed | null>(null);
  const [progress, setProgress] = useState<Record<string, SongProgress>>({});
  useEffect(() => {
    void lastPlayed().then((l) => setLast(l ?? null));
    void allProgress().then(setProgress);
  }, []);

  const entry = last ? catalog.find((e) => e.id === last.id) : undefined;
  const shelf = entry ? SHELVES.find((s) => s.has(entry)) : undefined;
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
            <p>O app escuta o violão e só avança quando você acerta.</p>
            <div class="hero-actions">
              <Button primary onClick={() => onLibrary()}>
                <PlayGlyph />
                Escolher música
              </Button>
            </div>
          </div>
        )}
      </section>

      <div class="quick">
        <button onClick={onTuner}>
          <TunerGlyph />
          Afinar
        </button>
        <button onClick={onCalibrate}>
          <MicGlyph />
          Calibrar
        </button>
        <button onClick={onImport}>
          <ImportGlyph />
          Importar
        </button>
        <button onClick={() => onLibrary('exercise')}>
          <FretGlyph />
          Exercícios
        </button>
      </div>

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
