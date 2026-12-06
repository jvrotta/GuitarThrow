import { useEffect, useState } from 'preact/hooks';
import { catalog, type CatalogEntry, type Song } from '../music';
import { allProgress, listImported, type SongProgress } from '../storage';
import { Cover, initials } from './menu/Cover';
import { PlusGlyph, SearchGlyph } from './menu/glyphs';
import { BANDS, bestStars, fold, lookOf, SHELVES } from './menu/shelves';
import { RoundBtn, Stars } from './menu/TabBar';

interface Props {
  /** Shelf to open on (`SHELVES[].key` or 'imported'); none = all. */
  shelf?: string;
  onOpen: (id: string) => void;
  onImport: () => void;
}

interface Row {
  id: string;
  title: string;
  meta: string;
  level: number;
  item: CatalogEntry | Song;
}

const entryRow = (e: CatalogEntry): Row => ({ id: e.id, title: e.title, meta: `${e.tempo} bpm · ${e.bars} compassos`, level: e.level, item: e });
const songRow = (s: Song): Row => ({ id: s.id, title: s.title, meta: `${s.tempo} bpm · ${s.bars.length} compassos`, level: 0, item: s });

/** Filters survive leaving Músicas (song page and back), until Início opens a shelf. */
const remembered = { shelf: 'all', band: null as number | null, query: '' };

/** Músicas: search, shelf pills, level tiles (counts) and the list with covers, best stars and level. */
export function Library({ shelf: initial, onOpen, onImport }: Props) {
  const [progress, setProgress] = useState<Record<string, SongProgress>>({});
  const [imported, setImported] = useState<Song[]>([]);
  if (initial) Object.assign(remembered, { shelf: initial, band: null, query: '' });
  const [shelf, setShelf] = useState(remembered.shelf);
  const [band, setBand] = useState(remembered.band);
  const [query, setQuery] = useState(remembered.query);
  Object.assign(remembered, { shelf, band, query });
  useEffect(() => {
    void allProgress().then(setProgress);
    void listImported().then(setImported);
  }, []);

  const shelves = SHELVES.filter((s) => catalog.some(s.has));
  const inShelf: Row[] =
    shelf === 'imported'
      ? imported.map(songRow)
      : shelf === 'all'
        ? [...catalog.map(entryRow), ...imported.map(songRow)]
        : catalog.filter((e) => shelves.find((s) => s.key === shelf)?.has(e)).map(entryRow);
  const q = fold(query.trim());
  const found = q ? inShelf.filter((r) => fold(r.title).includes(q)) : inShelf;
  const leveled = found.filter((r) => r.level > 0);
  const rows = band === null ? found : leveled.filter((r) => BANDS[band]!.has(r.level));

  const pick = (key: string) => {
    setShelf(key);
    setBand(null);
  };

  return (
    <main class="library tabbed">
      <header class="lib-head">
        <h1>Músicas</h1>
        <RoundBtn label="Importar tab" class="solid" onClick={onImport}>
          <PlusGlyph />
        </RoundBtn>
      </header>

      <label class="search">
        <SearchGlyph />
        <input type="search" placeholder="Buscar pelo nome" value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
      </label>

      <div class="filters" role="group" aria-label="Estante">
        <button class={`pill ${shelf === 'all' ? 'on' : ''}`} onClick={() => pick('all')}>Todas</button>
        {shelves.map((s) => (
          <button key={s.key} class={`pill ${shelf === s.key ? 'on' : ''}`} onClick={() => pick(s.key)}>
            {s.title}
          </button>
        ))}
        {imported.length > 0 && (
          <button class={`pill ${shelf === 'imported' ? 'on' : ''}`} onClick={() => pick('imported')}>Importadas</button>
        )}
      </div>

      {leveled.length > 0 && (
        <div class="levels" role="group" aria-label="Nível">
          {BANDS.map((b, i) => {
            const n = leveled.filter((r) => b.has(r.level)).length;
            return (
              <button key={b.title} class={`lvl ${band === i ? 'on' : ''}`} disabled={!n} aria-pressed={band === i} onClick={() => setBand(band === i ? null : i)}>
                <span class="n">{n}</span>
                <span class="t">{b.title}</span>
              </button>
            );
          })}
        </div>
      )}

      {rows.length ? (
        <div class="glass list">
          {rows.map((r) => {
            const stars = bestStars(progress[r.id]);
            return (
              <button key={r.id} class="song-row" onClick={() => onOpen(r.id)}>
                <Cover look={lookOf(r.item)} word={initials(r.title)} seed={r.id} />
                <span class="meta">
                  <strong>{r.title}</strong>
                  <span>{r.meta}</span>
                </span>
                <span class="right">
                  {stars !== null && <Stars n={stars} />}
                  {r.level > 0 && (
                    <span class="dots" aria-label={`nível ${r.level}`}>
                      {[1, 2, 3, 4, 5].map((n) => <i key={n} class={n <= r.level ? 'on' : ''} />)}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <p class="empty">{shelf === 'imported' ? 'Nenhuma tab importada.' : 'Nenhuma música encontrada.'}</p>
      )}

      {(shelf === 'imported' || shelf === 'all') && (
        <button class="add-row" onClick={onImport}>
          <strong>Importar uma tab</strong>
          <span>Cole uma tab em texto ou abra um arquivo Guitar Pro / MusicXML</span>
        </button>
      )}
    </main>
  );
}
