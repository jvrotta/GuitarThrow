/**
 * Início hero: a guitar neck in perspective (rosewood, frets, inlays, six strings), with depth of field,
 * a warm light and grain. Drawn, so nothing is downloaded. Points come from two edges of the neck:
 * fret at s along it = L(s) → R(s); string i runs from the near edge to the far edge.
 */
const L = (s: number) => [-90 + 420 * s, 470 - 500 * s] as const;
const R = (s: number) => [170 + 250 * s, 600 - 630 * s] as const;
const FRETS = [0.12, 0.3, 0.45, 0.57, 0.67, 0.75, 0.82, 0.88];
const STRINGS = [0, 1, 2, 3, 4, 5].map((i) => {
  const t = (i + 0.5) / 6;
  return { x1: -90 + 260 * t, y1: 470 + 130 * t, x2: 330 + 90 * t, y2: -30 + 70 * t, w: 4.2 - i * 0.56 };
});
const INLAYS = [
  [0.375, 9],
  [0.51, 6.5],
  [0.62, 4.6],
] as const;

export function HeroArt() {
  const mid = (s: number) => {
    const [a, b] = L(s);
    const [c, d] = R(s);
    return [(a + c) / 2, (b + d) / 2] as const;
  };
  return (
    <svg class="hero-art" viewBox="0 0 375 486" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ha-wood" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stop-color="#2b170d" />
          <stop offset="1" stop-color="#140a05" />
        </linearGradient>
        <radialGradient id="ha-glow" cx="0.82" cy="0.12" r="0.75">
          <stop offset="0" stop-color="#ffb04a" stop-opacity=".85" />
          <stop offset=".35" stop-color="#e2650f" stop-opacity=".35" />
          <stop offset="1" stop-color="#000" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="ha-str" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stop-color="#f3eadb" />
          <stop offset=".55" stop-color="#cdbfa6" />
          <stop offset="1" stop-color="#ffd49a" />
        </linearGradient>
        <filter id="ha-soft">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>
        <filter id="ha-softer">
          <feGaussianBlur stdDeviation="1.1" />
        </filter>
        <linearGradient id="ha-dofg" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stop-color="#000" />
          <stop offset=".3" stop-color="#fff" />
          <stop offset=".58" stop-color="#fff" />
          <stop offset=".85" stop-color="#000" />
        </linearGradient>
        <mask id="ha-dof">
          <rect width="375" height="486" fill="url(#ha-dofg)" />
        </mask>
        <filter id="ha-grain">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .5 0" />
        </filter>
        <g id="ha-neck">
          <polygon points="-90,470 170,600 420,40 330,-30" fill="url(#ha-wood)" />
          <g stroke="#b9b4ad" stroke-linecap="round">
            {FRETS.map((s, i) => {
              const [x1, y1] = L(s);
              const [x2, y2] = R(s);
              return <line key={s} x1={x1} y1={y1} x2={x2} y2={y2} stroke-width={5 - i * 0.47} />;
            })}
          </g>
          <g fill="#e9e1d2" opacity=".8">
            {INLAYS.map(([s, r]) => {
              const [cx, cy] = mid(s);
              return <ellipse key={s} cx={cx} cy={cy} rx={r} ry={r * 0.68} />;
            })}
          </g>
          <g stroke="url(#ha-str)" stroke-linecap="round">
            {STRINGS.map((l) => <line key={l.w} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke-width={l.w} />)}
          </g>
          <g stroke="#3b2a1a" stroke-dasharray="1.3 1.6" opacity=".55">
            {STRINGS.slice(0, 3).map((l) => <line key={l.w} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke-width={l.w} />)}
          </g>
        </g>
      </defs>
      <rect width="375" height="486" fill="#0b0807" />
      <use href="#ha-neck" filter="url(#ha-soft)" />
      <use href="#ha-neck" mask="url(#ha-dof)" filter="url(#ha-softer)" />
      <rect width="375" height="486" fill="url(#ha-glow)" style={{ mixBlendMode: 'screen' }} />
      <rect width="375" height="486" filter="url(#ha-grain)" opacity=".13" />
    </svg>
  );
}
