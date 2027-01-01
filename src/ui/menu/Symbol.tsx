import type { Skill } from '../../music';

const Strings = ({ n = 6, o = 0.35 }: { n?: number; o?: number }) => (
  <g opacity={o}>{Array.from({ length: n }, (_, i) => <path key={i} d={`M2 ${5 + (i * 14) / (n - 1)}h20`} stroke-width="0.8" />)}</g>
);
const Dot = ({ x, y, r = 1.9 }: { x: number; y: number; r?: number }) => <circle cx={x} cy={y} r={r} fill="currentColor" stroke="none" />;

/** Drawing of each skill (24×24): what a piece trains, seen at a glance in the list. */
const ART: Record<Skill, preact.JSX.Element> = {
  strings: (
    <>
      <Strings o={1} />
      <Dot x={8} y={19} />
    </>
  ),
  melody: (
    <>
      <path d="M9 17.5V6l9-2v11.5" />
      <Dot x={6.6} y={17.6} r={2.6} />
      <Dot x={15.6} y={15.6} r={2.6} />
    </>
  ),
  // One string after the other, up and back.
  fingerpicking: (
    <>
      <Strings n={4} />
      <Dot x={4} y={19} />
      <Dot x={8} y={14.3} />
      <Dot x={12} y={9.7} />
      <Dot x={16} y={5} />
      <Dot x={20} y={9.7} />
    </>
  ),
  chords: (
    <>
      <path d="M5 4h14" stroke-width="2.6" />
      <path d="M5 4v17M9.7 4v17M14.3 4v17M19 4v17M5 9.7h14M5 15.3h14M5 21h14" opacity=".45" stroke-width="1" />
      <Dot x={9.7} y={12.5} r={2.2} />
      <Dot x={14.3} y={12.5} r={2.2} />
      <Dot x={19} y={6.9} r={2.2} />
    </>
  ),
  strum: <path d="M7 4v15m-4-4.5L7 19l4-4.5M17 20V5m-4 4.5L17 5l4 4.5" stroke-width="2.4" />,
  // Blocks on the low strings, always the same figure.
  riff: (
    <>
      <Strings n={4} />
      <path d="M3 19h3M3 14.3h3M9 19h1.5M9 14.3h1.5M13.5 19h1.5M13.5 14.3h1.5M18 14.3h3M18 9.7h3" stroke-width="3" />
    </>
  ),
  scale: <path d="M2.5 20h4.7v-4.5h4.7V11h4.7V6.5h4.9" stroke-width="2.4" />,
  solo: <path d="M2 16c2.5 0 2.5-5 5-5s2 7 4.5 7S14 4 17 4s2.500 7 5 7" stroke-width="2.4" />,
};

export const Symbol = ({ skill }: { skill: Skill }) => (
  <svg class="sym" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {ART[skill]}
  </svg>
);
