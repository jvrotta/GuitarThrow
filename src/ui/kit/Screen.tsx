import type { ComponentChildren } from 'preact';
import { BackGlyph } from './glyphs';
import { IconButton } from './parts';

interface Props {
  title: string;
  /** Pushed screens: shows the back button (and no tab bar on phones). */
  onBack?: () => void;
  /** Buttons at the right of the title. */
  actions?: ComponentChildren;
  /** Uses the whole content area; default is a reading column. */
  wide?: boolean;
  /** Exactly one viewport tall, no page scroll. */
  fill?: boolean;
  class?: string;
  children: ComponentChildren;
}

/** The frame of every screen but Início, the song page and the practice, which open on an image or the tab. */
export function Screen({ title, onBack, actions, wide, fill, class: cls = '', children }: Props) {
  return (
    <main class={`screen ${wide ? '' : 'column'} ${fill ? 'fill' : ''} ${onBack ? 'pushed' : ''} ${cls}`}>
      <header class="head">
        {onBack && (
          <IconButton label="Voltar" onClick={onBack}>
            <BackGlyph />
          </IconButton>
        )}
        <h1>{title}</h1>
        {actions}
      </header>
      {children}
    </main>
  );
}
