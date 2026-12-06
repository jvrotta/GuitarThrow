import { useEffect, useState } from 'preact/hooks';
import type { Mode } from '../engine';
import { catalog } from '../music';
import { allProgress, lastPlayed, type LastPlayed, type SongProgress } from '../storage';
import { Cover } from './menu/Cover';
import { FretGlyph, ImportGlyph, MicGlyph, PlayGlyph, SearchGlyph, TunerGlyph, WaveGlyph } from './menu/glyphs';
import { HeroArt } from './menu/HeroArt';
import { SHELVES } from './menu/shelves';
import { RoundBtn, Stars } from './menu/TabBar';

interface Props {
  onContinue: (id: string, mode: Mode) => void;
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
  const best = last ? progress[last.id]?.[last.mode] : undefined;

  return (
    <main class="home tabbed">
      <section class="hero">
        <HeroArt />
        <div class="hero-top">
          <div class="brand">
            <span class="mark"><WaveGlyph /></span>GuitarThrow
          </div>
          <RoundBtn label="Buscar música" onClick={() => onLibrary()}>
            <SearchGlyph />
          </RoundBtn>
        </div>
        {last ? (
          <div class="hero-text">
            <span class="eyebrow">Continuar · {shelf?.title ?? 'Importada'}</span>
            <h1>{last.title}</h1>
            <p class="sub">
              {MODE_NAME[last.mode]} · {best ? `melhor ${Math.round(best.accuracy * 100)}% a ${Math.round(best.speed * 100)}%` : 'ainda sem resultado'}
            </p>
            <div class="progress" role="img" aria-label={`Precisão ${best ? Math.round(best.accuracy * 100) : 0}%`}>
              <i style={{ width: `${best ? Math.round(best.accuracy * 100) : 0}%` }} />
            </div>
            <div class="hero-actions">
              <div class="chips">
                {best && (
                  <span class="pill sm">
                    <Stars n={best.stars} />
                  </span>
                )}
                {entry && <span class="pill sm">Nível {entry.level}</span>}
              </div>
              <button class="cta" onClick={() => onContinue(last.id, last.mode)}>
                <PlayGlyph />
                Continuar
              </button>
            </div>
          </div>
        ) : (
          <div class="hero-text">
            <span class="eyebrow">Prática com o microfone</span>
            <h1>Toque junto com a tab</h1>
            <p class="sub">O app escuta o violão e só avança quando você acerta.</p>
            <div class="hero-actions first">
              <button class="cta" onClick={() => onLibrary()}>
                <PlayGlyph />
                Escolher música
              </button>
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

      <div class="sec-head">
        <h3>Estantes</h3>
        <button class="link" onClick={() => onLibrary()}>Ver tudo</button>
      </div>
      <div class="hscroll">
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
    </main>
  );
}
