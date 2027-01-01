import { tempoLabel, type CatalogEntry, type Song } from '../music';
import type { SongProgress } from '../storage';
import { Stars } from './kit';
import { Cover, initials } from './menu/Cover';
import { bestStars, lookOf } from './menu/shelves';

/** A song in a list: cover, title, best stars and level. */
export function SongRow({ item, progress, onOpen }: { item: CatalogEntry | Song; progress?: SongProgress; onOpen: (id: string) => void }) {
  const stars = bestStars(progress);
  const song = 'events' in item ? item : null;
  const level = song ? 0 : item.level;
  return (
    <button class="song-row" onClick={() => onOpen(item.id)}>
      <Cover look={lookOf(item)} word={initials(item.title)} skill={item.skill} seed={item.id} />
      <span class="meta">
        <strong>{item.title}</strong>
        <span>{song ? `${tempoLabel(song)} · ${song.bars.length}` : `${item.tempo} bpm · ${(item as CatalogEntry).bars}`} compassos</span>
      </span>
      <span class="right">
        {stars !== null && <Stars n={stars} />}
        {level > 0 && (
          <span class="dots" role="img" aria-label={`nível ${level}`}>
            {[1, 2, 3, 4, 5].map((n) => <i key={n} class={n <= level ? 'on' : ''} />)}
          </span>
        )}
      </span>
    </button>
  );
}
