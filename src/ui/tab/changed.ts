import type { TabFrame } from './geometry';
import { POPUP_MS } from './overlay';

/** Tells which frames look different from the last one drawn, so a still tab costs no battery. */
export class FrameWatch {
  private last = '';
  private moving = false;

  /** Something outside the frame changed (size, song, letters): draw the next one. */
  reset(): void {
    this.last = '';
  }

  /** `calm`: the system asks for less motion, so waiting does not bounce. */
  changed(f: TabFrame, calm: boolean, now: number): boolean {
    let results = 0;
    f.status?.forEach((s, i) => s !== 'pending' && (results = (results * 31 + (i + 1) * (s === 'hit' ? 1 : 2)) | 0));
    const key = [f.pos, f.target, f.waiting, f.countIn, f.loop?.a, f.loop?.b, f.still, results].join();
    const moving = (!!f.waiting && !f.still && !calm) || !!f.popups?.some((p) => now - p.t0 <= POPUP_MS);
    const draw = moving || this.moving || key !== this.last; // one more after moving, to clear what moved
    this.moving = moving;
    this.last = key;
    return draw;
  }
}
