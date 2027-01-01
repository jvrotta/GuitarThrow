import { useEffect, useRef } from 'preact/hooks';
import { addPractice } from '../../storage';

/** Adds up the seconds practiced and saves them when the screen closes, the app goes to the background, or every minute. */
export function usePlayed(id: string) {
  const seconds = useRef(0);
  const save = () => {
    const s = seconds.current;
    seconds.current = 0;
    void addPractice(s, id);
  };
  useEffect(() => {
    const hide = () => document.hidden && save();
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      save();
    };
  }, [id]);
  return (dt: number) => {
    seconds.current += dt;
    if (seconds.current >= 60) save();
  };
}
