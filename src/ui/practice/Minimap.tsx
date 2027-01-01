import { useEffect, useRef, useState } from 'preact/hooks';
import type { EventStatus, Loop } from '../../engine';
import type { Song } from '../../music';

interface Props {
  song: Song;
  status: readonly EventStatus[];
  getPos: () => number;
  loop?: Loop | null;
  /** Drag, or a second tap on the same place → jump to that point (beats). */
  onSeek: (beat: number) => void;
}

const COLOR: Record<EventStatus, string> = { pending: 'var(--muted)', hit: 'var(--ok)', miss: 'var(--far)' };

/** Movement (px) that makes a touch a drag, and how close the second tap must be. */
const DRAG_PX = 8;
const NEAR_PX = 28;
/** How long the mark of the first tap waits for the second. */
const ARMED_MS = 3000;

/**
 * Whole-song strip: every note as a tick (colored by result) and the playhead. A stray touch must not lose the
 * place: one tap only marks a bar, a second one there (or a drag) jumps.
 */
export function Minimap({ song, status, getPos, loop, onSeek }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; moved: boolean } | null>(null);
  const [mark, setMark] = useState<number | null>(null);
  const live = useRef(getPos); // changing the mode changes the session it reads
  live.current = getPos;

  useEffect(() => {
    if (mark === null) return;
    const t = setTimeout(() => !touch.current && setMark(null), ARMED_MS);
    return () => clearTimeout(t);
  }, [mark]);

  const barOf = (beat: number) => Math.max(1, song.bars.filter((b) => b <= beat + 1e-6).length);

  useEffect(() => {
    let raf = 0;
    let bar = 0;
    const loop = () => {
      const pct = Math.max(0, Math.min(1, live.current() / song.length)) * 100;
      if (head.current) head.current.style.left = `${pct}%`;
      const now = barOf(live.current());
      if (now !== bar) {
        bar = now;
        box.current?.setAttribute('aria-valuenow', String(bar));
        box.current?.setAttribute('aria-valuetext', `compasso ${bar} de ${song.bars.length}`);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [song]);

  const beatAt = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * song.length;
  };

  return (
    <div
      ref={box}
      class="minimap"
      role="slider"
      aria-label="Posição na música"
      aria-valuemin={1}
      aria-valuemax={song.bars.length}
      tabIndex={0}
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        touch.current = { x: e.clientX, moved: false };
      }}
      onPointerMove={(e) => {
        const t = touch.current;
        if (!t || (!t.moved && Math.abs(e.clientX - t.x) < DRAG_PX)) return;
        t.moved = true;
        setMark(beatAt(e.clientX));
      }}
      onPointerUp={(e) => {
        const t = touch.current;
        touch.current = null;
        if (!t) return;
        const beat = beatAt(e.clientX);
        const width = box.current!.getBoundingClientRect().width;
        const again = mark !== null && (Math.abs(beat - mark) / song.length) * width < NEAR_PX;
        if (!t.moved && !again) return setMark(beat);
        setMark(null);
        onSeek(t.moved ? beat : mark!);
      }}
      onPointerCancel={() => {
        touch.current = null;
        setMark(null);
      }}
    >
      <svg viewBox={`0 0 ${song.length} 7`} preserveAspectRatio="none" aria-hidden="true">
        {loop && <rect x={loop.a} y={0} width={loop.b - loop.a} height={7} fill="var(--accent)" opacity={0.18} />}
        {song.bars.slice(1).map((b) => (
          <rect key={b} x={b} y={0} width={song.length / 400} height={7} fill="var(--line)" />
        ))}
        {song.events.flatMap((e, i) =>
          e.notes.map((n) => (
            <rect
              key={`${i}-${n.string}`}
              x={e.beat}
              y={n.string - 0.4}
              width={Math.max(e.dur * 0.8, song.length / 300)}
              height={0.8}
              fill={COLOR[status[i] ?? 'pending']}
              opacity={status[i] === 'pending' ? 0.6 : 1}
            />
          )),
        )}
      </svg>
      <div ref={head} class="minimap-head" />
      {mark !== null && (
        <>
          <div class="minimap-mark" style={{ left: `${(mark / song.length) * 100}%` }} />
          <span class="minimap-tip">{touch.current?.moved ? `Compasso ${barOf(mark)}` : `Toque de novo: compasso ${barOf(mark)}`}</span>
        </>
      )}
    </div>
  );
}
