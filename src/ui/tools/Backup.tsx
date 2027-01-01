import { useRef, useState } from 'preact/hooks';
import { dayKey, exportBackup, importBackup } from '../../storage';
import { Button, Card, Group } from '../kit';

/** Hands the file to the system: the share sheet on a phone (Files, iCloud, mail), a download elsewhere. */
async function hand(file: File): Promise<void> {
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] });
    return;
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Everything the player did, to a file and back. */
export function Backup({ onRestored }: { onRestored: () => void }) {
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const save = async () => {
    try {
      await hand(new File([await exportBackup()], `guitarthrow-${dayKey(new Date())}.json`, { type: 'application/json' }));
      setText('Cópia pronta. Guarde o arquivo fora deste aparelho.');
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setText('Não consegui criar o arquivo.');
    }
  };
  const load = async (f: File | undefined) => {
    if (!f) return;
    try {
      const r = await importBackup(await f.text());
      onRestored();
      setText(`Restaurado: resultados de ${r.results} ${r.results === 1 ? 'peça' : 'peças'} e ${r.songs} ${r.songs === 1 ? 'importada' : 'importadas'}.`);
    } catch (e) {
      setText(e instanceof Error ? e.message : String(e));
    }
  };
  return (
    <Group title="Cópia de segurança">
      <Card class="backup">
        <p>Guarda em um arquivo as estrelas, o histórico, os ajustes e as músicas importadas. Ao restaurar, o melhor resultado de cada peça fica.</p>
        <div class="metro-actions">
          <Button wide onClick={() => void save()}>Salvar cópia</Button>
          <Button wide onClick={() => input.current?.click()}>Restaurar</Button>
        </div>
        <input
          ref={input} type="file" accept=".json,application/json" hidden
          onChange={(e) => {
            void load(e.currentTarget.files?.[0]);
            e.currentTarget.value = '';
          }}
        />
        <p role="status">{text}</p>
      </Card>
    </Group>
  );
}
