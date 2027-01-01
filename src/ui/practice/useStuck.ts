import { useEffect, useState } from 'preact/hooks';
import { WaitSession, type Session } from '../../engine';

/** Is the player held on one note for too long (Espera)? Time passes without a render, so it is polled. */
export function useStuck(session: { current: Session | null }, active: boolean): boolean {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (!active) return setStuck(false);
    const t = setInterval(() => setStuck(session.current instanceof WaitSession && session.current.stuck), 250);
    return () => clearInterval(t);
  }, [active]);
  return stuck;
}
