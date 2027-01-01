/**
 * ui — screens and components (Preact). Interface text in pt-BR. Screens are made only of kit/ parts and the tokens
 * in styles.css (spaces, radii, text sizes, --nav-* room, --finger-N); their own CSS is layout only.
 * App.tsx: settings, the mic (usePitch, started inside the tap that opens a screen) and which screen shows;
 * useNav.ts: screen stack on the browser history (system Back). menu/Nav.tsx: bottom bar / side rail / side menu.
 * Sections: Home · Library (search, shelves, levels) · Tuner (+ tuner/) · SettingsPage. Inner: SongPage (mode,
 * speed, Tocar) · Calibrate · Import · DebugPanel (sheet in the tuner). openSong.ts: built-in or imported.
 * menu/: Nav, Cover (typographic), HeroArt (drawn neck), shelves.ts; nav.css, covers.css, screens.css. forms.css: rest.
 * practice/: Practice.tsx (Espera / Play-along) · Hud · Controls (bar + Options sheet) · Minimap · Overlays (mic, pause,
 * summary) · useJudge (mic → WaitJudge → session) · useFeedback · useClock (tick + metronome.ts) · clock.ts · useKeys.
 * tab/: geometry.ts (layout, theme, TabFrame) · draw.ts · overlay.ts (ball, popups, count-in, chords, loop) ·
 * TabCanvas.tsx (HiDPI canvas, rAF loop, drag-to-scrub).
 */
export { App } from './App';
