import type { Song, SongEvent } from './song';

const FINGERS = ['', 'indicador', 'médio', 'anelar', 'mínimo'];

/** An event in words, for who cannot see the tab: "compasso 2: 3ª corda, casa 2, dedo médio". */
export function describeEvent(song: Song, e: SongEvent): string {
  const bar = song.bars.filter((b) => b <= e.beat + 1e-6).length;
  const notes = [...e.notes]
    .sort((a, b) => b.string - a.string)
    .map((n) => `${n.string}ª corda ${n.fret ? `casa ${n.fret}` : 'solta'}${n.finger ? `, dedo ${FINGERS[n.finger]}` : ''}`);
  return `compasso ${bar}: ${e.chord ? `acorde ${e.chord}, ` : ''}${e.dead ? 'cordas abafadas' : notes.join('; ')}`;
}
