/** Speeds the player can choose, as fractions of the song's tempo. */
const STEPS = [0.5, 0.6, 0.7, 0.8, 0.9, 1];

export const SPEEDS = STEPS.map((value) => ({ value, text: `${Math.round(value * 100)}%` }));

/** The closest speed on offer (older saved data has 75%). */
export const nearestSpeed = (v: number): number => STEPS.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) + 1e-9 ? b : a));

/** One step slower (-1) or faster (1); null at the end of the scale. */
export const stepSpeed = (v: number, dir: -1 | 1): number | null => STEPS[STEPS.indexOf(nearestSpeed(v)) + dir] ?? null;
