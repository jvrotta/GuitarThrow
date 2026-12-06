import { GearGlyph, HomeGlyph, LibraryGlyph, TunerGlyph } from './glyphs';

export type TabName = 'home' | 'library' | 'tuner' | 'settings';

const TABS: { name: TabName; label: string; Icon: () => preact.JSX.Element }[] = [
  { name: 'home', label: 'Início', Icon: HomeGlyph },
  { name: 'library', label: 'Músicas', Icon: LibraryGlyph },
  { name: 'tuner', label: 'Afinador', Icon: TunerGlyph },
  { name: 'settings', label: 'Ajustes', Icon: GearGlyph },
];

/** Floating glass tab bar of the four main screens. */
export function TabBar({ active, onSelect }: { active: TabName; onSelect: (t: TabName) => void }) {
  return (
    <nav class="tabbar" aria-label="Seções">
      {TABS.map(({ name, label, Icon }) => (
        <button key={name} class={`tab ${name === active ? 'on' : ''}`} aria-current={name === active ? 'page' : undefined} onClick={() => onSelect(name)}>
          <Icon />
          {label}
        </button>
      ))}
    </nav>
  );
}

/** Round glass icon button (back, add, more). */
export function RoundBtn({ label, onClick, children, class: cls = '' }: { label: string; onClick: () => void; children: preact.ComponentChildren; class?: string }) {
  return (
    <button class={`round ${cls}`} aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}

/** Stars out of 3, filled up to `n`. */
export function Stars({ n }: { n: number }) {
  return (
    <span class="stars" aria-label={`${n} de 3 estrelas`}>
      {[1, 2, 3].map((k) => <i key={k} class={k <= n ? 'on' : ''}>★</i>)}
    </span>
  );
}
