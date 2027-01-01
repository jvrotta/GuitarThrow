import type { Strike } from '../../audio';
import { STANDARD_TUNING } from '../../music';

/** A short recording that helps to adjust the judge, with what to play. */
export interface Take {
  id: string;
  title: string;
  how: string;
  /** Left hand, low E first; null = not played. */
  frets: (number | null)[];
  fingers: number[];
  /** What the right hand does on each eighth note, repeated: strings struck, and the mark on screen. */
  steps: { strings: number[]; mark: string; stroke: Strike['stroke'] }[];
  palm?: boolean;
}

export const TAKE_BPM = 72;
/** Seconds of an eighth note. */
export const STEP = 60 / TAKE_BPM / 2;
/** Six beats: five seconds. */
export const TAKE_STEPS = 12;

const one = (string: number, mark: string) => ({ strings: [string], mark, stroke: 'down' as const });

/** None uses the first string alone; the hardest shape takes two fingers. */
export const TAKES: Take[] = [
  {
    id: 'la-repetido', title: 'Lá solto repetido', how: 'Toque só a 5ª corda solta, uma vez em cada marca. A mão esquerda não aperta nada.',
    frets: [null, 0, null, null, null, null], fingers: [0, 0, 0, 0, 0, 0], steps: [one(5, '↓')],
  },
  {
    id: 'dedilhado', title: 'Dedilhado em Mi menor', how: 'Uma corda por vez: polegar na 6ª, indicador na 3ª, médio na 2ª, indicador na 3ª.',
    frets: [0, 2, 2, 0, 0, null], fingers: [0, 2, 3, 0, 0, 0], steps: [one(6, 'p'), one(3, 'i'), one(2, 'm'), one(3, 'i')],
  },
  {
    id: 'mi-menor-batida', title: 'Batida em Mi menor', how: 'Desça e suba a mão pelas cordas, seguindo as setas.',
    frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0],
    steps: [{ strings: [6, 5, 4, 3, 2, 1], mark: '↓', stroke: 'down' }, { strings: [4, 3, 2, 1], mark: '↑', stroke: 'up' }],
  },
  {
    id: 'mi-abafado', title: 'Mi abafado', how: 'Só as cordas 6 e 5, com a lateral da mão direita encostada nelas, perto da ponte. O som sai curto e seco.',
    frets: [0, 2, null, null, null, null], fingers: [0, 1, 0, 0, 0, 0], steps: [{ strings: [6, 5], mark: '↓', stroke: 'down' }], palm: true,
  },
];

/** The strikes of the whole take, for the guitar of the app. */
export function strikesOf(t: Take): { at: number; strike: Strike }[] {
  return Array.from({ length: TAKE_STEPS }, (_, k) => {
    const s = t.steps[k % t.steps.length]!;
    // A picked string goes on ringing until it is played again.
    const gap = t.steps.length > 2 ? t.steps.length : 1;
    const notes = s.strings.map((string) => ({ string, midi: STANDARD_TUNING[6 - string]! + t.frets[6 - string]! }));
    return { at: k * STEP, strike: { notes, stroke: s.stroke, hold: gap * STEP, palm: t.palm } };
  });
}
