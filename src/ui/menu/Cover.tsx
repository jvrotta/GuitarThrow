import type { Skill } from '../../music';
import type { Look } from './shelves';
import { Symbol } from './Symbol';

interface Props {
  look: Look;
  /** Text set huge and cropped by the cover's edges. */
  word: string;
  /** What the piece trains, drawn instead of the word. */
  skill?: Skill;
  /** Small uppercase label at the bottom (shelf covers). */
  label?: string;
  /** Seed for a small hue shift, so a list of same-style covers is not identical. */
  seed?: string;
  class?: string;
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);

/**
 * Typographic cover: a flat color per style with grain and oversized type cut by the edges (covers.css .cv-*).
 * Stands in for artwork; no images are shipped.
 */
export function Cover({ look, word, skill, label, seed, class: cls = '' }: Props) {
  const shift = seed ? (Math.abs(hash(seed)) % 37) - 18 : 0;
  return (
    <div class={`cover cv-${look} ${cls}`} style={shift ? { filter: `hue-rotate(${shift}deg)` } : undefined} aria-hidden="true">
      {skill ? <Symbol skill={skill} /> : <span class="big">{word}</span>}
      {label && <span class="lab">{label}</span>}
    </div>
  );
}

/** First letters of a title for its cover ("Greensleeves" → "Gr", "Power Chords" → "Po"). */
export const initials = (title: string) => title.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2) || '♪';
