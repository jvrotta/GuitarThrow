/** Stroke icons of the whole app (24×24, currentColor). */
import type { ComponentChildren } from 'preact';

const Stroke = ({ children, w = 2 }: { children: ComponentChildren; w?: number }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width={w} stroke-linecap="round" stroke-linejoin="round">
    {children}
  </svg>
);

export const HomeGlyph = () => (
  <Stroke>
    <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
  </Stroke>
);
export const LibraryGlyph = () => (
  <Stroke>
    <path d="M9 18V5l12-2v13" />
    <circle cx="6" cy="18" r="3" />
    <circle cx="18" cy="16" r="3" />
  </Stroke>
);
export const TunerGlyph = () => (
  <Stroke>
    <path d="M4 18a8 8 0 1 1 16 0" />
    <path d="m12 18 4-6" />
    <path d="M12 6v1.5M6.3 8.3l1 1M17.7 8.3l-1 1" />
  </Stroke>
);
export const GearGlyph = () => (
  <Stroke>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M5.3 18.7l1.9-1.9M16.8 7.2l1.9-1.9" />
  </Stroke>
);
export const SearchGlyph = () => (
  <Stroke>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Stroke>
);
export const PlusGlyph = () => (
  <Stroke w={2.2}>
    <path d="M12 5v14M5 12h14" />
  </Stroke>
);
export const BackGlyph = () => (
  <Stroke w={2.2}>
    <path d="m15 5-7 7 7 7" />
  </Stroke>
);
export const MicGlyph = () => (
  <Stroke>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </Stroke>
);
export const ImportGlyph = () => (
  <Stroke>
    <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </Stroke>
);
export const FretGlyph = () => (
  <Stroke>
    <path d="M4 7h16M4 12h16M4 17h16" />
    <path d="M9 4v16M15 4v16" opacity=".45" />
  </Stroke>
);
export const MetronomeGlyph = () => (
  <Stroke>
    <path d="M9 4h6l4 16H5z" />
    <path d="M7 14h10M12 14l5-8" />
  </Stroke>
);
export const PathGlyph = () => (
  <Stroke>
    <path d="M6 19h9a3.500 3.500 0 0 0 0-7H9a3.500 3.500 0 0 1 0-7h9" />
    <circle cx="4" cy="19" r="1.600" />
    <circle cx="20" cy="5" r="1.600" />
  </Stroke>
);
export const CheckGlyph = () => (
  <Stroke w={3.2}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Stroke>
);
export const WaitGlyph = () => (
  <Stroke>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Stroke>
);
export const WaveGlyph = () => (
  <Stroke>
    <path d="M3 12h2l2-5 3 10 3-14 3 12 2-3h3" />
  </Stroke>
);
export const TrashGlyph = () => (
  <Stroke>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </Stroke>
);
export const PlayGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z" />
  </svg>
);
export const PauseGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <rect x="5.5" y="4" width="4.6" height="16" rx="1.4" />
    <rect x="13.9" y="4" width="4.6" height="16" rx="1.4" />
  </svg>
);
export const SpeakerGlyph = () => (
  <Stroke>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
    <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.2a8.2 8.2 0 0 1 0 11.6" />
  </Stroke>
);
export const OptionsGlyph = () => (
  <Stroke>
    <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
    <circle cx="16" cy="7" r="2.6" />
    <circle cx="8" cy="17" r="2.6" />
  </Stroke>
);
export const CloseGlyph = () => (
  <Stroke w={2.2}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Stroke>
);
export const MinusGlyph = () => (
  <Stroke w={2.2}>
    <path d="M5 12h14" />
  </Stroke>
);
export const ChartGlyph = () => (
  <Stroke>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </Stroke>
);
