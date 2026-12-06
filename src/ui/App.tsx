import { useEffect, useState } from 'preact/hooks';
import type { Mode } from '../engine';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, type Settings } from '../storage';
import { Calibrate } from './Calibrate';
import { Home } from './Home';
import { Import } from './Import';
import { Library } from './Library';
import { TabBar, type TabName } from './menu/TabBar';
import { Practice } from './practice/Practice';
import { SettingsPage } from './SettingsPage';
import { SongPage } from './SongPage';
import { Tuner } from './Tuner';
import { usePitch } from './usePitch';

/** Main screens (tab bar) and pushed ones; pushed screens remember where Back goes. */
type Screen =
  | { name: 'home' }
  | { name: 'library'; shelf?: string }
  | { name: 'tuner' }
  | { name: 'settings' }
  | { name: 'detail'; id: string; from: Screen }
  | { name: 'song'; id: string; mode: Mode; speed: number; from: Screen }
  | { name: 'calibrate'; from: Screen }
  | { name: 'import'; from: Screen };

export function App() {
  // The mic session lives here so it can be started inside the very tap that opens a screen
  // (iOS only allows audio to start from a user gesture) — no extra "activate" step.
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const pitch = usePitch(screen.name === 'tuner');
  /** Go to a screen that does not use the mic (stops it if it was on). */
  const go = (s: Screen) => {
    pitch.stop();
    setScreen(s);
    window.scrollTo(0, 0);
  };
  /** Go to a screen that listens: the mic starts inside this tap. */
  const listen = (s: Screen) => {
    pitch.start();
    setScreen(s);
  };
  const play = (id: string, mode: Mode, speed: number, from: Screen) => listen({ name: 'song', id, mode, speed, from });
  const changeSettings = (s: Settings) => {
    setSettings(s);
    void saveSettings(s);
  };
  const selectTab = (t: TabName) => (t === 'tuner' ? listen({ name: 'tuner' }) : go({ name: t }));

  useEffect(() => {
    void loadSettings().then(setSettings);
  }, []);

  const withTabs = (active: TabName, page: preact.JSX.Element) => (
    <>
      {page}
      <TabBar active={active} onSelect={selectTab} />
    </>
  );

  switch (screen.name) {
    case 'library':
      return withTabs(
        'library',
        <Library
          key={screen.shelf ?? 'all'}
          shelf={screen.shelf}
          onOpen={(id) => go({ name: 'detail', id, from: { name: 'library' } })}
          onImport={() => go({ name: 'import', from: screen })}
        />,
      );
    case 'tuner':
      return withTabs('tuner', <Tuner p={pitch} />);
    case 'settings':
      return withTabs(
        'settings',
        <SettingsPage settings={settings} onChange={changeSettings} onCalibrate={() => listen({ name: 'calibrate', from: screen })} />,
      );
    case 'detail':
      return <SongPage key={screen.id} id={screen.id} onBack={() => go(screen.from)} onPlay={(id, mode, speed) => play(id, mode, speed, screen)} />;
    case 'song':
      return <Practice id={screen.id} mode={screen.mode} speed={screen.speed} p={pitch} settings={settings} onBack={() => go(screen.from)} />;
    case 'import':
      return <Import onBack={() => go(screen.from)} onOpen={(id) => go({ name: 'detail', id, from: { name: 'library', shelf: 'imported' } })} />;
    case 'calibrate':
      return (
        <Calibrate
          p={pitch}
          onBack={() => go(screen.from)}
          onSave={(latencyMs) => {
            changeSettings({ ...settings, latencyMs, calibrated: true });
            go(screen.from);
          }}
        />
      );
    default:
      return withTabs(
        'home',
        <Home
          onContinue={(id, mode) => play(id, mode, 1, { name: 'detail', id, from: screen })}
          onLibrary={(shelf) => go({ name: 'library', shelf })}
          onTuner={() => listen({ name: 'tuner' })}
          onCalibrate={() => listen({ name: 'calibrate', from: screen })}
          onImport={() => go({ name: 'import', from: screen })}
        />,
      );
  }
}
