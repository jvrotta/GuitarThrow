import type { EventStatus, Loop } from '../../engine';

/** Colors read once from the CSS tokens on :root. */
export interface TabTheme {
  bg: string;
  text: string;
  muted: string;
  line: string;
  surface: string;
  accent: string;
  ok: string;
  bad: string;
  /** Index = finger: 0 open string, 1 index, 2 middle, 3 ring, 4 little. Never green/red (those mean results). */
  fingers: string[];
  /** The system asks for less motion: no pulses, no glow, no idle bouncing. */
  calm: boolean;
}

export function readTheme(): TabTheme {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    bg: v('--bg'),
    text: v('--text'),
    muted: v('--muted'),
    line: v('--line'),
    surface: v('--surface-2'),
    accent: v('--accent'),
    ok: v('--ok'),
    bad: v('--far'),
    fingers: [0, 1, 2, 3, 4].map((i) => v(`--finger-${i}`)),
    calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
}

/** A text that floats up from a note ("Perfeito!"), timed with performance.now(). */
export interface Popup {
  beat: number;
  string: number;
  text: string;
  color: string;
  t0: number;
}

/** Everything that changes from frame to frame. */
export interface TabFrame {
  /** Cursor position in beats. */
  pos: number;
  /** Wait mode: index of the event to play now. */
  target?: number;
  /** Clock holding on the target: the ball bounces in place. */
  waiting?: boolean;
  /** Per-event result; past notes take the result color. */
  status?: readonly EventStatus[];
  /** Count-in number to show at the cursor. */
  countIn?: number;
  popups?: readonly Popup[];
  /** A–B loop region to shade. */
  loop?: Loop | null;
}

export const LABEL_W = 42;

/** What the layout needs to know about the song. */
export interface TabNeeds {
  /** Usual shortest time between two events (beats). */
  finest: number;
  /** Has palm-muted notes: one more line under the strings. */
  palm: boolean;
}

/** Layout shared by drawing and touch scrubbing: chords and bar numbers, six strings, rhythm lane. */
export function tabGeometry(width: number, height: number, { finest, palm }: TabNeeds) {
  const low = height < 300;
  const top = low ? 50 : 56; // room for chord names, bar numbers and the ball bouncing over string 1
  const palmH = palm ? 16 : 0;
  const lane = (low ? 46 : 56) + palmH;
  // Wide enough for the fastest notes not to run into each other, without losing sight of what comes next.
  const ppb = Math.max(70, Math.min(150, width / 7), Math.min(24 / finest, width < 500 ? 120 : 200));
  const gap = (height - top - lane - 16) / 5;
  const r = Math.min(gap * 0.42, 17, Math.max(9, (finest * ppb - 3) / 2));
  const bottom = top + 5 * gap;
  return {
    top,
    gap,
    /** Note half-height. */
    r,
    /** Pixels per beat. */
    ppb,
    /** Rhythm lane: palm-mute line, middle of the arrows, half their length, middle of the count. */
    palmY: bottom + r + 10,
    arrowY: height - (low ? 32 : 39),
    arrow: low ? 9 : 12,
    countY: height - 9,
    /** The "now" line sits at 1/3 of the width (more room to read ahead). */
    cursorX: Math.round(Math.max(LABEL_W + 40, width / 3)),
    y: (string: number) => top + (string - 1) * gap,
  };
}

export type TabGeometry = ReturnType<typeof tabGeometry>;
