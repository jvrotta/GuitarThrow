import { useEffect, useState } from 'preact/hooks';
import { catalog, type CatalogEntry, type Song } from '../music';
import { allProgress, listImported, type SongProgress } from '../storage';
import { IconButton, Pill, PlusGlyph, Screen, SearchGlyph } from './kit';
import { BANDS, fold, SHELVES } from './menu/shelves';
import { SongRow } from './SongRow';

interface Props {
  onOpen: (id: string) => void;
  onImport: () => void;
}

interface Row {
  id: string;
  title: string;
  level: number;
  item: CatalogEntry | Song;
}

const entryRow = (e: CatalogEntry): Row => ({ id: e.id, title: e.title, level: e.level, item: e });
const songRow = (s: Song): Row => ({ id: s.id, title: s.title, level: 0, item: s });

/** Filters survive leaving Músicas (song page and back), until a shelf is opened from elsewhere. */
const remembered = { shelf: 'all', band: null as number | null, query: '' };

/** Makes Músicas open on a shelf (`SHELVES[].key`, 'imported' or 'all') with no other filter. */
export const openShelf = (shelf: string) => void Object.assign(remembered, { shelf, band: null, query: '' });

/** Músicas: search, shelf pills, level tiles (counts) and the list with covers, best stars and level. */
export function Library({ onOpen, onImport }: Props) {
  const [progress, setProgress] = useState<Record<string, SongProgress>>({});
  const [imported, setImported] = useState<Song[]>([]);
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
    <Screen
      title="Músicas"
      wide
      class="library"
      actions={
        <IconButton label="Importar tab" onClick={onImport}>
          <PlusGlyph />
        </IconButton>
      }
    >
      <div class="lib-tools">
        <label class="search">
          <SearchGlyph />
          <input type="search" placeholder="Buscar pelo nome" value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
        </label>
        <div class="filters" role="group" aria-label="Estante">
          <Pill on={shelf === 'all'} onClick={() => pick('all')}>Todas</Pill>
          {shelves.map((s) => (
            <Pill key={s.key} on={shelf === s.key} onClick={() => pick(s.key)}>{s.title}</Pill>
          ))}
          {imported.length > 0 && <Pill on={shelf === 'imported'} onClick={() => pick('imported')}>Importadas</Pill>}
        </div>
      </div>

      {leveled.length > 0 && (
        <div class="levels" role="group" aria-label="Nível">
          {BANDS.map((b, i) => {
            const n = leveled.filter((r) => b.has(r.level)).length;
            return (
              <button key={b.title} class={`lvl ${band === i ? 'on' : ''}`} disabled={!n} aria-pressed={band === i} onClick={() => setBand(band === i ? null : i)}>
                <b>{n}</b>
                <span>{b.title}</span>
              </button>
            );
          })}
        </div>
      )}

      {rows.length ? (
        <div class="list">
          {rows.map((r) => <SongRow key={r.id} item={r.item} progress={progress[r.id]} onOpen={onOpen} />)}
        </div>
      ) : (
        <p class="note center">{shelf === 'imported' ? 'Nenhuma tab importada.' : 'Nenhuma música encontrada.'}</p>
      )}

      {(shelf === 'imported' || shelf === 'all') && (
        <button class="add-row" onClick={onImport}>
          <strong>Importar uma tab</strong>
          <span>Cole uma tab em texto ou abra um arquivo Guitar Pro / MusicXML</span>
        </button>
      )}
    </Screen>
  );
}
