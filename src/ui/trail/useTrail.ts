import { useEffect, useMemo, useState } from 'preact/hooks';
import { allProgress, guidesRead, type SongProgress } from '../../storage';
import { trailState } from './stages';

/** The player's place on the trail; null while loading. */
export function useTrail() {
  const [data, setData] = useState<{ progress: Record<string, SongProgress>; read: string[] } | null>(null);
  useEffect(() => {
    void Promise.all([allProgress(), guidesRead()]).then(([progress, read]) => setData({ progress, read }));
  }, []);
  return useMemo(() => data && { ...trailState(data.progress, data.read), progress: data.progress }, [data]);
}
