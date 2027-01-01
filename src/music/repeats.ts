/** Repeat signs of one written bar (alphaTab MasterBar). */
export interface RepeatSigns {
  isRepeatStart?: boolean;
  /** On the bar that closes a repeat: how many times the section is played. 0 = no closing sign. */
  repeatCount?: number;
  /** First/second endings: bit k set = played on pass k (0-based). 0 = always. */
  alternateEndings?: number;
}

/** Safety limit for files with absurd repeat counts. */
const MAX_BARS = 3000;

/** The bars in the order they are played: repeats written out, first/second endings followed. */
export function playOrder(bars: readonly RepeatSigns[]): number[] {
  const out: number[] = [];
  let start = 0;
  let pass = 0;
  let i = 0;
  while (i < bars.length && out.length < MAX_BARS) {
    const b = bars[i]!;
    if (b.isRepeatStart && i !== start) {
      start = i;
      pass = 0;
    }
    if (b.alternateEndings && !(b.alternateEndings & (1 << pass))) {
      i = afterEnding(bars, i);
      continue;
    }
    out.push(i);
    if (b.repeatCount) {
      if (++pass < b.repeatCount) {
        i = start;
        continue;
      }
      start = i + 1;
      pass = 0;
    }
    i++;
  }
  return out;
}

/** Skips an ending of another pass: up to its closing sign when only its first bar is marked, else one bar. */
function afterEnding(bars: readonly RepeatSigns[], i: number): number {
  for (let k = i; k < bars.length; k++) {
    if (k > i && (bars[k]!.alternateEndings || bars[k]!.isRepeatStart)) break;
    if (bars[k]!.repeatCount) return k + 1;
  }
  return i + 1;
}
