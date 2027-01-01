import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { CloseGlyph } from './glyphs';
import { IconButton } from './parts';

/** Message over its positioned parent (the stage of a screen: the header and Back stay reachable). */
export function Overlay({ label, children }: { label?: string; children: ComponentChildren }) {
  return (
    <div class="overlay" role={label ? 'dialog' : undefined} aria-label={label}>
      {children}
    </div>
  );
}

/** Panel from the bottom (phone), from the right (phone lying down) or a corner card (computer). */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  return (
    <div class="sheet-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div class="sheet" role="dialog" aria-label={title}>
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
