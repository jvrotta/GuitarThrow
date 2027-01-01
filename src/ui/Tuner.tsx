import { useEffect, useRef, useState } from 'preact/hooks';
import { Guitar } from '../audio';
import { IN_TUNE_CENTS as IN_TUNE, readTuning, STANDARD_TUNING, stringLabels, type TuningReading } from '../music';
import { DebugPanel } from './DebugPanel';
import { ChartGlyph, IconButton, Pill, Screen, Sheet, SpeakerGlyph } from './kit';
import { MicOverlay } from './practice/Overlays';
import { Gauge } from './tuner/Gauge';
import { Headstock } from './tuner/Headstock';
import type { PitchState } from './usePitch';

/** Keeps the last reading on screen for a moment after the sound fades. */
const HOLD_MS = 1500;
/** Time a string must stay in tune to get its check mark. */
const CONFIRM_MS = 400;
/** Smoothing of the needle: time constant in ms, so a slow screen does not leave it behind. */
const SMOOTH_MS = 40;
/** The reference note sounds this long (s); the mic is not read meanwhile, or the app would tune itself. */
const REFERENCE = 2.2;

/** Cents beyond which Auto may be measuring against the wrong string. */
const FAR = 150;

const LABELS = stringLabels();

export function Tuner({ p }: { p: PitchState }) {
  const [locked, setLocked] = useState<number | null>(null);
  const [done, setDone] = useState<ReadonlySet<number>>(new Set());
  const [debug, setDebug] = useState(false);
  const last = useRef<{ r: TuningReading; at: number } | null>(null);
  const inTuneSince = useRef<{ string: number; at: number } | null>(null);

  const quietUntil = useRef(0);
  const guitar = useRef<{ ctx: AudioContext; g: Guitar } | null>(null);

  const now = performance.now();
  const live = p.freq !== null && now > quietUntil.current ? readTuning(p.freq, locked) : null;
  if (live) {
    const prev = last.current;
    const cents = prev && prev.r.string === live.string ? live.cents + (prev.r.cents - live.cents) * Math.exp((prev.at - now) / SMOOTH_MS) : live.cents;
    last.current = { r: { ...live, cents }, at: now };
  }
  const shown = last.current && now - last.current.at < HOLD_MS ? last.current.r : null;
  const ok = shown !== null && Math.abs(shown.cents) < IN_TUNE;

  // Check mark once a string stays in tune long enough.
  useEffect(() => {
    if (!live || !ok) {
      inTuneSince.current = null;
      return;
    }
    const t = inTuneSince.current;
    if (!t || t.string !== live.string) inTuneSince.current = { string: live.string, at: now };
    else if (now - t.at > CONFIRM_MS && !done.has(live.string)) setDone(new Set(done).add(live.string));
  });

  const target = shown?.string ?? locked;
  const reference = locked ?? last.current?.r.string ?? 6;
  const playReference = () => {
    if (!p.ctx) return;
    if (guitar.current?.ctx !== p.ctx) guitar.current = { ctx: p.ctx, g: new Guitar(p.ctx) };
    quietUntil.current = performance.now() + (REFERENCE + 0.5) * 1000;
    guitar.current.g.strike(p.ctx.currentTime + 0.05, { notes: [{ string: reference, midi: STANDARD_TUNING[6 - reference]! }], hold: REFERENCE, stroke: 'down' });
  };

  return (
    <Screen
      title="Afinador"
      wide
      fill
      actions={
        <>
          <Pill on={locked === null} label="Achar a corda sozinho" onClick={() => setLocked(null)}>Auto</Pill>
          <IconButton label="Diagnóstico" on={debug} onClick={() => setDebug(!debug)}>
            <ChartGlyph />
          </IconButton>
        </>
      }
    >
      <div class="stage tuner">
        <section class={`t-top ${live ? '' : 'faded'}`}>
          <Gauge cents={shown?.cents ?? null} stale={!live} />
          <div class={`big-note ${ok ? 'ok' : ''} ${target ? '' : 'idle'}`}>{target ? LABELS[target - 1] : '—'}</div>
          <div class={`verdict ${shown ? (ok ? 'ok' : Math.abs(shown.cents) > 25 ? 'far' : 'near') : 'muted'}`}>
            {verdict(shown, locked)}
          </div>
          <Pill label={`Ouvir a nota certa da ${reference}ª corda`} onClick={playReference}>
            <SpeakerGlyph />
            Ouvir a {reference}ª corda
          </Pill>
        </section>

        <section class="t-head">
          <Headstock
            labels={LABELS}
            active={shown?.string ?? null}
            activeOk={ok}
            locked={locked}
            done={done}
            onPick={(s) => setLocked(locked === s ? null : s)}
          />
        </section>

        {p.status !== 'running' && <MicOverlay p={p} text="Toque uma corda de cada vez, perto do celular." />}
      </div>

      {debug && (
        <Sheet title="Diagnóstico" onClose={() => setDebug(false)}>
          <DebugPanel p={p} />
        </Sheet>
      )}
    </Screen>
  );
}

function verdict(r: TuningReading | null, locked: number | null): string {
  if (!r) return locked ? `${locked}ª corda travada · toque essa corda` : 'Toque uma corda solta';
  const c = Math.round(r.cents);
  // Halfway between two strings, Auto cannot know which one is being tuned.
  if (locked === null && Math.abs(c) > FAR) return 'Longe da nota · toque no desenho a corda que está afinando';
  if (Math.abs(r.cents) < IN_TUNE) return '✓ Afinada';
  if (Math.abs(c) >= 100) return c < 0 ? '▲ Muito grave · aperte a tarraxa' : '▼ Muito aguda · afrouxe a tarraxa';
  return c < 0 ? '▲ Aperte um pouco' : '▼ Afrouxe um pouco';
}
