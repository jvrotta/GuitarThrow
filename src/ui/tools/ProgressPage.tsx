import { useEffect, useState } from 'preact/hooks';
import { catalog } from '../../music';
import { allProgress, dayKey, practiceDays, streak, type Day, type SongProgress } from '../../storage';
import { Card, Screen } from '../kit';
import { bestStars, SHELVES } from '../menu/shelves';

const WEEK = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const minutes = (s: number) => Math.round(s / 60);

/** "1 h 20 min", "12 min". */
export const spent = (seconds: number) => {
  const m = minutes(seconds);
  return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
};

/** Evolução: practice time of the last seven days, streak, and stars by shelf. */
export function ProgressPage({ onBack }: { onBack: () => void }) {
  const [data, setData] = useState<{ days: Record<string, Day>; progress: Record<string, SongProgress> } | null>(null);
  useEffect(() => {
    void Promise.all([practiceDays(), allProgress()]).then(([days, progress]) => setData({ days, progress }));
  }, []);
  if (!data) return <Screen title="Evolução" onBack={onBack}>{null}</Screen>;

  const { days, progress } = data;
  const last = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    return { name: i === 6 ? 'hoje' : WEEK[d.getDay()]!, seconds: days[dayKey(d)]?.seconds ?? 0 };
  });
  const top = Math.max(600, ...last.map((d) => d.seconds));
  const total = Object.values(days).reduce((a, d) => a + d.seconds, 0);
  const row = streak(days);
  const shelves = SHELVES.map((s) => {
    const all = catalog.filter(s.has);
    return { title: s.title, all: all.length, done: all.filter((e) => (bestStars(progress[e.id]) ?? 0) > 0).length };
  }).filter((s) => s.all);

  return (
    <Screen title="Evolução" onBack={onBack}>
      <div class="levels stats">
        <div class="lvl"><b>{row}</b><span>{row === 1 ? 'dia seguido' : 'dias seguidos'}</span></div>
        <div class="lvl"><b>{minutes(last.reduce((a, d) => a + d.seconds, 0))}</b><span>minutos em 7 dias</span></div>
        <div class="lvl"><b>{catalog.filter((e) => bestStars(progress[e.id]) === 3).length}</b><span>peças com 3 estrelas</span></div>
      </div>
      <Card class="week">
        <h2 class="eyebrow">Últimos 7 dias</h2>
        <ol>
          {last.map((d) => (
            <li key={d.name} aria-label={`${d.name}: ${spent(d.seconds)}`}>
              <small>{d.seconds >= 30 ? minutes(d.seconds) : ''}</small>
              <i class={d.seconds < 30 ? 'none' : ''} style={{ height: `${(d.seconds / top) * 100}%` }} />
              <span>{d.name}</span>
            </li>
          ))}
        </ol>
        <p class="note">{total < 30 ? 'O tempo começa a contar na próxima vez que você praticar.' : `Total: ${spent(total)} com o violão. Ouvir não conta.`}</p>
      </Card>
      <Card class="by-shelf">
        <h2 class="eyebrow">Peças com estrela</h2>
        {shelves.map((s) => (
          <div key={s.title}>
            <span>{s.title}</span>
            <span class="track"><i style={{ width: `${(s.done / s.all) * 100}%` }} /></span>
            <small>{s.done}/{s.all}</small>
          </div>
        ))}
      </Card>
    </Screen>
  );
}
