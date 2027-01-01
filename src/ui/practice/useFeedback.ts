import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { midiToSolfege, type Song } from '../../music';
import { readTheme, type Popup } from '../tab/geometry';
import type { Feedback } from './useJudge';

/** What the judge says, on screen: texts floating from the notes, the message line, the note heard. */
export function useFeedback(song: Song | null, onChanged: () => void) {
  const [toast, setToast] = useState<{ text: string; id: number; good?: boolean } | null>(null);
  const [heard, setHeard] = useState<{ name: string; id: number } | null>(null);
  const popups = useRef<Popup[]>([]);
  const theme = useMemo(readTheme, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const show = (f: Feedback) => {
    if (f.kind === 'heard') return setHeard({ name: midiToSolfege(f.midi), id: performance.now() });
    if (f.kind === 'toast') return setToast({ text: f.text, id: performance.now() });
    if (f.kind === 'changed') return onChanged();
    const e = song!.events[f.index]!;
    const now = performance.now();
    const color = f.tone === 'ok' ? theme.ok : f.tone === 'accent' ? theme.accent : theme.bad;
    const string = Math.min(...e.notes.map((n) => n.string));
    popups.current = [...popups.current.filter((x) => now - x.t0 < 1000), { beat: e.beat, string, text: f.text, color, t0: now }];
    if (f.tone !== 'bad') setToast(null);
  };

  /** Good news on the message line. */
  const cheer = (text: string) => setToast({ text, id: performance.now(), good: true });

  return { toast, heard, popups, show, cheer };
}
