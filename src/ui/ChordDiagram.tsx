import type { ChordShape } from '../music';

type Shape = Pick<ChordShape, 'frets' | 'fingers'>;

const GAP = 16;
const LEFT = 30;
const TOP = 20;
const FRETS = 4;

/** Chord on the neck, seen from the front: low E at the left, dots in the finger colors of the tab. */
export function ChordDiagram({ shape }: { shape: Shape }) {
  const used = shape.frets.filter((f): f is number => !!f);
  const base = Math.max(0, ...used) <= FRETS ? 1 : Math.min(...used);
  const x = (s: number) => LEFT + s * GAP;
  const right = x(5);
  const bottom = TOP + FRETS * GAP;
  return (
    <svg viewBox={`0 0 ${right + 9} ${bottom + 4}`} aria-hidden="true">
      {Array.from({ length: FRETS + 1 }, (_, k) => (
        <line key={`f${k}`} x1={LEFT} x2={right} y1={TOP + k * GAP} y2={TOP + k * GAP} class={k === 0 && base === 1 ? 'nut' : ''} />
      ))}
      {shape.frets.map((_, s) => <line key={`s${s}`} x1={x(s)} x2={x(s)} y1={TOP} y2={bottom} />)}
      {base > 1 && <text x={LEFT - 19} y={TOP + GAP / 2} class="base">{base}ª</text>}
      {shape.frets.map((f, s) =>
        f ? (
          <g key={s}>
            <circle cx={x(s)} cy={TOP + (f - base + 0.5) * GAP} r={7.5} style={{ fill: `var(--finger-${shape.fingers[s]})` }} />
            {shape.fingers[s]! > 0 && <text x={x(s)} y={TOP + (f - base + 0.5) * GAP + 0.5} class="finger">{shape.fingers[s]}</text>}
          </g>
        ) : (
          <text key={s} x={x(s)} y={TOP - 10} class="open">{f === 0 ? '○' : '×'}</text>
        ),
      )}
    </svg>
  );
}

/** The shape in words, for screen readers. */
export const spoken = (c: Shape) => c.frets.map((f) => (f === null ? 'não toca' : f === 0 ? 'solta' : `casa ${f}`)).join(', ');
