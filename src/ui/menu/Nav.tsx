import { GearGlyph, HomeGlyph, LibraryGlyph, TunerGlyph, WaveGlyph } from '../kit';

export type TabName = 'home' | 'library' | 'tuner' | 'settings';

const TABS: { name: TabName; label: string; Icon: () => preact.JSX.Element }[] = [
  { name: 'home', label: 'Início', Icon: HomeGlyph },
  { name: 'library', label: 'Músicas', Icon: LibraryGlyph },
  { name: 'tuner', label: 'Afinador', Icon: TunerGlyph },
  { name: 'settings', label: 'Ajustes', Icon: GearGlyph },
];

export const Brand = () => (
  <div class="brand">
    <span class="mark"><WaveGlyph /></span>GuitarThrow
  </div>
);

/**
 * The four sections: a floating bar at the bottom (phone, tablet), a thin rail at the side (phone lying
 * down), a fixed side menu (computer). `pushed`: an inner screen is open — only the side menu stays.
 */
export function Nav({ active, pushed, onSelect }: { active: TabName; pushed: boolean; onSelect: (t: TabName) => void }) {
  return (
    <nav class={`nav ${pushed ? 'pushed' : ''}`} aria-label="Seções">
      <Brand />
      {TABS.map(({ name, label, Icon }) => (
        <button key={name} class={name === active ? 'on' : ''} aria-current={name === active ? 'page' : undefined} onClick={() => onSelect(name)}>
          <Icon />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
