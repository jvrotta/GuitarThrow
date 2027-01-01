import { useEffect, useRef, useState } from 'preact/hooks';
import { Guitar } from '../../audio';
import { catalog, CHORD_BOOK, STANDARD_TUNING, type BookChord } from '../../music';
import { ChordDiagram, spoken } from '../ChordDiagram';
import { Button, Card, Screen, SpeakerGlyph } from '../kit';
import { SongRow } from '../SongRow';
import type { SoundState } from '../useSound';

interface Props {
  sound: SoundState;
  volume: number;
  onBack: () => void;
  onOpen: (id: string) => void;
}

/** Seconds between strings when the chord is played one by one, before the strum. */
const STEP = 0.32;

/** The open chords: shape, sound, and the pieces that use each one. */
export function ChordsPage({ sound, volume, onBack, onOpen }: Props) {
  const [chord, setChord] = useState<BookChord>(CHORD_BOOK[0]!);
  const guitar = useRef<{ ctx: AudioContext; g: Guitar } | null>(null);
  /** Asked for before the sound was open. */
  const wanted = useRef<BookChord | null>(null);

  const play = (c: BookChord, ctx: AudioContext) => {
    if (guitar.current?.ctx !== ctx) guitar.current = { ctx, g: new Guitar(ctx) };
    const { g } = guitar.current;
    g.volume = volume;
    g.silence();
    const notes = c.frets.flatMap((f, i) => (f === null ? [] : [{ string: 6 - i, midi: STANDARD_TUNING[i]! + f }]));
    const at = ctx.currentTime + 0.05;
    notes.forEach((n, i) => g.strike(at + i * STEP, { notes: [n], hold: 3, stroke: 'down' }));
    g.strike(at + notes.length * STEP + 0.3, { notes, hold: 3, stroke: 'down' });
  };
  useEffect(() => {
    if (sound.ctx && wanted.current) play(wanted.current, sound.ctx);
    wanted.current = null;
  }, [sound.ctx]);
  const hear = () => {
    if (sound.ctx) return play(chord, sound.ctx);
    wanted.current = chord;
    sound.start();
  };

  const songs = catalog.filter((e) => e.chords?.includes(chord.name)).sort((a, b) => a.level - b.level);
  return (
    <Screen title="Acordes" onBack={onBack}>
      <div class="chord-names" role="group" aria-label="Acorde">
        {CHORD_BOOK.map((c) => (
          <button key={c.name} class={`pill ${c === chord ? 'on' : ''}`} aria-pressed={c === chord} aria-label={c.title} onClick={() => setChord(c)}>
            {c.name}
          </button>
        ))}
      </div>
      <Card class="chord-card chord-big now">
        <div role="img" aria-label={`${chord.title}. Da corda mais grave à mais aguda: ${spoken(chord)}`}>
          <ChordDiagram shape={chord} />
        </div>
        <div class="chord-info">
          <b>{chord.name}</b>
          <span>{chord.title}</span>
          <small>1 indicador · 2 médio<br />3 anelar · 4 mínimo</small>
          <Button onClick={hear}>
            <SpeakerGlyph />
            Ouvir
          </Button>
        </div>
      </Card>
      {songs.length > 0 && (
        <div class="list one">
          <h2 class="eyebrow">Peças com {chord.name}</h2>
          {songs.slice(0, 5).map((e) => <SongRow key={e.id} item={e} onOpen={onOpen} />)}
        </div>
      )}
    </Screen>
  );
}
