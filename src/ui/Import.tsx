import { useState } from 'preact/hooks';
import { IMPORT_ACCEPT, importFile, importText, withTempo, type Song } from '../music';
import { saveImported } from '../storage';
import { Button, Group, Row, Screen } from './kit';

const EXAMPLE = `e|-------0-------|
B|-----1---1-----|
G|---2-------2---|
D|-2-------------|
A|---------------|
E|---------------|`;

/**
 * Import a tab: paste plain-text tab, or open a Guitar Pro / MusicXML / .txt file. Shows what was
 * read (title, tempo editable) before saving it on this device.
 */
export function Import({ onBack, onOpen }: { onBack: () => void; onOpen: (id: string) => void }) {
  const [text, setText] = useState('');
  const [title, setTitle] = useState('');
  const [song, setSong] = useState<Song | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const fromText = () => {
    setError('');
    try {
      setSong(importText(text, title));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const fromFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      setSong(await importFile(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const save = async (open: boolean) => {
    if (!song) return;
    await saveImported(song);
    if (open) onOpen(song.id);
    else onBack();
  };

  return (
    <Screen title="Importar" onBack={song ? () => setSong(null) : onBack}>
      {error && <p class="error" role="alert">{error}</p>}
      {!song ? (
        <>
          <Group title="Arquivo">
            <label class="btn wide">
              {busy ? 'Lendo…' : 'Escolher arquivo'}
              <input type="file" accept={IMPORT_ACCEPT} disabled={busy} onChange={(e) => void fromFile(e.currentTarget.files?.[0])} />
            </label>
            <p class="note">Guitar Pro (.gp, .gp3, .gp4, .gp5, .gpx), MusicXML (.musicxml, .mxl, .xml) ou texto (.txt).</p>
          </Group>

          <Group title="Colar tab em texto">
            <input class="field" placeholder="Nome da música" value={title} onInput={(e) => setTitle(e.currentTarget.value)} />
            <textarea class="field tab-text" aria-label="Tab em texto" placeholder={EXAMPLE} spellcheck={false} value={text} onInput={(e) => setText(e.currentTarget.value)} />
            <p class="note">
              Seis linhas por bloco, Mi agudo em cima. Tab em texto não tem ritmo: cada coluna vira uma colcheia
              (espaços maiores viram notas mais longas).
            </p>
            <Button primary wide disabled={!text.trim()} onClick={fromText}>Ler tab</Button>
          </Group>
        </>
      ) : (
        <Group title="Confira">
          <input class="field" aria-label="Nome" value={song.title} onInput={(e) => setSong({ ...song, title: e.currentTarget.value })} />
          <Row
            as="label"
            title="Andamento"
            hint={`${song.events.length} notas · ${song.bars.length} compassos${song.events.some((e) => e.notes.length > 1) ? ' · com acordes' : ''}${song.tempos ? ' · o andamento muda durante a música' : ''}`}
          >
            <input
              class="field num"
              type="number"
              min={30}
              max={240}
              value={Math.round(song.tempo)}
              onChange={(e) => setSong(withTempo(song, Math.max(30, Math.min(240, Number(e.currentTarget.value) || song.tempo))))}
            />
          </Row>
          <Button primary wide onClick={() => void save(true)}>Salvar e abrir</Button>
          <Button wide onClick={() => void save(false)}>Só salvar</Button>
        </Group>
      )}
    </Screen>
  );
}
