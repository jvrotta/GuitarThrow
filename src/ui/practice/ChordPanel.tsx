import { useEffect, useMemo, useState } from 'preact/hooks';
import { chordShapes, firstEventAfter, type ChordShape, type Song } from '../../music';
import { ChordDiagram, spoken } from '../ChordDiagram';
import type { TabFrame } from '../tab/geometry';

/** The chord of now and the one to change to, so the next shape can be prepared. Empty for melodies. */
export function ChordPanel({ song, getFrame }: { song: Song; getFrame: () => TabFrame }) {
  const shapes = useMemo(() => chordShapes(song), [song]);
  const [at, setAt] = useState(0);

  useEffect(() => {
    if (shapes.length === 0) return;
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const f = getFrame();
      const event = f.waiting && f.target !== undefined ? f.target : firstEventAfter(song.events, f.pos);
      let k = 0;
      while (k + 1 < shapes.length && shapes[k + 1]!.from <= event) k++;
      setAt(k);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [shapes, getFrame]);

  if (shapes.length === 0) return null;
  const card = (shape: ChordShape | undefined, when: string) =>
    shape && (
      <div class={`chord-card ${when === 'Agora' ? 'now' : ''}`} role="img" aria-label={`${when}: ${shape.name || 'acorde'}. Da corda mais grave à mais aguda: ${spoken(shape)}`}>
        <span>
          <small>{when}</small>
          <b>{shape.name || 'Acorde'}</b>
        </span>
        <ChordDiagram shape={shape} />
      </div>
    );
  return (
    <aside class="chord-panel">
      {card(shapes[at], 'Agora')}
      {card(shapes[at + 1], 'Depois')}
    </aside>
  );
}
