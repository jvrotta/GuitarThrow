import { catalog } from '../../music';
import { markGuideRead } from '../../storage';
import { Button, Card, Screen, TunerGlyph } from '../kit';
import { SongRow } from '../SongRow';
import { Art } from './Art';
import { STAGES } from './stages';
import { useTrail } from './useTrail';

interface Props {
  stageKey: string;
  onBack: () => void;
  onOpen: (id: string) => void;
  onTuner: () => void;
  onStage: (key: string) => void;
}

/** One stage: the guide in short cards, then its pieces. */
export function StagePage({ stageKey, onBack, onOpen, onTuner, onStage }: Props) {
  const trail = useTrail();
  const at = Math.max(0, STAGES.findIndex((s) => s.key === stageKey));
  const stage = STAGES[at]!;
  const next = STAGES[at + 1];
  return (
    <Screen title={stage.title} onBack={onBack} class="stage-page">
      <p class="note">Etapa {at + 1} de {STAGES.length}. Objetivo: {stage.goal}</p>
      {stage.cards.map((c) => (
        <Card key={c.title} class="guide">
          <Art name={c.art} />
          <h2>{c.title}</h2>
          <p>{c.text}</p>
        </Card>
      ))}
      {stage.songs.length > 0 ? (
        <div class="list one">
          <h2 class="eyebrow">Para tocar</h2>
          {stage.songs.map((id) => {
            const e = catalog.find((x) => x.id === id);
            return e && <SongRow key={id} item={e} progress={trail?.progress[id]} onOpen={onOpen} />;
          })}
        </div>
      ) : (
        <Button wide onClick={onTuner}>
          <TunerGlyph />
          Abrir o Afinador
        </Button>
      )}
      {next && (
        <Button
          primary={stage.songs.length === 0 || trail?.stages[at]?.complete}
          wide
          onClick={() => void markGuideRead(stage.key).then(() => onStage(next.key))}
        >
          Próxima: {next.title}
        </Button>
      )}
    </Screen>
  );
}
