/**
 * ui — screens and components (Preact). Interface text in pt-BR. Styles: styles.css (tokens incl. --finger-N, shared),
 * pages.css, tuner/tuner.css, practice/practice.css, forms.css, menu/menu.css (glass, pills, tab bar, covers),
 * menu/screens.css (Início, Músicas, song page).
 * App.tsx: screen switch + tab bar + settings; owns the mic (usePitch) and starts it inside the tap that opens a screen.
 * Tabs: Home.tsx (hero, Continuar, shelves) · Library.tsx (search, shelf pills, level tiles) · Tuner.tsx (+ tuner/) ·
 * SettingsPage.tsx. Pushed: SongPage.tsx (mode, speed, Tocar) · Calibrate.tsx · Import.tsx · DebugPanel.tsx ·
 * openSong.ts (built-in or imported). menu/: TabBar, Cover (typographic), HeroArt (drawn neck), shelves.ts, glyphs.
 * practice/: Practice.tsx (Espera / Play-along) · useJudge.ts (mic → WaitJudge → session) · useClock.ts (tick +
 * metronome.ts) · clock.ts (audio → page time) · Controls.tsx + Minimap.tsx · Overlays.tsx (mic, pause, summary).
 * tab/: geometry.ts (layout, theme, TabFrame) · draw.ts (strings, pills by finger/result, cursor) · overlay.ts (ball,
 * popups, count-in, chord names, loop) · TabCanvas.tsx (HiDPI canvas, rAF loop, drag-to-scrub).
 */
export { App } from './App';
