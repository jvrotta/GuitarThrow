import { CheckGlyph, Screen } from '../kit';
import { useTrail } from './useTrail';

/** Every stage of the trail, with where the player is. All of them open. */
export function Trail({ onBack, onStage }: { onBack: () => void; onStage: (key: string) => void }) {
  const t = useTrail();
  return (
    <Screen title="Trilha" onBack={onBack}>
      <p class="note">Da primeira corda à primeira música dedilhada. A ordem é uma sugestão: abra a etapa que quiser.</p>
      <ol class="stages">
        {t?.stages.map(({ stage, done, complete }, i) => (
          <li key={stage.key}>
            <button class={`stage-row ${i === t.current ? 'now' : ''}`} aria-current={i === t.current ? 'step' : undefined} onClick={() => onStage(stage.key)}>
              <span class={`num ${complete ? 'done' : ''}`}>{complete ? <CheckGlyph /> : i + 1}</span>
              <span class="meta">
                <strong>{stage.title}</strong>
                <span>{stage.goal}</span>
              </span>
              {stage.songs.length > 0 && <small>{done}/{stage.songs.length}</small>}
            </button>
          </li>
        ))}
      </ol>
    </Screen>
  );
}
