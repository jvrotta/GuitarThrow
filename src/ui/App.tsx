import { useEffect, useState } from 'preact/hooks';
import type { View } from '../engine';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, type Settings } from '../storage';
import { Calibrate } from './Calibrate';
import { Home } from './Home';
import { Import } from './Import';
import { Library, openShelf } from './Library';
import { Nav, type TabName } from './menu/Nav';
import { Practice } from './practice/Practice';
import { SettingsPage } from './SettingsPage';
import { SongPage } from './SongPage';
import { StagePage } from './trail/StagePage';
import { Trail } from './trail/Trail';
import { ChordsPage } from './tools/ChordsPage';
import { MetronomePage } from './tools/MetronomePage';
import { ProgressPage } from './tools/ProgressPage';
import { Tuner } from './Tuner';
import { useNav } from './useNav';
import { usePitch } from './usePitch';
import { useSound } from './useSound';
import { useUpdate } from './useUpdate';

/** Main screens (navigation) and the ones opened from them. Plain data: kept in the browser history. */
type Screen =
  | { name: TabName }
  | { name: 'detail'; id: string }
  | { name: 'song'; id: string; mode: View; speed: number }
  | { name: 'trail' }
  | { name: 'stage'; key: string }
  | { name: 'metronome' }
  | { name: 'chords' }
  | { name: 'progress' }
  | { name: 'calibrate' }
  | { name: 'import' };

const HOME: Screen = { name: 'home' };
/** Section lit in the side menu while an inner screen is open. */
const SECTION: Record<string, TabName> = { detail: 'library', trail: 'home', stage: 'home', metronome: 'home', chords: 'home', progress: 'home', import: 'library', calibrate: 'settings' };

export function App() {
  // The mic session lives here so it can be started inside the very tap that opens a screen
  // (iOS only allows audio to start from a user gesture) — no extra "activate" step.
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const nav = useNav<Screen>(HOME, () => {
    pitch.stop();
    sound.stop();
  });
  const { screen } = nav;
  const pitch = usePitch(screen.name === 'tuner');
  const sound = useSound();
  const update = useUpdate();

  useEffect(() => {
    void loadSettings().then(setSettings);
  }, []);
  const changeSettings = (s: Settings) => {
    setSettings(s);
    void saveSettings(s);
  };

  /** Opens a screen that listens (or, in Ouvir, plays): the mic or the sound starts inside this tap. */
  const listen = (s: Screen) => {
    nav.push(s);
    if (s.name === 'song' && s.mode === 'listen') sound.start();
    else pitch.start();
  };
  const selectTab = (t: TabName) => {
    if (t === screen.name) return;
    if (t === 'home' && nav.depth > 0) return nav.home();
    // Switching sections does not pile up: Back from any of them returns to Início.
    if (nav.depth === 0) nav.push({ name: t });
    else nav.replace({ name: t });
    if (t === 'tuner') pitch.start();
  };
  const library = (shelf?: string) => {
    if (shelf) openShelf(shelf);
    selectTab('library');
  };

  const page = () => {
    switch (screen.name) {
      case 'library':
        return <Library onOpen={(id) => nav.push({ name: 'detail', id })} onImport={() => nav.push({ name: 'import' })} />;
      case 'tuner':
        return <Tuner p={pitch} />;
      case 'settings':
        return <SettingsPage settings={settings} onChange={changeSettings} onCalibrate={() => listen({ name: 'calibrate' })} onRestored={() => void loadSettings().then(setSettings)} />;
      case 'detail':
        return <SongPage key={screen.id} id={screen.id} onBack={() => nav.back()} onPlay={(id, mode, speed) => listen({ name: 'song', id, mode, speed })} />;
      case 'song':
        return <Practice key={screen.id} id={screen.id} mode={screen.mode} speed={screen.speed} p={pitch} sound={sound} settings={settings} onSettings={changeSettings} onBack={() => nav.back()} />;
      case 'metronome':
        return <MetronomePage sound={sound} settings={settings} onSettings={changeSettings} onBack={() => nav.back()} />;
      case 'chords':
        return <ChordsPage sound={sound} volume={settings.guitarVolume} onBack={() => nav.back()} onOpen={(id) => nav.push({ name: 'detail', id })} />;
      case 'progress':
        return <ProgressPage onBack={() => nav.back()} />;
      case 'trail':
        return <Trail onBack={() => nav.back()} onStage={(key) => nav.push({ name: 'stage', key })} />;
      case 'stage':
        return (
          <StagePage
            key={screen.key}
            stageKey={screen.key}
            onBack={() => nav.back()}
            onOpen={(id) => nav.push({ name: 'detail', id })}
            onTuner={() => listen({ name: 'tuner' })}
            onStage={(key) => nav.replace({ name: 'stage', key })}
          />
        );
      case 'import':
        return (
          <Import
            onBack={() => nav.back()}
            onOpen={(id) => {
              openShelf('imported');
              nav.replace({ name: 'detail', id });
            }}
          />
        );
      case 'calibrate':
        return (
          <Calibrate
            p={pitch}
            onBack={() => nav.back()}
            onSave={(latencyMs) => {
              changeSettings({ ...settings, latencyMs, calibrated: true });
              nav.back();
            }}
          />
        );
      default:
        return (
          <Home
            onContinue={(id, mode, speed) => {
              nav.push({ name: 'detail', id }); // where Back from the practice leads
              listen({ name: 'song', id, mode, speed });
            }}
            onLibrary={library}
            onTrail={() => nav.push({ name: 'trail' })}
            onStage={(key) => nav.push({ name: 'stage', key })}
            onListen={(id) => {
              nav.push({ name: 'detail', id });
              listen({ name: 'song', id, mode: 'listen', speed: 0.8 });
            }}
            onTuner={() => selectTab('tuner')}
            onMetronome={() => nav.push({ name: 'metronome' })}
            onChords={() => nav.push({ name: 'chords' })}
            onProgress={() => nav.push({ name: 'progress' })}
          />
        );
    }
  };

  const section = SECTION[screen.name];
  return (
    <>
      {page()}
      {update && !['song', 'calibrate', 'tuner'].includes(screen.name) && (
        <button class="update" onClick={update}>Nova versão · toque para atualizar</button>
      )}
      {screen.name !== 'song' && <Nav active={section ?? (screen.name as TabName)} pushed={!!section} onSelect={selectTab} />}
    </>
  );
}
