import { firstEventAfter } from '../../music';
import type { TabFrame, TabGeometry, TabTheme } from './geometry';
import type { TabScore } from './score';

/** An arrow lights up for this long (beats) after its stroke. */
const LIT = 0.3;

/**
 * Rhythm lane, under the strings on purpose: on a tab the low E is at the bottom, so an arrow over the
 * strings would point against the real movement of the hand. ↓ = towards the floor. Accents are bigger;
 * the stroke of now is orange. Directions are shown, never judged. Fingerpicked notes show the finger (p i m a).
 */
export function drawLane(ctx: CanvasRenderingContext2D, { song, rhythm, palm, hands }: TabScore, f: TabFrame, g: TabGeometry, t: TabTheme, x: (b: number) => number, from: number, to: number) {
  const ev = song.events;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const m of rhythm.marks) {
    if (m.beat < from || m.beat > to) continue;
    ctx.font = `${m.level === 2 ? 600 : 800} ${g.px(m.level === 2 ? 12 : 14)}`;
    ctx.fillStyle = m.level === 2 ? t.muted : t.text;
    ctx.fillText(m.text, x(m.beat), g.countY);
  }

  for (let i = firstEventAfter(ev, from); i < ev.length && ev[i]!.beat < to; i++) {
    const e = ev[i]!;
    const lit = f.waiting ? i === f.target : f.pos >= e.beat - 1e-6 && f.pos < e.beat + Math.min(LIT, e.dur);
    ctx.strokeStyle = ctx.fillStyle = lit ? t.accent : t.text;
    ctx.globalAlpha = lit || e.beat >= f.pos ? 1 : 0.4;
    if (hands[i]) {
      ctx.font = `800 ${g.px(18)}`;
      ctx.fillText(hands[i]!, x(e.beat), g.arrowY);
    } else arrow(ctx, x(e.beat), g.arrowY, g.arrow * (e.accent ? 1.25 : 0.9), rhythm.strokes[i] === 'down' ? 1 : -1, e.accent ? 4 : 2.5);
  }
  ctx.globalAlpha = 1;
  if (palm) drawPalm(ctx, song.events, g, t, x, from, to);
}

function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, half: number, dir: 1 | -1, width: number) {
  const head = half * 0.75;
  const tip = y + dir * half;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y - dir * half);
  ctx.lineTo(x, tip - dir * head * 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, tip);
  ctx.lineTo(x - head * 0.7, tip - dir * head);
  ctx.lineTo(x + head * 0.7, tip - dir * head);
  ctx.closePath();
  ctx.fill();
}

/** "P.M. - - -" along each run of palm-muted notes. */
function drawPalm(ctx: CanvasRenderingContext2D, ev: TabScore['song']['events'], g: TabGeometry, t: TabTheme, x: (b: number) => number, from: number, to: number) {
  ctx.font = `700 ${g.px(12)}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = ctx.strokeStyle = t.muted;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < ev.length && ev[i]!.beat < to; i++) {
    if (!ev[i]!.palm) continue;
    const a = x(ev[i]!.beat) - g.r;
    while (ev[i + 1]?.palm) i++;
    const last = ev[i]!;
    if (last.beat + last.dur < from) continue;
    ctx.fillText('P.M.', a, g.palmY);
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(a + 32, g.palmY);
    ctx.lineTo(Math.max(a + 32, x(last.beat) + g.r), g.palmY);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}
