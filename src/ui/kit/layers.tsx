import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { CloseGlyph } from './glyphs';
import { IconButton } from './parts';

/**
 * Moves the focus into a layer while it is open and gives it back afterwards; Esc closes it. With `trap`, Tab
 * stays inside (what is behind cannot be reached).
 */
function useLayer(active: boolean, trap: boolean, onClose?: () => void) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const el = box.current;
    if (!active || !el) return;
    const before = document.activeElement;
    el.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close.current?.();
      if (e.key !== 'Tab' || !trap) return;
      const all = [...el.querySelectorAll<HTMLElement>('button:not(:disabled), input, textarea, a[href]')];
      const at = all.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length;
      all[next]?.focus();
      e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true });
    };
  }, [active]);
  return box;
}

/** Message over its positioned parent (the stage of a screen: the header and Back stay reachable). */
export function Overlay({ label, onClose, children }: { label?: string; onClose?: () => void; children: ComponentChildren }) {
  const box = useLayer(!!label, false, onClose);
  return (
    <div ref={box} tabIndex={-1} class="overlay" role={label ? 'dialog' : undefined} aria-label={label}>
      {children}
    </div>
  );
}

/** Panel from the bottom (phone), from the right (phone lying down) or a corner card (computer). */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  const box = useLayer(true, true, onClose);
  return (
    <div class="sheet-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} tabIndex={-1} class="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div class="sheet-head">
          <h2>{title}</h2>
          <IconButton label="Fechar" onClick={onClose}>
            <CloseGlyph />
          </IconButton>
        </div>
        {children}
      </div>
    </div>
  );
}
